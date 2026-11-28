/**
 * The demo keeper. Runs on GitHub Actions every 4 hours.
 *
 *   node scripts/keeper.mjs            # keep the pool alive, write pool.json
 *   node scripts/keeper.mjs --dry-run  # read-only: report, send nothing
 *   node scripts/keeper.mjs --min-unvoted 24   # provision ahead of demand
 *
 * Why it has to exist: an EVM authorisation window on this chain lasts at most
 * 17,280 blocks, which at the measured 1.427 s/block is 6 h 51 m. Judging runs
 * 6-15 Dec. So windows must be reopened continuously or nobody can vote.
 *
 * What it does, idempotently:
 *   - finds invites that are allowlisted and have NOT voted
 *   - keeps POOL_TARGET of them with a live window and enough balance
 *   - when fewer than MIN_UNVOTED allowlisted invites are unvoted, extends the
 *     pool from the master mnemonic: funds the next HD indices, registers their
 *     ML-DSA-87 keys, opens the relayer's own EVM window, and allowlists them
 *     with addVoters. Up to INVITE_MAX (200) identities can ever be derived.
 *   - writes public/pool.json for the Vote page: only the pool's keys
 *   - fails loudly, with a non-zero exit, when the relayer runs low
 *
 * Secrets: reads two mnemonics from the environment and NEVER prints either,
 * nor any derived private key. Addresses and counts only. The run log is public.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createPublicClient, encodeFunctionData, http, toHex } from 'viem';
import { evmWindowStatus, evmWindowCost } from '@qorechain/evm/window';
import { qorechainTestnet } from '@qorechain/evm';
import { fetchPqcStatus, msg } from '@qorechain/sdk';
import { buildRegisterPqKeyMessage } from '@qorechain/qoresign';
import { decodeEventLog, keccak256 } from 'viem';
import { loadEnv, NETWORK, formatQor } from './lib/env.mjs';
import { inviteAccount, INVITE_MAX } from './lib/accounts.mjs';
import { walletClient, maxFeePerGas, ensureWindow } from './lib/evm.mjs';
import { sendNative, unifiedAccount, anyToEncodeObject, classicalPublicKeyBytes } from './lib/chain.mjs';
import ELECTION_ABI from '../src/abi/Election.json' with { type: 'json' };

const DRY_RUN = process.argv.includes('--dry-run');

/** How many invites should be ready to vote at any moment. */
const POOL_TARGET = 8;
/** Open windows for this many blocks. The chain's maximum. */
const WINDOW_BLOCKS = 17_280;
/**
 * Reopen a live window only when it has fewer than this many blocks left.
 * 7,500 blocks is about 3 h at the measured 1.44 s per block (1.43-1.45 over
 * the last 60,000 blocks). With an hourly schedule that leaves two missed runs
 * of slack before a window can lapse, and a healthy window is left alone, so
 * a run with nothing to do sends no transaction and spends no QOR.
 */
const REOPEN_BELOW_BLOCKS = 7_500n;
const SECONDS_PER_BLOCK = 1.44;
const approx = (blocks) => {
  const m = Math.round((Number(blocks) * SECONDS_PER_BLOCK) / 60);
  return `~${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}m`;
};
/** Each pool member should be able to send this many EVM transactions. */
const WINDOW_TXS = 3;
/** Gas a ballot might use, for sizing the window's value cap. */
const WINDOW_GAS_EACH = 400_000n;
/**
 * Top a pool member up to this when it falls below MIN_BALANCE.
 *
 * Measured: a v2 ballot costs 0.041915 QOR at its gas limit (6,500 bytes of
 * calldata, 277,220 gas, where the EIP-7623 floor is the binding constraint)
 * and opening a window costs 0.045. So 0.0869 per use, and 0.35 gives a 4x
 * margin. Exposure is bounded: these keys are published, so only the 8 pool
 * members hold this much at a time.
 */
const TOPUP_TO_UQOR = 350_000n;
const MIN_BALANCE_UQOR = 150_000n;
/** Shout if the relayer falls below this. */
const RELAYER_FLOOR_UQOR = 3_000_000n;

