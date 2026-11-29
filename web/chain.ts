/**
 * Everything the browser knows about the chain.
 *
 * Only the EVM RPC is reachable from a page: the REST API and the Tendermint
 * RPC send no CORS headers (measured — docs/VERIFIED-FACTS.md). So this module
 * uses `eth_*` calls exclusively. Anything needing the native lane — opening an
 * EVM authorisation window, registering an ML-DSA-87 key — is done ahead of
 * time by the keeper, never here.
 */
import { createPublicClient, http, type Abi, type Hex } from 'viem';
import ELECTION_ABI from '../src/abi/Election.json';

export const NETWORK = {
  evmChainId: 9800,
  evmRpc: 'https://evm-testnet.qore.host',
  explorer: 'https://explore.qore.network',
  chainId: 'qorechain-diana',
} as const;

/** Written by the keeper into the deploy artifact. Never committed. */
export interface Pool {
  note: string;
  contract: Hex;
  electionId: string;
  /** ML-KEM-1024 + X25519 blob, so the page need not query the event log. */
  electionPublicKey: Hex;
  question: string;
  closeAt: string;
  generatedAtBlock: string;
  invites: {
    index: number;
    address: Hex;
    /**
     * Both keys are public by design. The page needs the secp256k1 key to send
     * and the ML-DSA-87 key to sign, and a browser cannot derive either without
     * a secret. One ballot each, a few cents of testnet QOR, and the master
     * mnemonic is never here.
     */
    privateKey: Hex;
    mldsaSecretKey: Hex;
    expiryHeight: string;
    remainingTxs: string;
    live: boolean;
  }[];
}

/**
 * The finished election shown on Results: "Mock Ward Councillor Election
 * (test)", run by scripts/14-mock-ward.ts exactly like election 3, with five
 * labelled test voters and three separate trustee processes.
 */
export const PROOF_ELECTION = {
  contract: '0xb7d52d7934c5c26a9a8fa623ce3669c5def336e2' as Hex,
  electionId: 5n,
  /** From PROOF.md. Hardcoded because eth_getLogs only reaches 10,000 blocks back. */
  transactions: [
    { label: 'election created', hash: '0x3039a84341db06d0b8f65ab78b97abfa26d7154488cc1c1cb474966e8b0204d2' },
    { label: 'double vote refused (AlreadyVoted)', hash: '0xf2cf52dddd874d493a09650caa0d452ff03f1601ff9bc0d988d466784ec54cf6' },
    { label: 'early tally refused (StillOpen)', hash: '0x91bf7169114e3b4a3966291c1408c2623f9ac72f92bc85c78032108ca1d6d957' },
    { label: 'trustee 3 released its share', hash: '0x00ae72e6438abd5a7a51264fa2b528b320fe878645a77c608c8f5235eaee03b4' },
    { label: 'trustee 1 released its share', hash: '0xf50b733145ab14edcbac01494cd01d615a2d61061477119c2ec4c718bbbb0573' },
    { label: 'trustee 2 released its share', hash: '0xafe25f111ab749c2b96b8a90ad726de8ef9e003ef61579f8f8ccd448c296620e' },
    { label: 'trustee 3 submitted its tally', hash: '0x5e986c315d66cd0d7ff4f9390eb352ea5355632359733f87d034e8bf1d7307c2' },
    { label: 'trustee 1 submitted — result final', hash: '0xc63e71fefab81432c11b11e6d2e7a310b1189a7ed1ce8d34c2b4576edb8e2521' },
    { label: 'trustee 2 submitted — matched the final result', hash: '0x5763a404748118865e772894bc6845b55c234930aceacb6cbb919a0f65b281fc' },
  ] as { label: string; hash: string }[],
} as const;

/**
 * Our first test election (the animal question), shown in the technical proof.
 *
 * Election 3, not 1: both ran the three-process trustee tally, but 3 is the one
 * whose ballots carry an ML-DSA-87 signature sealed inside the envelope and
 * verified at tally against the registry. Election 1 predates that format.
 */
export const FIRST_TEST_ELECTION = {
  contract: '0xb7d52d7934c5c26a9a8fa623ce3669c5def336e2' as Hex,
  electionId: 3n,
  /**
   * The transactions behind this result, as recorded in PROOF.md.
   *
   * Hardcoded rather than discovered from the event log on purpose: this node
   * caps `eth_getLogs` at a 10,000-block range, so by judging week the
   * creation and tally events will be hundreds of thousands of blocks behind
   * the head and a log query would simply return nothing.
   */
  transactions: [
    { label: 'election created', hash: '0xc1095741beb2e4ea163541ef38e59993d689c7f1401660e99d87cdefab87877a' },
    { label: 'double vote refused (AlreadyVoted)', hash: '0x1010853349e9e3f7ceddb6c3448ad9a290609a833d2aa54bd28685568a0e59a9' },
    { label: 'early tally refused (StillOpen)', hash: '0xbdb95bd5666644ec77a426f20d63767bfd098b0c6f21bd89e201369824b9ed9d' },
    { label: 'trustee 1 released its share', hash: '0xd44c583f89c6aae2ddd82706f3d03c75875ca1616838a4d0f03c04ace838b576' },
    { label: 'trustee 1 submitted its tally', hash: '0x5d01214e5b9f6016df9ff0a100e84b483cc87ec91a903cdb5fb17ec104b5027a' },
    { label: 'trustee 2 submitted — result final', hash: '0xb4c7d026494541de03d46363b1117ddace510452a3abf81c30a73671a926cdc6' },
  ],
} as const;

export const abi = ELECTION_ABI as unknown as Abi;

export const client = createPublicClient({
  transport: http(NETWORK.evmRpc),
});

export function read<T>(contract: Hex, functionName: string, args: readonly unknown[] = []) {
  return client.readContract({ address: contract, abi, functionName, args }) as Promise<T>;
}

export interface ElectionData {
  question: string;
  optionCount: number;
  trusteeCount: number;
  threshold: number;
  voterCount: number;
  ballotCount: number;
  releasedCount: number;
  openAt: bigint;
  closeAt: bigint;
  exists: boolean;
  finalized: boolean;
  electionKeyHash: Hex;
}

export async function loadPool(): Promise<Pool | null> {
  try {
    const res = await fetch('./pool.json', { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as Pool;
  } catch {
    // Expected when running locally before the keeper has ever produced one.
    return null;
  }
}

export const txUrl = (hash: string) => `${NETWORK.explorer}/tx/${hash}`;
export const addressUrl = (a: string) => `${NETWORK.explorer}/address/${a}`;

/** Seconds until a timestamp, as a short human string. */
export function until(unixSeconds: bigint): string {
  const secs = Number(unixSeconds) - Math.floor(Date.now() / 1000);
  if (secs <= 0) return 'closed';
  const d = Math.floor(secs / 86_400);
  const h = Math.floor((secs % 86_400) / 3_600);
  const m = Math.floor((secs % 3_600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}
