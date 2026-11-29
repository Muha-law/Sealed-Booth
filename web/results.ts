/**
 * Results: plain totals first, then why they can be trusted in everyday words,
 * then the technical proof for anyone who wants to check.
 *
 * The finished election shown is the mock ward councillor election; election 3
 * (the animal question) moves into the technical proof as "our first test
 * election". The live mock governorship cannot have totals before it closes,
 * and the page says so rather than showing anything.
 *
 * Everything comes from `eth_call` against the contract. The totals are what k
 * trustees agreed on; this page does not recompute them, and says so.
 */
import { registerScreen, type ScreenContext } from './main.ts';
import { FIRST_TEST_ELECTION, PROOF_ELECTION, addressUrl, read, txUrl, until, type ElectionData } from './chain.ts';
import { el, dayMonth } from './dom.ts';
import { candidate, icon } from './symbols.ts';
import type { Hex } from 'viem';

function bars(options: readonly string[], totals: readonly bigint[]): HTMLElement {
  const sum = totals.reduce((x, y) => x + y, 0n);
  const wrap = el('div', { className: 'bars' });
  options.forEach((option, i) => {
    const count = totals[i] ?? 0n;
    const pct = sum === 0n ? 0 : Number((count * 100n) / sum);
    const c = candidate(option);
    const label = c.party
      ? el('span', { className: 'label cand' }, icon(c.symbol, 'symbol'), el('span', {}, el('strong', {}, c.name), el('span', { className: 'muted small' }, c.party)))
      : el('span', { className: 'label' }, option);
    const track = el('div', { className: 'bar-track' }, el('div', { className: 'bar', style: `width:${count > 0n ? Math.max(pct, 3) : 0}%` }));
    wrap.append(el('div', { className: 'bar-row' }, label, el('span', { className: 'count' }, `${count} ${count === 1n ? 'vote' : 'votes'}`), track));
  });
  return wrap;
}

/** Everything the page shows about one finished election, read from the contract. */
async function finishedElection(contract: Hex, electionId: bigint) {
  const [election, options] = await Promise.all([
    read<ElectionData>(contract, 'getElection', [electionId]),
    read<readonly string[]>(contract, 'getOptions', [electionId]),
  ]);
  const [released, threshold] = await read<[number, number, boolean]>(contract, 'releaseStatus', [electionId]);
  const [isFinal, agreements] = await read<[boolean, number, number]>(contract, 'resultStatus', [electionId]);
  let totals: readonly bigint[] = [];
  let counted: Hex | null = null;
  if (isFinal) [totals, counted] = await read<[readonly bigint[], Hex, number]>(contract, 'finalResult', [electionId]);
  return { election, options, released, threshold, isFinal, agreements, totals, counted };
}

const ext = (href: string, text: string) => el('a', { href, target: '_blank', rel: 'noreferrer' }, text);