const env = loadEnv();
const required = ['BOOTH_RELAYER_MNEMONIC', 'BOOTH_INVITES_MNEMONIC', 'ELECTION_CONTRACT_ADDRESS', 'BOOTH_DEMO_ELECTION_ID', 'BOOTH_DEMO_ELECTION_TX'];
const missing = required.filter((k) => !env[k]);
if (missing.length) {
  console.error(`keeper: missing configuration: ${missing.join(', ')}`);
  console.error('In GitHub Actions these come from repository secrets and workflow env.');
  process.exit(1);
}

const CONTRACT = env.ELECTION_CONTRACT_ADDRESS;
const ELECTION_ID = BigInt(env.BOOTH_DEMO_ELECTION_ID);
const ELECTION_TX = env.BOOTH_DEMO_ELECTION_TX;
const master = env.BOOTH_INVITES_MNEMONIC;

const client = createPublicClient({ chain: qorechainTestnet, transport: http(NETWORK.evmRpc) });
const read = (functionName, args = []) =>
  client.readContract({ address: CONTRACT, abi: ELECTION_ABI, functionName, args });

async function balanceUqor(bech32) {
  const res = await fetch(`${NETWORK.rest}/cosmos/bank/v1beta1/balances/${bech32}`);
  if (!res.ok) throw new Error(`balance query failed: ${res.status}`);
  const json = await res.json();
  return BigInt((json.balances ?? []).find((b) => b.denom === 'uqor')?.amount ?? 0);
}

const relayer = await unifiedAccount(env.BOOTH_RELAYER_MNEMONIC);
const head = await client.getBlockNumber();
const election = await read('getElection', [ELECTION_ID]);
const open = await read('isOpen', [ELECTION_ID]);

console.log(`keeper: contract ${CONTRACT} election ${ELECTION_ID}`);
console.log(`  block ${head}, election open: ${open}, closeAt ${election.closeAt}`);
console.log(`  allowlisted ${election.voterCount}, ballots cast ${election.ballotCount}`);

if (!open) {
  console.log('keeper: the demo election has closed. Nothing to keep alive.');
  process.exit(0);
}

const relayerBalance = await balanceUqor(relayer.cosmos);
console.log(`  relayer ${relayer.cosmos} holds ${formatQor(relayerBalance)}`);
if (relayerBalance < RELAYER_FLOOR_UQOR) {
  console.error('');
  console.error('='.repeat(70));
  console.error(`KEEPER IS OUT OF FUNDS: the relayer holds ${formatQor(relayerBalance)},`);
  console.error(`below the ${formatQor(RELAYER_FLOOR_UQOR)} floor. Demo voting will stop.`);
  console.error(`Claim testnet QOR at ${NETWORK.faucet} for:`);
  console.error(`  ${relayer.cosmos}`);
  console.error('='.repeat(70));
  process.exit(1);
}

// ------------------------------------------------- find who can still vote

/**
 * Stop scanning after this many consecutive indices that are not allowlisted.
 * Indices are allowlisted lowest-first, so one gap is normally the frontier,
 * but a run that failed half-way could leave a hole; a single gap must never
 * hide the invites beyond it.
 */
const GAP_LIMIT = 10;
/** At most this many new invites per run, so one run's spend is bounded. */
const MAX_NEW_PER_RUN = 8;

function numberFlag(name) {
  const i = process.argv.indexOf(name);
  if (i < 0) return undefined;
  const n = Number(process.argv[i + 1]);
  if (!Number.isInteger(n) || n < 0) throw new Error(`${name} needs a whole number`);
  return n;
}
/**
 * Keep at least this many allowlisted invites that have not voted. Defaults to
 * POOL_TARGET; `--min-unvoted N` raises it, to provision ahead of demand or to
 * exercise the extension path on purpose.
 */
const MIN_UNVOTED = Math.max(POOL_TARGET, numberFlag('--min-unvoted') ?? POOL_TARGET);

