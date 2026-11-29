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
  rpc: 'https://rpc-testnet.qore.host',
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
  /**
   * From PROOF.md. Hardcoded because eth_getLogs only reaches 10,000 blocks back.
   * Cosmos hashes, not EVM ones: the explorer looks transactions up by those.
   */
  transactions: [
    { label: 'election created', hash: '8B75D44CE071C22268157329CF45233D225CA23CCC1364A82FB8E3F12943A751' },
    { label: 'double vote refused (AlreadyVoted)', hash: 'C4C94CE3723ADABB5AAB6C924DB95E9113D78BD42F983D48150376D4D95A45B1' },
    { label: 'early tally refused (StillOpen)', hash: '52AE2CED6F80B6DE6E5329C9E8B4DFF4256202EDC998CDAF5A5E63AFDAE8EDDE' },
    { label: 'trustee 3 released its share', hash: '1AC56597A75ECFDFD956881FB51F4720DD5F6B110B6E9E2F753295D6FFD5CCCE' },
    { label: 'trustee 1 released its share', hash: '312C27A5668AD513B6442E020A82C22E57B6D93B18AD75D9E2C734C7CEC87757' },
    { label: 'trustee 2 released its share', hash: '592EAE57D5C05D826D743384CA75703459CE434EDF029EEB4F16F60493DA05EB' },
    { label: 'trustee 3 submitted its tally', hash: '8FE8130333C8E1720AA49479B1CFA288F882A6BD83247FFB39DE604A44AF8C20' },
    { label: 'trustee 1 submitted — result final', hash: '9E45410229082CAC79952154207740F224F3CDD772FB6D1AEFF50F7A8810395F' },
    { label: 'trustee 2 submitted — matched the final result', hash: '8F35552225C2412A9AAA0B0DBAD393C9B814506026EB6894619F7B8A43B4B3DE' },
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
   * the head and a log query would simply return nothing. Cosmos hashes, not
   * EVM ones: the explorer looks transactions up by those.
   */
  transactions: [
    { label: 'election created', hash: '5D53737822ED9FCE74D77DA5C89385BDA780BA4C6B78876DD3E5A64B53FB58F2' },
    { label: 'double vote refused (AlreadyVoted)', hash: '572B22410E81119343BFB30DF5FCC7A4B54E12B771E39D37B47D4C052C726E5F' },
    { label: 'early tally refused (StillOpen)', hash: '4F00825C342390B17E085E7943A897D7A69419A8378A047249ACBF8D0ECFB10A' },
    { label: 'trustee 1 released its share', hash: 'D9D6B7785048819B96252A3132674987E0C51D6AAD0FC32ED130EF6CF1A7FD63' },
    { label: 'trustee 1 submitted its tally', hash: '907EB9747AD1980913A3C00ABFEF625FB7221599082201BA4D91B5DF8D826411' },
    { label: 'trustee 2 submitted — result final', hash: 'D432D6E25074CA6949A4919E3CC710C4247D2C2AFB98AE0BB01C31A64F2FD15D' },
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

/** An explorer link. `hash` must be the Cosmos hash: the explorer cannot find a 0x EVM hash. */
export const txUrl = (hash: string) => `${NETWORK.explorer}/tx/${hash}`;

/**
 * The Cosmos hash of an EVM transaction, from CometBFT's index. Polls briefly,
 * since a just-confirmed transaction can take a few seconds to be indexed.
 */
export async function cosmosTxHash(evmHash: string, tries = 8): Promise<string | null> {
  const q = encodeURIComponent(`"ethereum_tx.ethereumTxHash='${evmHash.toLowerCase()}'"`);
  for (let i = 0; i < tries; i++) {
    try {
      const j = await (await fetch(`${NETWORK.rpc}/tx_search?query=${q}`)).json();
      const hit = j.result?.txs?.[0]?.hash;
      if (typeof hit === 'string') return hit;
    } catch {
      // network blip: try again
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  return null;
}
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
