/**
 * Records the demo video, one clip per DEMO_SCRIPT.md segment, from the live
 * site at 1920x1080, following the script's DO steps and timing.
 *
 *   node scripts/record-demo.mjs                 all six segments
 *   node scripts/record-demo.mjs 0140 0215       only those
 *   node scripts/record-demo.mjs 0040 --recast   re-record the ballot segment (casts again)
 *
 * Clips land in ~/booth-video/<segment>.mp4, outside the repo. Needs ffmpeg on
 * PATH (or FFMPEG=<path>).
 *
 * Exactly ONE real ballot is cast, in 0040. Before pressing Seal the script
 * writes booth-video/cast.json, and refuses to record 0040 again while that
 * file exists unless --recast is passed. If fewer than 3 demo voters are
 * usable it runs the keeper workflow first and waits for it.
 *
 * Capture is Chrome's own screencast (JPEG frames, timed on arrival) encoded
 * with x264, not Playwright's recordVideo, whose fixed ~1 Mbit/s VP8 blurs
 * small text at 1080p. Following a different page mid-clip is how the clips
 * "switch tabs" (explorer, PROOF.md, README).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { parseAbi } from 'viem';
import { publicClient } from './lib/evm.mjs';

const SITE = 'https://muha-law.github.io/Sealed-Booth/';
const REPO = 'https://github.com/Muha-law/Sealed-Booth';
// Row 19's Cosmos hash: the explorer cannot look up the EVM one (0x91c32257…).
const ROW19_TX = 'https://explore.qore.network/tx/E55392D749449AF9A2E0E96B2C6EB012092E003A40BA8BD16A60A472D6DC9354';
const OUT = process.env.BOOTH_VIDEO_DIR ?? join(homedir(), 'booth-video');
const FFMPEG = process.env.FFMPEG ?? 'ffmpeg';
// Output is 1920x1080. The page is laid out at 1280x720 CSS px and rendered at
// 1.5x, like a browser zoomed to 150 %: the site's narrow column fills the
// frame and text stays sharp.
const W = 1920;
const H = 1080;
const VW = 1280;
const VH = 720;
const CAST_MARKER = join(OUT, 'cast.json');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (m) => console.log(m);

// ------------------------------------------------------------------ cursor
// Injected into every page: a drawn arrow that follows real mouse events, and
// a ring on press. Only this recording browser sees it; the site is untouched.
const CURSOR = () => {
  const ensure = () => {
    let c = document.getElementById('__demo_cursor');
    if (c) return c;
    c = document.createElement('div');
    c.id = '__demo_cursor';
    c.innerHTML =
      '<svg width="30" height="30" viewBox="0 0 24 24"><path d="M4 2.5 19.5 11l-6.6 1.9-3.1 6.6z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    Object.assign(c.style, { position: 'fixed', left: '0', top: '0', zIndex: '2147483647', pointerEvents: 'none', transform: 'translate(-200px,-200px)' });
    document.documentElement.appendChild(c);
    return c;
  };
  addEventListener('mousemove', (e) => { ensure().style.transform = `translate(${e.clientX - 5}px,${e.clientY - 3}px)`; }, true);
  addEventListener('mousedown', (e) => {
    const r = document.createElement('div');
    Object.assign(r.style, {
      position: 'fixed', left: `${e.clientX - 18}px`, top: `${e.clientY - 18}px`, width: '36px', height: '36px',
      borderRadius: '50%', border: '3px solid rgba(11,107,58,.85)', zIndex: '2147483646', pointerEvents: 'none',
      transition: 'transform .45s ease-out, opacity .45s ease-out',
    });
    document.documentElement.appendChild(r);
    requestAnimationFrame(() => { r.style.transform = 'scale(1.8)'; r.style.opacity = '0'; });
    setTimeout(() => r.remove(), 600);
  }, true);
};

const where = new WeakMap();
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

async function moveTo(page, x, y, ms = 800) {
  const from = where.get(page) ?? { x: VW * 0.62, y: VH * 0.78 };
  const n = Math.max(6, Math.round(ms / 16));
  for (let i = 1; i <= n; i++) {
    const e = ease(i / n);
    await page.mouse.move(from.x + (x - from.x) * e, from.y + (y - from.y) * e);
    await sleep(16);
  }
  where.set(page, { x, y });
}

/** Scroll smoothly so the element is comfortably on screen, if it is not already. */
async function reveal(loc) {
  const b = await loc.boundingBox();
  if (b && b.y > 70 && b.y + Math.min(b.height, 300) < VH - 60) return;
  await loc.evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  await sleep(1100);
}

