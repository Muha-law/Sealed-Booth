/**
 * Open the "Mock Governorship Election (demo)" on the existing Election.sol.
 *
 *   npx tsx scripts/13-mock-governorship.ts
 *
 * Replaces the animal demo (election 2) as the live demo. Same contract, same
 * three trustees, same 2-of-3 threshold. Four FICTIONAL candidates and parties:
 * no real Nigerian party, politician or INEC mark. Each option string below is
 * the exact plaintext a voter seals; the party symbols are drawn by the web page
 * from these strings and never go on chain.
 *
 * The allowlist is the demo invites 0..ALLOWLIST_TO, contiguous from 0, because
 * the keeper scans from index 0 and stops after 10 gaps. All of them already
 * hold a registered ML-DSA-87 key from scripts/12, and `hasVoted` is per
 * election, so identities that voted in election 2 can vote here once more.
 *
 * Writes BOOTH_DEMO_ELECTION_ID and BOOTH_DEMO_ELECTION_TX to .env. Idempotent
 * only in the sense that it refuses to run twice: pass --force to open another.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { keccak256, toHex, type Abi, type Hex } from 'viem';
import { fetchPqcStatus } from '@qorechain/sdk';
import { fetchKemKey } from '@qorechain/qoreseal/network';
import { verifyRecipientCard } from '@qorechain/qoreseal';
import { fromBase64 } from '@qorechain/qoresign';

// @ts-expect-error - .mjs helper
import { loadEnv, NETWORK, requireEnv } from './lib/env.mjs';
// @ts-expect-error - .mjs helper
import { trusteeAccount, inviteAccount, TRUSTEE_ENV_KEYS } from './lib/accounts.mjs';
// @ts-expect-error - .mjs helper
import { unifiedAccount } from './lib/chain.mjs';
// @ts-expect-error - .mjs helper, no type declarations
import { ensureWindow, publicClient, walletClient, maxFeePerGas } from './lib/evm.mjs';
// @ts-expect-error - .mjs helper
import { recordProof } from './lib/proof.mjs';
import { setUpElection } from '../src/core/election.js';

const QUESTION = 'Mock Governorship Election (demo)';
/** Fictional. Names checked against current Nigerian politicians; parties are not on INEC's register. */
export const CANDIDATES = [
  'Ifeoma Nnadi (Lantern Party)',
  'Habibu Maikano (Talking Drum Party)',
  'Folasade Okunola (Water Pot Party)',
  'Ebiere Pereotu (Canoe Party)',
];
const CLOSE_AT = BigInt(Math.floor(Date.UTC(2026, 11, 20, 23, 59, 0) / 1000));
const THRESHOLD = 2;
/** Invites 0..30 hold registered ML-DSA-87 keys already; the keeper registers more when needed. */
const ALLOWLIST_TO = 30;

const env = loadEnv();
if (env.BOOTH_DEMO_ELECTION_ID && env.BOOTH_DEMO_ELECTION_ID !== '2' && !process.argv.includes('--force')) {
  console.log(`Demo election ${env.BOOTH_DEMO_ELECTION_ID} is already configured. Pass --force to open another.`);
  process.exit(0);
}
const CONTRACT = requireEnv(env, 'ELECTION_CONTRACT_ADDRESS') as Hex;
const master = requireEnv(env, 'BOOTH_INVITES_MNEMONIC');
const abi = JSON.parse(readFileSync('out/Election.sol/Election.json', 'utf8')).abi as Abi;
const client = publicClient();
const relayer = await unifiedAccount(requireEnv(env, 'BOOTH_RELAYER_MNEMONIC'));
const fee = await maxFeePerGas(client);

// ------------------------------------------------- allowlist: invites 0..40

const voters: Hex[] = [];
for (let i = 0; i <= ALLOWLIST_TO; i++) {
  const acct = inviteAccount(master, i);
  const pqc = (await fetchPqcStatus({ rest: NETWORK.rest, address: acct.bech32 })) as {
    registered?: boolean;
    found?: boolean;
  };
  if (!(pqc.registered ?? pqc.found)) throw new Error(`invite ${i} has no registered ML-DSA-87 key`);
  voters.push(acct.evm as Hex);
}
console.log(`allowlist: invites 0..${ALLOWLIST_TO} (${voters.length}), every one with a registered ML-DSA-87 key`);