const candidates = []; // allowlisted, not voted, lowest index first
const notAllowlisted = []; // indices seen that are free to provision
let scanned = 0;
let misses = 0;
const BATCH = 10;
for (let base = 0; base < INVITE_MAX && misses < GAP_LIMIT; base += BATCH) {
  const batch = [];
  for (let i = base; i < Math.min(base + BATCH, INVITE_MAX); i++) {
    const acct = inviteAccount(master, i);
    batch.push(
      Promise.all([read('isVoter', [ELECTION_ID, acct.evm]), read('hasVoted', [ELECTION_ID, acct.evm])]).then(
        ([allowlisted, voted]) => ({ index: i, acct, allowlisted, voted }),
      ),
    );
  }
  for (const r of await Promise.all(batch)) {
    if (misses >= GAP_LIMIT) break;
    scanned = r.index + 1;
    if (!r.allowlisted) {
      misses++;
      notAllowlisted.push({ index: r.index, acct: r.acct });
      continue;
    }
    misses = 0;
    if (!r.voted) candidates.push({ index: r.index, acct: r.acct });
  }
}
console.log(
  `  scanned ${scanned} invites: ${candidates.length} unvoted and allowlisted ` +
    `(keeping at least ${MIN_UNVOTED}, of ${INVITE_MAX} derivable)`,
);

// ----------------------------------- extend the allowlist when running short

/** EIP-7623 calldata floor. The chain refuses to broadcast below it. */
function calldataFloorGas(data) {
  const body = data.slice(2);
  let tokens = 0n;
  for (let i = 0; i < body.length; i += 2) tokens += body.slice(i, i + 2) === '00' ? 1n : 4n;
  return 21_000n + 10n * tokens;
}

if (candidates.length < MIN_UNVOTED) {
  const wanted = Math.min(MIN_UNVOTED - candidates.length, MAX_NEW_PER_RUN);
  console.log(`  only ${candidates.length} unvoted: extending the pool by ${wanted} from the master mnemonic`);

  // Lowest free indices first, so the allowlist stays contiguous.
  const fresh = notAllowlisted.slice(0, wanted);
  for (let next = scanned; fresh.length < wanted && next < INVITE_MAX; next++) {
    const acct = inviteAccount(master, next);
    if (!(await read('isVoter', [ELECTION_ID, acct.evm]))) fresh.push({ index: next, acct });
  }
  if (fresh.length < wanted) {
    console.error(
      `keeper: only ${fresh.length} free invite index(es) left below INVITE_MAX=${INVITE_MAX}; raise it to add more.`,
    );
  }

  for (const { index, acct } of fresh) {
    if (DRY_RUN) {
      console.log(`    [dry-run] would fund, register and allowlist invite ${index} ${acct.evm}`);
      continue;
    }
    const uni = await unifiedAccount(master, index);
    const have = await balanceUqor(acct.bech32);
    if (have < MIN_BALANCE_UQOR) {
      await sendNative(
        relayer,
        [
          msg.bank.send({
            fromAddress: relayer.cosmos,
            toAddress: acct.bech32,
            amount: [{ denom: 'uqor', amount: (TOPUP_TO_UQOR - have).toString() }],
          }),
        ],
        { gas: 220_000, memo: `booth: fund demo invite ${index}` },
      );
    }
    const pqc = await fetchPqcStatus({ rest: NETWORK.rest, address: acct.bech32 });
    if (!(pqc.registered ?? pqc.found)) {
      await sendNative(
        uni,
        [
          anyToEncodeObject(
            buildRegisterPqKeyMessage({
              chainId: NETWORK.chainId,
              account: uni.cosmos,
              pqKey: uni.pqc,
              classicalPublicKey: classicalPublicKeyBytes(uni),
            }),
          ),
        ],
        { bootstrap: true, gas: 320_000, memo: `booth: invite ${index} ML-DSA-87 identity` },
      );
    }
    console.log(`    funded and registered invite ${index} ${acct.evm}`);
  }

  if (fresh.length && DRY_RUN) {
    console.log('    [dry-run] would ensure the relayer has a live EVM window, then call addVoters');
  }
  if (fresh.length && !DRY_RUN) {
    // addVoters is an EVM transaction from the admin (the relayer), and the
    // chain refuses every EVM transaction from an account without a LIVE
    // authorisation window. The relayer's own window is not kept alive by
    // anything else, so open one here.
    await ensureWindow(relayer, { txs: 2, gasEach: 400_000 });

    const fee = await maxFeePerGas(client);
    const addresses = fresh.map((f) => f.acct.evm);
    const args = [ELECTION_ID, addresses];
    const estimate = await client.estimateContractGas({
      address: CONTRACT,
      abi: ELECTION_ABI,
      functionName: 'addVoters',
      args,
      account: relayer.evm,
    });
    const floor = calldataFloorGas(encodeFunctionData({ abi: ELECTION_ABI, functionName: 'addVoters', args }));
    const withMargin = (estimate * 112n) / 100n;
    const gas = withMargin > floor ? withMargin : (floor * 102n) / 100n;
    const hash = await walletClient(relayer.privateKey).writeContract({
      address: CONTRACT,
      abi: ELECTION_ABI,
      functionName: 'addVoters',
      args,
      gas,
      maxFeePerGas: fee,
      maxPriorityFeePerGas: 0n,
    });
    const receipt = await client.waitForTransactionReceipt({ hash, timeout: 240_000 });
    if (receipt.status !== 'success') throw new Error(`addVoters reverted: ${hash}`);
    console.log(
      `    addVoters: ${addresses.length} added (indices ${fresh.map((f) => f.index).join(', ')}), ` +
        `gas ${receipt.gasUsed}, tx ${hash}`,
    );
    candidates.push(...fresh);
    candidates.sort((a, b) => a.index - b.index);
  }
}