/** Move the cursor to just inside the start of an element, as a presenter points. */
async function point(page, loc, ms = 800) {
  loc = loc.first();
  await loc.waitFor({ state: 'visible', timeout: 30_000 });
  await reveal(loc);
  const b = await loc.boundingBox();
  await moveTo(page, b.x + Math.min(b.width * 0.35, 90), b.y + b.height * 0.62, ms);
}

async function click(page, loc, ms = 800) {
  loc = loc.first();
  await loc.waitFor({ state: 'visible', timeout: 30_000 });
  await reveal(loc);
  const b = await loc.boundingBox();
  await moveTo(page, b.x + b.width / 2, b.y + b.height / 2, ms);
  await sleep(150);
  await page.mouse.down();
  await sleep(90);
  await page.mouse.up();
}

/** After a page loads, park the cursor so it is visible from the first frame. */
async function showCursor(page, x = VW * 0.62, y = VH * 0.78) {
  where.set(page, { x, y });
  await page.mouse.move(x, y);
}

// ---------------------------------------------------------------- recorder
class Recorder {
  constructor(name) {
    this.name = name;
    this.dir = join(OUT, `.frames-${name}`);
    rmSync(this.dir, { recursive: true, force: true });
    mkdirSync(this.dir, { recursive: true });
    this.frames = [];
  }

  /** Record this page from now on (the on-screen "tab" switch). */
  async follow(page) {
    const old = this.session;
    this.session = null;
    if (old) await old.send('Page.stopScreencast').catch(() => {});
    await page.bringToFront();
    const s = await page.context().newCDPSession(page);
    const first = new Promise((resolve) => {
      s.on('Page.screencastFrame', ({ data, sessionId }) => {
        s.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
        if (this.session !== s || this.done) return;
        const file = join(this.dir, `${String(this.frames.length).padStart(6, '0')}.jpg`);
        writeFileSync(file, Buffer.from(data, 'base64'));
        this.frames.push({ t: Date.now() / 1000, file });
        resolve();
      });
    });
    this.session = s;
    await s.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
    await first;
    this.t0 ??= this.frames[0].t;
  }

  /** Wait until `s` seconds into the clip; report a step that runs late rather than cutting it. */
  async at(s) {
    const wait = (this.t0 + s) * 1000 - Date.now();
    if (wait > 0) await sleep(wait);
    else if (wait < -400) log(`    ${this.name}: step planned for ${s}s ran ${(-wait / 1000).toFixed(1)}s late`);
  }

  async stop() {
    this.done = true;
    const end = Date.now() / 1000;
    await this.session?.send('Page.stopScreencast').catch(() => {});
    const lines = ['ffconcat version 1.0'];
    this.frames.forEach((f, i) => {
      const next = this.frames[i + 1]?.t ?? end;
      lines.push(`file '${f.file.replace(/\\/g, '/')}'`, `duration ${Math.max(next - f.t, 0.001).toFixed(4)}`);
    });
    lines.push(`file '${this.frames.at(-1).file.replace(/\\/g, '/')}'`); // concat demuxer drops the last duration otherwise
    const list = join(this.dir, 'list.ffconcat');
    writeFileSync(list, lines.join('\n'));
    const out = join(OUT, `${this.name}.mp4`);
    const r = spawnSync(FFMPEG, [
      '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list,
      '-vf', `fps=30,scale=${W}:${H}:flags=lanczos,format=yuv420p`,
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-movflags', '+faststart', out,
    ], { stdio: 'inherit' });
    if (r.status !== 0) throw new Error(`ffmpeg failed for ${this.name} (frames kept in ${this.dir})`);
    rmSync(this.dir, { recursive: true, force: true });
    log(`    ${out}  ${(end - this.t0).toFixed(1)} s, ${this.frames.length} frames`);
  }
}

