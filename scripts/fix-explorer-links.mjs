/**
 * Rewrites explorer links from EVM transaction hashes to Cosmos ones.
 *
 *   node scripts/fix-explorer-links.mjs
 *
 * explore.qore.network looks a transaction up by its Cosmos hash, so a link
 * to /tx/0x<evm hash> shows "Transaction not found" even on Testnet. Every
 * EVM transaction is also a Cosmos transaction (MsgEthereumTx) whose hash
 * CometBFT indexes under ethereum_tx.ethereumTxHash; this looks each one up
 * and rewrites:
 *   - explore.qore.network/tx/0x... links in the Markdown files below
 *   - `hash: '0x...'` entries in web/chain.ts's hard-coded transaction lists
 * Display text such as PROOF.md's `0xc63e…` column is left as the EVM hash.
 * Safe to re-run: only 0x links are touched. Stops without writing anything
 * if a single lookup fails.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const RPC = 'https://rpc-testnet.qore.host';
const FILES = ['PROOF.md', 'README.md', 'SUBMISSION_CHECKLIST.md', 'DEMO_SCRIPT.md', 'docs/VERIFIED-FACTS.md', 'web/chain.ts'];
const LINK = /(explore\.qore\.network\/tx\/)(0x[0-9a-fA-F]{64})/g;
const LIST = /(hash: ')(0x[0-9a-fA-F]{64})(')/g;

export async function cosmosHash(evmHash) {
  const q = encodeURIComponent(`"ethereum_tx.ethereumTxHash='${evmHash.toLowerCase()}'"`);
  const res = await fetch(`${RPC}/tx_search?query=${q}`);
  const j = await res.json();
  const hit = j.result?.txs?.[0]?.hash;
  if (!hit) throw new Error(`no Cosmos transaction indexed for ${evmHash}: ${JSON.stringify(j.error ?? j.result).slice(0, 200)}`);
  return hit;
}

const texts = Object.fromEntries(FILES.map((f) => { try { return [f, readFileSync(f, 'utf8')]; } catch { return [f, null]; } }));
const wanted = new Set();
for (const t of Object.values(texts)) {
  if (!t) continue;
  for (const m of t.matchAll(LINK)) wanted.add(m[2].toLowerCase());
  for (const m of t.matchAll(LIST)) wanted.add(m[2].toLowerCase());
}
const map = new Map();
for (const h of wanted) map.set(h, await cosmosHash(h)); // throws before any file is written
for (const [f, t] of Object.entries(texts)) {
  if (!t) continue;
  const out = t.replace(LINK, (_, pre, h) => pre + map.get(h.toLowerCase())).replace(LIST, (_, a, h, b) => a + map.get(h.toLowerCase()) + b);
  if (out !== t) writeFileSync(f, out);
  const n = (t.match(LINK)?.length ?? 0) + (t.match(LIST)?.length ?? 0);
  console.log(`${f.padEnd(26)} ${n} rewritten`);
}
console.log(`${map.size} distinct EVM transactions mapped to Cosmos hashes`);