// -------------------------------------- keep each pool member able to vote

const pool = candidates.slice(0, POOL_TARGET);
const fee = DRY_RUN ? 0n : await maxFeePerGas(client);
const perTx = DRY_RUN ? 0n : evmWindowCost({ gas: WINDOW_GAS_EACH, maxFeePerGas: fee });
const windowValue = perTx * BigInt(WINDOW_TXS);

const entries = [];
let opened = 0;
let skipped = 0;
let toppedUp = 0;

for (const { index, acct } of pool) {
  const balance = await balanceUqor(acct.bech32);
  let status = await evmWindowStatus({ rest: NETWORK.rest, address: acct.bech32 });

  if (balance < MIN_BALANCE_UQOR && !DRY_RUN) {
    await sendNative(
      relayer,
      [
        msg.bank.send({
          fromAddress: relayer.cosmos,
          toAddress: acct.bech32,
          amount: [{ denom: 'uqor', amount: (TOPUP_TO_UQOR - balance).toString() }],
        }),
      ],
      { gas: 220_000, memo: `booth: top up demo invite ${index}` },
    );
    toppedUp++;
  }

  // Only `live` is safe to test: an expired window still reports txs and value.
  // A dead or used-up window is what takes the pool below POOL_TARGET live
  // identities, so it is always reopened. A live one is reopened only when it
  // is about to expire; otherwise it is left alone and costs nothing.
  const left = BigInt(status.remainingBlocks ?? 0n);
  const reason = !status.live
    ? 'window dead'
    : BigInt(status.remainingTxs) < 1n
      ? 'no transactions left'
      : !DRY_RUN && BigInt(status.remainingValue) < perTx
        ? 'value cap too low for one ballot'
        : left < REOPEN_BELOW_BLOCKS
          ? `expires in ${left} blocks (${approx(left)}), under the ${approx(REOPEN_BELOW_BLOCKS)} threshold`
          : null;
  const needsWindow = reason !== null;
  if (needsWindow) {
    console.log(`  invite ${String(index).padStart(2)}: reopening, ${reason}${DRY_RUN ? ' [dry-run]' : ''}`);
  } else {
    skipped++;
    console.log(
      `  invite ${String(index).padStart(2)}: skipped, window healthy ` +
        `(${left} blocks ${approx(left)} left, ${status.remainingTxs} txs)`,
    );
  }

  if (needsWindow && !DRY_RUN) {
    const uni = await unifiedAccount(master, index);
    await sendNative(
      uni,
      [
        msg.pqc.openEvmWindow({
          sender: uni.cosmos,
          blocks: String(WINDOW_BLOCKS),
          maxTxs: String(WINDOW_TXS),
          maxValue: windowValue.toString(),
        }),
      ],
      { gas: 300_000, memo: `booth: window for demo invite ${index}` },
    );
    status = await evmWindowStatus({ rest: NETWORK.rest, address: acct.bech32 });
    opened++;
  }

  entries.push({
    index,
    address: acct.evm,
    // Both keys are published deliberately. The page needs the secp256k1 key
    // to send the transaction and the ML-DSA-87 key to sign the ballot, and a
    // browser cannot derive either without a secret. Single-use: the contract
    // allows one ballot per address, and the account holds a few cents of
    // worthless testnet QOR. The MASTER mnemonic never appears here.
    privateKey: DRY_RUN ? '0xdry-run' : toHex(acct.classicalKey.privateKey),
    mldsaSecretKey: DRY_RUN ? '0xdry-run' : toHex(acct.pqKey.secretKey),
    expiryHeight: String(status.expiryHeight ?? 0n),
    remainingTxs: String(status.remainingTxs ?? 0n),
    live: Boolean(status.live),
  });
  console.log(
    `  invite ${String(index).padStart(2)} ${acct.evm} ` +
      `window ${status.live ? 'live' : 'DEAD'} expiry ${status.expiryHeight} txs ${status.remainingTxs}`,
  );
}

