/**
 * Vote: a ballot paper, a confirm step, then the vote is sealed and sent from
 * this tab.
 *
 * The choice is encrypted and the ML-DSA-87 signature produced here by
 * `src/core/ballot.ts`, the same module the tests and the trustee processes
 * use. There is no server; the only network calls are `eth_*` to the public
 * RPC.
 *
 * About the demo identity: a page cannot register an ML-DSA-87 key or open an
 * EVM authorisation window, because the native lane sends no CORS headers
 * (docs/VERIFIED-FACTS.md). So voting needs a pre-provisioned account, whose
 * keys therefore reach the browser and are public. That is said on screen:
 * each demo identity is good for exactly one ballot and holds a few cents of
 * worthless testnet QOR.
 */
import { createWalletClient, encodeFunctionData, hexToBytes, http, toHex, type Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { registerScreen, type ScreenContext } from './main.ts';
import { NETWORK, abi, client, cosmosTxHash, read, txUrl, until, type ElectionData, type Pool } from './chain.ts';
import { el, dayMonth } from './dom.ts';
import { ICONS, THUMBPRINT, candidate, icon, type Candidate } from './symbols.ts';
import { castBallot } from '../src/core/ballot.ts';
import { verifyInclusion } from '../src/core/inclusion.ts';

/**
 * EIP-7623 calldata floor: 21000 + 10 per token, a zero byte being 1 token and
 * a non-zero byte 4. A ballot is ~6.5 KB of calldata, so the floor, not the
 * execution estimate, is what sets the gas limit.
 */
function calldataFloorGas(data: Hex): bigint {
  const body = data.slice(2);
  let tokens = 0n;
  for (let i = 0; i < body.length; i += 2) tokens += body.slice(i, i + 2) === '00' ? 1n : 4n;
  return 21_000n + 10n * tokens;
}

/** The first demo identity that has not voted and whose window is still live. */
async function pickInvite(pool: Pool, electionId: bigint, block: bigint) {
  for (const invite of pool.invites) {
    // Leave headroom so the window cannot lapse between picking and sending.
    if (BigInt(invite.expiryHeight) <= block + 200n) continue;
    const voted = await read<boolean>(pool.contract, 'hasVoted', [electionId, invite.address]);
    if (!voted) return invite;
  }
  return null;
}

function notice(title: string, body: string, warn = false) {
  return el('div', { className: 'panel' }, el('h3', { className: warn ? 'warn' : '' }, title), el('p', { className: 'muted' }, body));
}

function symbolBox(c: Candidate) {
  return icon(c.symbol, 'symbol');
}

registerScreen({
  id: 'vote',
  label: 'Vote',

  async render({ mount, pool }: ScreenContext) {
    mount.innerHTML = '';

    if (!pool) {
      mount.append(
        notice(
          'Demo voters are on their way',
          'A helper publishes demo voter accounts every hour. Without one this page has ' +
            'no account to vote from. The Results screen still shows a real finished election.',
        ),
      );
      return;
    }

    const electionId = BigInt(pool.electionId);
    const [election, options, open, block] = await Promise.all([
      read<ElectionData>(pool.contract, 'getElection', [electionId]),
      read<readonly string[]>(pool.contract, 'getOptions', [electionId]),
      read<boolean>(pool.contract, 'isOpen', [electionId]),
      client.getBlockNumber(),
    ]);
    const candidates = options.map(candidate);

    mount.append(
      el('h2', {}, election.question),
      el(
        'p',
        { className: 'muted small' },
        open
          ? `Fictional candidates and parties · ${election.ballotCount} sealed votes so far · closes in ${until(election.closeAt)}`
          : 'This election has closed.',
      ),
    );

    if (!open) {
      mount.append(notice('Voting has closed', 'See the Results screen for how votes are counted.'));
      return;
    }

    const invite = await pickInvite(pool, electionId, block);
    if (!invite) {
      mount.append(
        notice(
          'All demo voters are busy',
          'Every published demo voter has either voted already or is waiting for its ' +
            'permission to send to be renewed. A helper renews them every hour and adds ' +
            'fresh ones when they run low, so try again shortly. Nothing is broken.',
          true,
        ),
      );
      return;
    }

    // Be explicit about whose identity this is. One line, so the ballot stays
    // above the fold on a phone; the reasoning is one tap away.
    const why = el('details', {});
    why.append(
      el('summary', {}, 'Why?'),
      el(
        'p',
        { className: 'muted' },
        'A real voter would use their own account. For this demo we lend you one, so you ' +
          'need no wallet and no money. Its keys are public on purpose (a web page cannot ' +
          'set up a voting account on this network by itself), it can cast exactly one vote, ' +
          'and it holds a few cents of worthless test tokens.',
      ),
      el('p', { className: 'muted' }, 'Address ', el('code', {}, invite.address)),
    );
    mount.append(
      el('p', { className: 'identity muted' }, el('span', {}, `Voting as public demo identity #${invite.index}`), why),
    );

    // ------------------------------------------------------- the ballot paper
    const form = el('form', {});
    const ballot = el('div', { className: 'ballot', role: 'radiogroup' });
    ballot.setAttribute('aria-label', 'Ballot paper');
    ballot.append(
      el('div', { className: 'ballot-head' }, el('span', {}, 'Ballot paper'), el('span', {}, 'Demo · not official')),
      el(
        'div',
        { className: 'ballot-title' },
        el('strong', {}, election.question),
        el('span', {}, 'Tap the box beside ONE candidate to thumbprint it.'),
      ),
    );
    candidates.forEach((c, i) => {
      const id = `choice-${i}`;
      const label = el('label', { className: 'choice', htmlFor: id });
      const input = el('input', { type: 'radio', name: 'choice', id, value: c.option });
      const thumb = el('span', { className: 'thumb' });
      thumb.append(el('span', { className: 'hint' }, 'Tap to thumbprint'), icon(THUMBPRINT));
      label.append(
        input,
        symbolBox(c),
        el('span', { className: 'who' }, el('strong', {}, c.name), el('span', {}, c.party)),
        thumb,
      );
      input.addEventListener('change', () => {
        const mark = thumb.querySelector('svg');
        mark?.classList.remove('stamp-in');
        void (mark as SVGElement | null)?.getBoundingClientRect();
        mark?.classList.add('stamp-in');
        review.disabled = false;
      });
      ballot.append(label);
    });

    const review = el('button', { type: 'button', className: 'block', disabled: true }, 'Review my vote');
    const pickStep = el('div', {}, ballot, el('div', { className: 'actions' }, review));

    // ------------------------------------------------------- confirm step
    const confirmCard = el('div', { className: 'confirm-card' });
    const submit = el('button', { type: 'submit', className: 'block' }, 'Seal and cast my vote');
    const back = el('button', { type: 'button', className: 'secondary block' }, 'Change my choice');
    const status = el('p', { className: 'muted' });
    const confirmStep = el(
      'div',
      { className: 'panel', hidden: true },
      el('h3', {}, 'Check your vote'),
      confirmCard,
      el(
        'p',
        { className: 'muted small' },
        'Once sealed, your vote cannot be changed, and nobody can read it before the polls ' +
          `close on ${dayMonth(election.closeAt)}.`,
      ),
      el('div', { className: 'actions' }, submit, back),
      status,
    );

    form.append(pickStep, confirmStep);
    mount.append(form);

    const chosen = () =>
      candidates.find(
        (c) => c.option === (form.querySelector('input[name="choice"]:checked') as HTMLInputElement | null)?.value,
      );

    review.addEventListener('click', () => {
      const c = chosen();
      if (!c) return;
      confirmCard.replaceChildren(
        symbolBox(c),
        el('div', { className: 'who' }, el('strong', {}, c.name), el('span', {}, c.party)),
      );
      pickStep.hidden = true;
      confirmStep.hidden = false;
      confirmStep.scrollIntoView({ block: 'start' });
    });
    back.addEventListener('click', () => {
      confirmStep.hidden = true;
      pickStep.hidden = false;
      status.textContent = '';
    });

    // ------------------------------------------------------- seal and send
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const c = chosen();
      if (!c) return;
      submit.disabled = true;
      back.disabled = true;
      status.className = 'muted';
      status.textContent = '';
      confirmStep.querySelector('.progress')?.remove(); // from a failed earlier attempt

      // Plain words, with the technical name underneath. Signing comes before
      // sealing because the ML-DSA-87 signature is sealed INSIDE the envelope;
      // both happen in one call to src/core/ballot.ts, so they tick together.
      const progress = el('ol', { className: 'progress' });
      progress.setAttribute('aria-live', 'polite');
      const step = (label: string, tech: string) => {
        const detail = el('span', { className: 'detail' }, tech);
        const li = el('li', {}, el('span', {}, label), detail);
        progress.append(li);
        return {
          active() { li.className = 'active'; },
          done(text = '') { li.className = 'done'; if (text) detail.textContent = text; },
          failed() { li.className = 'failed'; },
          get state() { return li.className; },
        };
      };
      const sign = step('Signing it as an eligible voter', 'a quantum-safe signature (ML-DSA-87)');
      const seal = step('Locking your vote on this device', 'quantum-safe encryption (ML-KEM-1024)');
      const send = step('Sending the locked vote', 'to the QoreChain blockchain');
      const confirm = step('Waiting for the blockchain to confirm', 'usually a few seconds');
      const inclusion = step('Checking it was stored exactly as locked', 'compared against what the contract holds');
      const steps = [sign, seal, send, confirm, inclusion];
      confirmStep.insertBefore(progress, status);

      try {
        sign.active();
        seal.active();
        // castBallot is synchronous and CPU-heavy: let the active state paint first.
        await new Promise((r) => setTimeout(r, 30));

        // Everything cryptographic happens right here, in this tab.
        const sealed = castBallot({
          evmChainId: NETWORK.evmChainId,
          contract: pool.contract,
          electionId,
          chainId: NETWORK.chainId,
          electionPublicKey: hexToBytes(pool.electionPublicKey),
          choice: c.option,
          voter: invite.address,
          mldsaSecretKey: hexToBytes(invite.mldsaSecretKey),
        });
        sign.done();
        seal.done(`${sealed.envelope.length.toLocaleString('en-US')} bytes, unreadable without the trustees`);

        send.active();
        const args = [electionId, toHex(sealed.envelope)] as const;
        const data = encodeFunctionData({ abi, functionName: 'castBallot', args });
        const estimate = await client.estimateContractGas({
          address: pool.contract,
          abi,
          functionName: 'castBallot',
          args,
          account: invite.address,
        });
        const floor = calldataFloorGas(data);
        const withMargin = (estimate * 112n) / 100n;
        const gas = withMargin > floor ? withMargin : (floor * 102n) / 100n;
        const price = await client.getGasPrice();
        const maxFeePerGas = (price * 12n) / 10n;

        const wallet = createWalletClient({
          account: privateKeyToAccount(invite.privateKey),
          transport: http(NETWORK.evmRpc),
          chain: { ...client.chain!, id: NETWORK.evmChainId },
        });
        const hash = await wallet.sendTransaction({ to: pool.contract, data, gas, maxFeePerGas, maxPriorityFeePerGas: 0n });
        send.done();

        confirm.active();
        const receipt = await client.waitForTransactionReceipt({ hash, timeout: 180_000 });
        if (receipt.status !== 'success') {
          throw new Error(`the blockchain refused the vote (status ${receipt.status}). Transaction ${hash}`);
        }
        confirm.done(`in block ${receipt.blockNumber}`);

        // The ballot id comes from THIS transaction's BallotCast event, never
        // from "the newest ballot": someone else may have voted in between.
        inclusion.active();
        const { ballotId, storedHash, included } = await verifyInclusion({
          receipt,
          contract: pool.contract,
          electionId,
          voter: invite.address,
          envelopeHash: sealed.envelopeHash,
          readBallotHash: (id, b) => read<Hex>(pool.contract, 'ballotHash', [id, b]),
        });
        if (included) inclusion.done('it matches');
        else inclusion.failed();

        renderSealed(mount, {
          election,
          candidate: c,
          ballotId,
          included,
          envelopeHash: sealed.envelopeHash,
          storedHash,
          envelopeBytes: sealed.envelope.length,
          hash,
          gas,
          floor,
          estimate,
          gasUsed: receipt.gasUsed,
          block: receipt.blockNumber,
          progress,
        });
      } catch (err) {
        // Show the real error on the step that failed. Never a fabricated success.
        for (const s of steps) if (s.state === 'active') s.failed();
        status.className = 'error';
        status.textContent = `Your vote was not cast: ${err instanceof Error ? err.message : String(err)}`;
        submit.disabled = false;
        back.disabled = false;
      }
    });
  },
});