// ------------------------------------------------------------ demo voters
async function ensurePool() {
  const pool = await (await fetch(`${SITE}pool.json`, { cache: 'no-store' })).json();
  const client = publicClient();
  const block = await client.getBlockNumber();
  const abi = parseAbi(['function hasVoted(uint256 electionId, address voter) view returns (bool)']);
  let usable = 0;
  for (const i of pool.invites) {
    if (BigInt(i.expiryHeight) <= block + 200n) continue;
    const voted = await client.readContract({ address: pool.contract, abi, functionName: 'hasVoted', args: [BigInt(pool.electionId), i.address] });
    if (!voted) usable++;
  }
  return usable;
}

async function ensureVoters() {
  let usable = await ensurePool();
  log(`  demo voters usable: ${usable}`);
  if (usable >= 3) return;
  log('  pool is low: running the keeper workflow');
  const gh = (args) => spawnSync('gh', args, { encoding: 'utf8' });
  if (gh(['workflow', 'run', 'keeper.yml']).status !== 0) throw new Error('could not start the keeper workflow');
  await sleep(8000);
  const id = gh(['run', 'list', '--workflow', 'keeper.yml', '--event', 'workflow_dispatch', '-L', '1', '--json', 'databaseId', '--jq', '.[0].databaseId']).stdout.trim();
  if (gh(['run', 'watch', id, '--exit-status', '--interval', '15']).status !== 0) throw new Error(`keeper run ${id} failed`);
  usable = await ensurePool();
  log(`  demo voters usable after the keeper: ${usable}`);
  if (usable < 1) throw new Error('no demo voter available even after the keeper ran');
}

// ---------------------------------------------------------------- segments
async function openHome(ctx) {
  const page = await ctx.newPage();
  await page.goto(SITE, { waitUntil: 'load' });
  await page.waitForFunction(() => /demo voters ready|no demo voters/.test(document.getElementById('chain-status')?.textContent ?? ''), null, { timeout: 60_000 });
  await showCursor(page);
  return page;
}