const liveCount = entries.filter((e) => e.live).length;
console.log(
  `  opened ${opened} window(s), skipped ${skipped} healthy, topped up ${toppedUp} balance(s); ` +
    `${liveCount} of ${POOL_TARGET} pool identities live`,
);

// ------------------------------------------------------- publish pool.json

// The election's ML-KEM-1024 + X25519 key blob, from the creation event.
//
// Read from the creation transaction's RECEIPT, not from eth_getLogs. This
// node caps getLogs at a 10,000-block range (about 4 hours), so a log scan
// found the event only while the election was young; the first scheduled run
// after that failed. A receipt lookup by hash has no age limit.
//
// The hash is pinned config, so it is checked, not trusted: the key must hash
// to the electionKeyHash the contract stored, or nothing is published. A wrong
// key here would make every demo ballot unopenable by the trustees.
let electionPublicKey = '0x';
{
  const receipt = await client.getTransactionReceipt({ hash: ELECTION_TX });
  for (const l of receipt.logs) {
    if (l.address.toLowerCase() !== CONTRACT.toLowerCase()) continue;
    try {
      const parsed = decodeEventLog({ abi: ELECTION_ABI, data: l.data, topics: l.topics });
      const a = parsed.args;
      if (parsed.eventName === 'ElectionCreated' && a.electionId === ELECTION_ID) {
        electionPublicKey = a.electionPublicKey;
      }
    } catch {
      /* not one of ours */
    }
  }
}
if (electionPublicKey === '0x') {
  console.error(`keeper: transaction ${ELECTION_TX} did not create election ${ELECTION_ID} on ${CONTRACT}.`);
  console.error('  Check BOOTH_DEMO_ELECTION_TX.');
  process.exit(1);
}
if (keccak256(electionPublicKey).toLowerCase() !== election.electionKeyHash.toLowerCase()) {
  console.error('keeper: the election key from the creation event does not match the on-chain electionKeyHash.');
  console.error(`  event key hash ${keccak256(electionPublicKey)}, contract ${election.electionKeyHash}. Refusing to publish.`);
  process.exit(1);
}
console.log(`  election key ${(electionPublicKey.length - 2) / 2} bytes, matches on-chain electionKeyHash`);

const payload = {
  note: 'Demo identities. These private keys are PUBLIC BY DESIGN: each is good for one ballot in this election only and holds a few cents of worthless testnet QOR.',
  chainId: NETWORK.evmChainId,
  rpc: NETWORK.evmRpc,
  explorer: NETWORK.explorer,
  contract: CONTRACT,
  electionId: String(ELECTION_ID),
  electionPublicKey,
  question: election.question,
  closeAt: String(election.closeAt),
  generatedAtBlock: String(head),
  poolTarget: POOL_TARGET,
  invites: entries.filter((e) => e.live),
};

if (DRY_RUN) {
  console.log('\n[dry-run] pool.json would contain', payload.invites.length, 'live invites');
} else {
  mkdirSync('public', { recursive: true });
  writeFileSync('public/pool.json', JSON.stringify(payload, null, 2) + '\n');
  console.log(`\nwrote public/pool.json with ${payload.invites.length} live invite(s)`);
}

if (!payload.invites.length) {
  console.error('keeper: no invite ended up with a live window. The Vote page will show no demo identity.');
  process.exit(1);
}