registerScreen({
  id: 'results',
  label: 'Results',

  async render({ mount, pool }: ScreenContext) {
    mount.innerHTML = '';
    mount.append(el('h2', {}, 'Results'));

    // ---------------------------------------------- the live mock election
    if (pool) {
      const id = BigInt(pool.electionId);
      const [demo, options, openNow] = await Promise.all([
        read<ElectionData>(pool.contract, 'getElection', [id]),
        read<readonly string[]>(pool.contract, 'getOptions', [id]),
        read<boolean>(pool.contract, 'isOpen', [id]),
      ]);
      const list = el('ul', { className: 'candidates-mini' });
      for (const c of options.map(candidate)) {
        list.append(el('li', {}, icon(c.symbol, 'symbol'), el('span', {}, el('strong', {}, c.name), ' · ', el('span', { className: 'muted' }, c.party))));
      }
      mount.append(
        el(
          'div',
          { className: 'panel' },
          el('h3', {}, `${demo.question} — ${openNow ? 'voting open' : 'voting closed'}`),
          el(
            'p',
            {},
            el('strong', {}, `${demo.ballotCount} sealed votes so far. `),
            openNow
              ? `No totals yet, and that is the point: nobody can count them until the polls close on ${dayMonth(demo.closeAt)} (in ${until(demo.closeAt)}).`
              : 'Voting has closed; the totals appear here once the trustees have counted.',
          ),
          list,
          ...(openNow ? [el('a', { className: 'button', href: '#/vote' }, 'Cast a demo vote')] : []),
        ),
      );
    }

    // ---------------------------------------------- the finished test election
    const { contract, electionId } = PROOF_ELECTION;
    const fin = await finishedElection(contract, electionId);
    const { election, threshold, agreements } = fin;

    const finished = el('div', { className: 'panel' });
    finished.append(
      el('h3', {}, 'A finished test election'),
      el(
        'p',
        { className: 'muted small' },
        `${election.question}: ${election.ballotCount} clearly labelled test voters, polls closed, counted by the trustees. Fictional candidates and parties.`,
      ),
    );
    if (fin.isFinal) finished.append(el('p', { className: 'small' }, el('strong', {}, 'Final result')), bars(fin.options, fin.totals));
    else finished.append(el('p', {}, 'No final result yet: fewer than 2 trustees have reported the same totals, so nothing is published.'));
    mount.append(finished);

    // ---------------------------------------------- honest, in plain words
    const point = (n: number, title: string, ...body: (Node | string)[]) =>
      el('li', {}, el('span', { className: 'n' }, String(n)), el('div', {}, el('strong', {}, title), el('p', { className: 'muted' }, ...body)));
    const tx = (label: string) => PROOF_ELECTION.transactions.find((x) => x.label.startsWith(label))!;
    const allAgreed = agreements === election.trusteeCount;
    mount.append(
      el(
        'div',
        { className: 'panel' },
        el('h3', {}, 'How do we know it’s honest?'),
        el(
          'ol',
          { className: 'honest' },
          point(1, 'Every vote was locked before it left the voter’s device.', 'The blockchain only ever received the locked version. Nobody watching the network, and nobody running this site, saw a single choice.'),
          point(
            2,
            'Nobody could count early.',
            `The key that unlocks the votes was split between ${election.trusteeCount} independent trustees. It takes ${threshold} of them together, and the contract refuses to accept a count while voting is open — `,
            ext(txUrl(tx('early tally').hash), 'here it is refusing'),
            '.',
          ),
          point(
            3,
            'The count had to agree.',
            `Each trustee counted on their own computer. The result became official once ${threshold} trustees reported exactly the same totals.` +
              (allAgreed ? ` All ${agreements} did.` : ` ${agreements} did.`),
          ),
          point(
            4,
            'Each person could vote only once.',
            'Only voters on the list could vote, and a second attempt from the same voter was refused — ',
            ext(txUrl(tx('double vote').hash), 'see the refusal'),
            '.',
          ),
          point(5, 'Anyone can check.', 'Every step is a public record on the QoreChain blockchain. The links are in the technical proof below.'),
        ),
        el(
          'div',
          { className: 'caveat' },
          el('p', {}, el('strong', {}, 'What it doesn’t prove. ')),
          el(
            'p',
            { className: 'muted' },
            'You cannot re-count the votes yourself: they are still locked. You are trusting that ' +
              `independent trustees agreed. And if ${threshold} trustees teamed up after the polls closed, they ` +
              'could see how each person voted. That is the trust Booth asks for — far less than ' +
              'trusting whoever runs the election, but not zero.',
          ),
        ),
      ),
    );

    // ---------------------------------------------- technical proof
    const first = await finishedElection(FIRST_TEST_ELECTION.contract, FIRST_TEST_ELECTION.electionId);
    const tech = el('details', { className: 'fold' });
    const row = (k: string, v: Node | string) => el('tr', {}, el('th', {}, k), el('td', {}, v));
    const txTable = (list: readonly { label: string; hash: string }[]) =>
      el('table', {}, ...list.map((x) => el('tr', {}, el('th', {}, x.label), el('td', {}, ext(txUrl(x.hash), 'explorer ↗')))));
    const sub = (text: string) => el('p', { className: 'small', style: 'margin-top:1.25rem' }, el('strong', {}, text));
    tech.append(
      el('summary', {}, 'Technical proof'),
      el(
        'table',
        {},
        row('Contract', ext(addressUrl(contract), contract)),
        row('Finished test election', `Election ${electionId}`),
        ...(pool ? [row('Live demo election', `Election ${pool.electionId}`)] : []),
        row('Trustees', `${threshold} of ${election.trusteeCount} needed (“k of n”); ${fin.released} of ${election.trusteeCount} released their share`),
        row('Matching counts', `${agreements} trustees submitted byte-identical totals; ${threshold} were enough to make it final`),
        ...(fin.counted ? [row('Counted ballot set', el('code', {}, fin.counted))] : []),
      ),
      sub(`Transactions behind election ${electionId}`),
      txTable(PROOF_ELECTION.transactions),
      el('p', { className: 'muted small' }, 'The two refusals are meant to have failed — that is the point of them. Every transaction Booth has ever sent is listed in PROOF.md in the repository. The explorer opens on Mainnet: switch it to Testnet, top right, to see these.'),
      sub(`Our first test election (election ${FIRST_TEST_ELECTION.electionId})`),
      el(
        'p',
        { className: 'muted small' },
        `“${first.election.question}” — the same flow with a placeholder question: ${first.election.ballotCount} signed ballots, ` +
          `counted by ${first.election.trusteeCount} separate trustee processes, final when ${first.threshold} matched (all ${first.agreements} did).`,
      ),
      ...(first.isFinal ? [bars(first.options, first.totals)] : []),
      txTable(FIRST_TEST_ELECTION.transactions),
      sub('Words used here'),
      el(
        'dl',
        { className: 'glossary small' },
        el('dt', {}, 'ML-KEM-1024'),
        el('dd', {}, 'The lock on each vote. A modern encryption method designed to stay secure even against quantum computers.'),
        el('dt', {}, 'ML-DSA-87'),
        el('dd', {}, 'A quantum-safe digital signature: proof that the vote came from an eligible voter, sealed inside the locked vote.'),
        el('dt', {}, 'k of n trustees'),
        el('dd', {}, 'The unlocking key is split into n pieces held by different people; any k of them together can rebuild it, fewer cannot. Here k = 2, n = 3.'),
        el('dt', {}, 'Contract'),
        el('dd', {}, 'The program on the blockchain that holds the locked votes and enforces the rules (who may vote, once each, no early counting).'),
        el('dt', {}, 'Gas'),
        el('dd', {}, 'The fee for storing something on the blockchain. Demo voters are given a few cents of test tokens to cover it.'),
        el('dt', {}, 'Hash / fingerprint'),
        el('dd', {}, 'A short code computed from the locked vote. If even one byte changed, the fingerprint would not match.'),
      ),
    );
    mount.append(el('div', { className: 'panel' }, tech));
  },
});