const SEGMENTS = {
  // 0:00-0:20 · The problem. Home, still; the cursor drifts to the headline.
  async '0000'(ctx, rec) {
    const page = await openHome(ctx);
    await showCursor(page, VW * 0.72, VH * 0.86);
    await rec.follow(page);
    await rec.at(3);
    await point(page, page.locator('h1'), 2200);
    await rec.at(20);
  },

  // 0:20-0:40 · What Booth is. Point at the three steps in turn.
  async '0020'(ctx, rec) {
    const page = await openHome(ctx);
    await rec.follow(page);
    await rec.at(1.5);
    await point(page, page.locator('.steps3 strong', { hasText: 'You vote' }), 1000);
    await rec.at(8);
    await point(page, page.locator('.steps3 strong', { hasText: 'Sealed on your phone' }), 1000);
    await rec.at(14);
    await point(page, page.locator('.steps3 strong', { hasText: 'Counted only after polls close' }), 1000);
    await rec.at(20);
  },

  // 0:40-1:40 · Live: thumbprint, confirm, seal, proof, then Results. THE ONE BALLOT.
  async '0040'(ctx, rec) {
    const page = await openHome(ctx);
    await rec.follow(page);

    await rec.at(1); // 0:40
    await click(page, page.locator('#screen a.button', { hasText: 'Cast a demo vote' }));
    await rec.at(5);
    await point(page, page.getByText(/Voting as public demo identity #\d+/));
    await rec.at(9);
    await point(page, page.locator('.ballot-title strong'), 900);

    await rec.at(15); // 0:55
    await click(page, page.locator('.choice', { hasText: 'Habibu Maikano' }).locator('.thumb'));
    await rec.at(18);
    await click(page, page.getByRole('button', { name: 'Review my vote' }));
    await page.getByText('Check your vote').waitFor();
    await rec.at(21.5);
    writeFileSync(CAST_MARKER, JSON.stringify({ castAt: new Date().toISOString(), segment: '0040' }, null, 2));
    await click(page, page.getByRole('button', { name: 'Seal and cast my vote' }));
    await page.getByRole('heading', { name: 'Your vote is sealed' }).waitFor({ timeout: 180_000 });
    const ballot = await page.locator('.sealed-hero').innerText();
    log(`    cast: ${ballot.split('\n').find((l) => /Ballot #/.test(l))}`);

    await rec.at(35); // 1:15
    await click(page, page.locator('summary', { hasText: 'See the proof' }));
    await rec.at(37.5);
    await point(page, page.getByText(/inclusion check passed/));
    await rec.at(40.5);
    await point(page, page.locator('tr', { hasText: 'Fingerprint of your locked vote' }).locator('code'));
    await rec.at(42.5);
    await point(page, page.locator('tr', { hasText: 'Fingerprint stored on chain' }).locator('code'));
    await rec.at(44.5);
    // The receipt links the block until the transaction's Cosmos hash is indexed.
    await page.waitForFunction(() => /\/tx\//.test([...document.querySelectorAll('a')].find((a) => /view on the explorer/.test(a.textContent ?? ''))?.href ?? ''), null, { timeout: 30_000 });
    const popupP = ctx.waitForEvent('page');
    await click(page, page.getByRole('link', { name: /view on the explorer/ }));
    const explorer = await popupP;
    await explorer.waitForLoadState('load');
    await sleep(1500); // let the explorer finish rendering before the "tab" shows
    await showCursor(explorer, VW * 0.4, VH * 0.45);
    await rec.follow(explorer);
    await moveTo(explorer, VW * 0.33, VH * 0.32, 900);
    await sleep(1100); // about two seconds on the explorer
    await rec.follow(page);
    await explorer.close();

    await rec.at(50); // 1:30
    await click(page, page.locator('#nav a', { hasText: 'Results' }));
    await rec.at(53);
    await point(page, page.getByText(/sealed votes so far/));
    await rec.at(55.5);
    await point(page, page.getByRole('heading', { name: 'A finished test election' }));
    await rec.at(58);
    await point(page, page.getByRole('heading', { name: /How do we know it.s honest\?/ }));
    await rec.at(60);
  },

  // 1:40-2:15 · Q-Day. Badge, first line of the story, fast-forward, then both columns.
  async '0140'(ctx, rec) {
    const page = await ctx.newPage();
    await page.goto(`${SITE}#/results`, { waitUntil: 'load' });
    await page.getByRole('heading', { name: 'A finished test election' }).waitFor({ timeout: 60_000 });
    await showCursor(page);
    await rec.follow(page);
    await rec.at(1);
    await click(page, page.locator('#nav a', { hasText: 'Q-Day' }));
    await rec.at(3);
    await point(page, page.locator('.sim-badge'), 900);
    await rec.at(7);
    await point(page, page.locator('.story').first(), 900);
    await rec.at(11);
    await click(page, page.getByRole('button', { name: 'Fast-forward to 2040' }));
    await rec.at(13);
    await point(page, page.getByRole('heading', { name: 'Locked the usual way' }), 1000);
    await rec.at(18);
    await point(page, page.locator('.qday-col').first().locator('.qday-row').nth(2), 900);
    await rec.at(24);
    await point(page, page.getByRole('heading', { name: 'Locked the Booth way' }), 1000);
    await rec.at(29);
    await point(page, page.locator('.qday-col').nth(1).locator('.qday-row').nth(2), 900);
    await rec.at(35);
  },

  // 2:15-2:40 · We broke our own v1. PROOF.md tab at Booth.sol rows 18-20, then the explorer tab for row 19.
  async '0215'(ctx, rec) {
    const proof = await ctx.newPage();
    await proof.goto(`${REPO}/blob/main/PROOF.md`, { waitUntil: 'load' });
    const row = (n) => proof.locator('article tr, .markdown-body tr').filter({ has: proof.locator('td:first-child', { hasText: new RegExp(`^${n}$`) }) }).first();
    await row(18).waitFor({ timeout: 60_000 });
    await row(19).evaluate((el) => el.scrollIntoView({ block: 'center' })); // the tab was left scrolled here
    const explorer = await ctx.newPage();
    await explorer.goto(ROW19_TX, { waitUntil: 'load' });
    await sleep(2000);
    await showCursor(explorer, VW * 0.4, VH * 0.45);
    await showCursor(proof, VW * 0.55, VH * 0.8);

    await rec.follow(proof);
    await rec.at(1.5);
    await point(proof, row(18).locator('td').nth(1), 1000);
    await rec.at(4.5);
    await point(proof, row(19).locator('td').nth(1), 900);
    await rec.at(7.5);
    await point(proof, row(20).locator('td').nth(1), 900);
    await rec.at(8); // starting capture on another page takes about 2 s
    await rec.follow(explorer);
    await rec.at(11);
    await moveTo(explorer, VW * 0.33, VH * 0.3, 1000);
    await rec.at(17);
    await moveTo(explorer, VW * 0.38, VH * 0.5, 1200);
    await rec.at(25);
  },

  // 2:40-3:00 · Honest limits on Home, then the README's Honest limitations on GitHub.
  async '0240'(ctx, rec) {
    const readme = await ctx.newPage();
    await readme.goto(REPO, { waitUntil: 'load' });
    const heading = readme.locator('h2', { hasText: 'Honest limitations' }).first();
    await heading.waitFor({ timeout: 60_000 });
    await heading.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 110));
    await showCursor(readme, VW * 0.55, VH * 0.8);
    const page = await openHome(ctx);

    await rec.follow(page);
    await rec.at(1);
    await point(page, page.getByText(/^Honest limits:/), 1200);
    await rec.at(5);
    await moveTo(page, (where.get(page).x) + 380, where.get(page).y + 4, 2500);
    await rec.at(7.5); // starting capture on another page takes about 2 s
    // GitHub renders the README's diagrams late and they push the heading down: re-aim off camera.
    await heading.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 110));
    await rec.follow(readme);
    await rec.at(10.5);
    await point(readme, heading, 1000);
    await rec.at(13.5);
    await point(readme, readme.locator('li', { hasText: 'Booth does not stop vote buying' }), 1000);
    await rec.at(20);
  },
};