function renderSealed(
  mount: HTMLElement,
  r: {
    election: ElectionData;
    candidate: Candidate;
    ballotId: bigint;
    included: boolean;
    envelopeHash: Hex;
    storedHash: Hex;
    envelopeBytes: number;
    hash: Hex;
    gas: bigint;
    floor: bigint;
    estimate: bigint;
    gasUsed: bigint;
    block: bigint;
    progress: HTMLElement;
  },
) {
  mount.innerHTML = '';

  const tech = el('details', { className: 'fold tech' });
  tech.append(
    el('summary', {}, 'Technical details'),
    el(
      'ul',
      { className: 'small' },
      el('li', {}, `Envelope: ${r.envelopeBytes.toLocaleString('en-US')} bytes, ML-KEM-1024 + X25519 hybrid, ML-DSA-87 signature inside`),
      el('li', {}, `Gas limit ${r.gas} (EIP-7623 calldata floor ${r.floor}, estimate ${r.estimate}); gas used ${r.gasUsed}`),
      el('li', {}, `Block ${r.block}`),
      el('li', {}, 'Transaction ', el('code', {}, r.hash)),
    ),
  );

  // The explorer finds a transaction by its Cosmos hash, not the EVM one. Link
  // the block until the hash has been looked up, then the transaction itself.
  const explorerLink = el('a', { href: `${NETWORK.explorer}/block/${r.block}`, target: '_blank', rel: 'noreferrer' }, 'view on the explorer ↗');
  void cosmosTxHash(r.hash).then((h) => {
    if (h) explorerLink.href = txUrl(h);
  });

  const proof = el('details', { className: 'fold proof' });
  proof.append(
    el('summary', {}, 'See the proof'),
    el(
      'p',
      { className: 'muted small' },
      'Your receipt. It proves your locked vote is on the blockchain, unchanged, and reveals nothing about who you chose.',
    ),
    el('p', {}, `Ballot #${r.ballotId} — inclusion check ${r.included ? 'passed' : 'FAILED'}`),
    el(
      'table',
      {},
      el('tr', {}, el('th', {}, 'Ballot id'), el('td', {}, el('code', {}, String(r.ballotId)))),
      el('tr', {}, el('th', {}, 'Fingerprint of your locked vote'), el('td', {}, el('code', {}, r.envelopeHash))),
      el('tr', {}, el('th', {}, 'Fingerprint stored on chain'), el('td', {}, el('code', {}, r.storedHash))),
      el('tr', {}, el('th', {}, 'Transaction'), el('td', {}, explorerLink)),
    ),
    el('p', { className: 'muted small' }, 'The explorer opens on Mainnet: switch it to Testnet, top right, to see this transaction.'),
    el('h3', { className: 'small' }, 'What happened, step by step'),
    r.progress,
    tech,
  );

  const hero = el('div', { className: 'sealed-hero' });
  hero.append(
    icon(ICONS.lock, 'seal'),
    el('h2', { className: r.included ? '' : 'error' }, r.included ? 'Your vote is sealed' : 'Your vote was sent, but the check failed'),
    el(
      'p',
      { className: 'muted' },
      r.included
        ? `Ballot #${r.ballotId} is stored on the blockchain, locked. Nobody can open it before the polls close on ${dayMonth(r.election.closeAt)}.`
        : 'The blockchain does not hold the vote exactly as this page locked it. Open the proof below.',
    ),
  );

  mount.append(
    hero,
    el(
      'div',
      { className: 'panel' },
      el(
        'p',
        {},
        'What happens next: after the polls close, 2 of the 3 independent trustees must work ' +
          'together to unlock and count the votes. Before that, nobody can, and no single ' +
          'trustee ever can on their own.',
      ),
      proof,
    ),
    el(
      'div',
      { className: 'actions' },
      el('a', { className: 'button', href: '#/results' }, 'See how votes are counted'),
      el('a', { className: 'button secondary', href: '#/qday' }, 'What about quantum computers?'),
    ),
  );
  window.scrollTo(0, 0);
}