// --------------------------------------------- the same three trustees, verified

const cards = JSON.parse(readFileSync('build/trustee-cards.json', 'utf8')) as {
  address: string;
  card: Parameters<typeof verifyRecipientCard>[0]['card'];
}[];
const trustees = [];
for (const key of TRUSTEE_ENV_KEYS) {
  const local = trusteeAccount(requireEnv(env, key));
  const uni = await unifiedAccount(requireEnv(env, key));
  const kem = await fetchKemKey({ rest: NETWORK.rest, address: local.bech32 });
  const status = (await fetchPqcStatus({ rest: NETWORK.rest, address: local.bech32 })) as { pubkey: string };
  const recipient = verifyRecipientCard({
    card: cards.find((c) => c.address === local.bech32)!.card,
    chainId: NETWORK.chainId,
    pqPublicKey: fromBase64(status.pubkey),
    mlkemPublicKey: kem.publicKey!,
  });
  trustees.push({ evm: uni.evm as Hex, recipient, keyRef: keccak256(kem.publicKey!) });
}
console.log(`trustees: ${trustees.length} verified, threshold ${THRESHOLD}`);

// ---------------------------------------------------------- create it

await ensureWindow(relayer, { txs: 2, gasEach: 1_500_000, blocks: 17_280 });
const setup = await setUpElection({
  chainId: NETWORK.chainId,
  trustees: trustees.map((t) => t.recipient),
  threshold: THRESHOLD,
});
const head = await client.getBlock();
const args = [
  QUESTION,
  CANDIDATES,
  BigInt(head.timestamp),
  CLOSE_AT,
  THRESHOLD,
  voters,
  trustees.map((t) => t.evm),
  trustees.map((t) => t.keyRef),
  toHex(setup.electionPublicKey),
  setup.shareCommitments,
  setup.sealedShares.map((s: Uint8Array) => toHex(s)),
] as const;

const estimate = await client.estimateContractGas({
  address: CONTRACT,
  abi,
  functionName: 'createElection',
  args,
  account: relayer.evm,
});
const hash = await walletClient(relayer.privateKey).writeContract({
  address: CONTRACT,
  abi,
  functionName: 'createElection',
  args,
  gas: (estimate * 112n) / 100n,
  maxFeePerGas: fee,
  maxPriorityFeePerGas: 0n,
});
const receipt = await client.waitForTransactionReceipt({ hash, timeout: 240_000 });
if (receipt.status !== 'success') throw new Error(`createElection reverted: ${hash}`);
const electionId = (await client.readContract({ address: CONTRACT, abi, functionName: 'electionCount' })) as bigint;

console.log(`\nelection ${electionId}: ${QUESTION}`);
console.log(`  ${CANDIDATES.length} candidates, open until ${new Date(Number(CLOSE_AT) * 1000).toISOString()}`);
console.log(`  tx ${hash}, gas used ${receipt.gasUsed}`);

recordProof({
  proves:
    `"${QUESTION}" opened as election ${electionId} on Election.sol until 20 Dec 2026: 4 fictional candidates, ` +
    `${voters.length} pre-registered demo invites on the allowlist, sealed to the same 3 trustees at 2 of 3. ` +
    `Replaces election 2 as the live demo`,
  txHash: hash,
  gasUsed: receipt.gasUsed,
  lane: 'evm',
});

let dotenv = readFileSync('.env', 'utf8');
for (const [k, v] of [
  ['BOOTH_DEMO_ELECTION_ID', String(electionId)],
  ['BOOTH_DEMO_ELECTION_TX', hash],
] as const) {
  const re = new RegExp(`^${k}=.*$`, 'm');
  dotenv = re.test(dotenv) ? dotenv.replace(re, `${k}=${v}`) : `${dotenv.trimEnd()}\n${k}=${v}\n`;
}
writeFileSync('.env', dotenv, 'utf8');
console.log('\nWrote BOOTH_DEMO_ELECTION_ID and BOOTH_DEMO_ELECTION_TX to .env');