// --------------------------------------------------------------------- main
const args = process.argv.slice(2);
const recast = args.includes('--recast');
const wanted = args.filter((a) => !a.startsWith('--'));
const names = wanted.length ? wanted : Object.keys(SEGMENTS);
for (const n of names) if (!SEGMENTS[n]) throw new Error(`unknown segment ${n}; have ${Object.keys(SEGMENTS).join(' ')}`);
mkdirSync(OUT, { recursive: true });
if (spawnSync(FFMPEG, ['-version']).status !== 0) throw new Error(`ffmpeg not found (set FFMPEG=<path to ffmpeg.exe>)`);

if (names.includes('0040')) {
  if (existsSync(CAST_MARKER) && !recast) {
    throw new Error(`a ballot was already cast for this video (${CAST_MARKER}); pass --recast to cast another`);
  }
  await ensureVoters();
}

const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const name of names) {
    log(`\n--- segment ${name}`);
    const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: W / VW, colorScheme: 'light', locale: 'en-GB' });
    await ctx.addInitScript(CURSOR);
    // As DEMO_SCRIPT's prep says: the explorer switched to Testnet (it opens on Mainnet).
    await ctx.addCookies([{ name: 'qore-network', value: 'testnet', domain: 'explore.qore.network', path: '/' }]);
    const rec = new Recorder(name);
    try {
      await SEGMENTS[name](ctx, rec);
      await rec.stop();
    } finally {
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
log(`\nclips: ${readdirSync(OUT).filter((f) => f.endsWith('.mp4')).join(', ')} in ${OUT}`);
