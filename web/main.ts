/**
 * Booth's shell: routing and the chain status line.
 *
 * The Vote, Results and Q-Day screens register themselves here. Each screen
 * renders into #screen and may read the chain; none of them talk to a server,
 * because there isn't one.
 */
import {
  NETWORK,
  PROOF_ELECTION,
  client,
  loadPool,
  read,
  type ElectionData,
  type Pool,
} from './chain.ts';
import './style.css';

export interface ScreenContext {
  pool: Pool | null;
  mount: HTMLElement;
}

type Screen = {
  id: string;
  label: string;
  render: (ctx: ScreenContext) => void | Promise<void>;
};

const screens: Screen[] = [];
export function registerScreen(screen: Screen) {
  screens.push(screen);
}

const mount = document.getElementById('screen')!;
const nav = document.getElementById('nav')!;
const statusLine = document.getElementById('chain-status')!;

let pool: Pool | null = null;

function currentId(): string {
  const hash = location.hash.replace(/^#\/?/, '');
  return screens.some((s) => s.id === hash) ? hash : (screens[0]?.id ?? '');
}

function renderNav() {
  const active = currentId();
  nav.innerHTML = '';
  for (const s of screens) {
    const a = document.createElement('a');
    a.href = `#/${s.id}`;
    a.textContent = s.label;
    a.className = s.id === active ? 'active' : '';
    nav.append(a);
  }
}

async function route() {
  renderNav();
  const screen = screens.find((s) => s.id === currentId());
  window.scrollTo(0, 0);
  if (!screen) {
    mount.innerHTML = '<p class="error">No screens are registered.</p>';
    return;
  }
  mount.innerHTML = '<p class="loading">Loading…</p>';
  try {
    await screen.render({ pool, mount });
  } catch (err) {
    mount.innerHTML = '';
    const p = document.createElement('p');
    p.className = 'error';
    // Show the real error. Never a fabricated success.
    p.textContent = `Something failed: ${err instanceof Error ? err.message : String(err)}`;
    mount.append(p);
  }
}

async function showChainStatus() {
  try {
    const [block, chainId] = await Promise.all([client.getBlockNumber(), client.getChainId()]);
    if (chainId !== NETWORK.evmChainId) {
      statusLine.textContent = `Connected to chain ${chainId}, expected ${NETWORK.evmChainId}.`;
      statusLine.className = 'error';
      return;
    }
    const proof = await read<ElectionData>(PROOF_ELECTION.contract, 'getElection', [
      PROOF_ELECTION.electionId,
    ]);
    // pool.json is refreshed only hourly, so drop invites that have voted since.
    const p = pool;
    const ready = p
      ? (await Promise.all(p.invites.map((i) => read<boolean>(p.contract, 'hasVoted', [BigInt(p.electionId), i.address])))).filter((v) => !v).length
      : 0;
    statusLine.textContent =
      `Live from block ${block} · test election ${PROOF_ELECTION.electionId}: ` +
      `${proof.ballotCount} votes counted` +
      (p ? ` · demo election ${p.electionId}: ${ready} demo voters ready` : ' · no demo voters published');
  } catch (err) {
    statusLine.textContent = `Could not reach ${NETWORK.evmRpc}: ${
      err instanceof Error ? err.message : String(err)
    }`;
    statusLine.className = 'error';
  }
}

async function boot() {
  pool = await loadPool();

  // Imported SEQUENTIALLY, not with Promise.all. Each module registers itself
  // as a side effect, so a parallel import makes nav order — and therefore the
  // landing screen — depend on which chunk happens to arrive first. That is
  // fine on a warm cache and wrong on a cold one, which is what a first-time
  // visitor gets: it showed Vote instead of Results.
  await import('./home.ts');
  await import('./vote.ts');
  await import('./results.ts');
  await import('./qday.ts');
  window.addEventListener('hashchange', route);
  await route();
  await showChainStatus();
}

void boot();
