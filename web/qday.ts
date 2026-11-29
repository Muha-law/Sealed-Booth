/**
 * Q-Day: the same ten ballots, sealed two ways, attacked once.
 *
 * The attacker is handed the classical X25519 private keys — that is the whole
 * model, and it is the honest consequence of a quantum computer rather than a
 * hand-wave about running Shor's algorithm.
 *
 * Nothing on this screen is faked. The left column opens because
 * ChaCha20-Poly1305 really does decrypt once the X25519 secret is known; the
 * right column refuses because QoreSeal's `open()` genuinely throws, and the
 * error code it returns is printed next to each row.
 */
import { registerScreen, type ScreenContext } from './main.ts';
import { el, wait } from './dom.ts';
import {
  attackClassical,
  attackPostQuantum,
  buildSimulation,
  openWithRealKey,
  prepareAttacker,
  type Simulation,
} from '../src/core/qday.ts';

/** Fictional voters (first name, initial) in the fictional 2027 race. */
const VOTERS = [
  { name: 'Chinedu O.', choice: 'Lantern Party' },
  { name: 'Aisha B.', choice: 'Talking Drum Party' },
  { name: 'Tunde A.', choice: 'Water Pot Party' },
  { name: 'Ebiere T.', choice: 'Canoe Party' },
  { name: 'Zainab M.', choice: 'Lantern Party' },
  { name: 'Emeka N.', choice: 'Talking Drum Party' },
  { name: 'Funmilayo K.', choice: 'Canoe Party' },
  { name: 'Yakubu S.', choice: 'Water Pot Party' },
  { name: 'Terver A.', choice: 'Lantern Party' },
  { name: 'Kemi D.', choice: 'Talking Drum Party' },
];

registerScreen({
  id: 'qday',
  label: 'Q-Day',

  async render({ mount }: ScreenContext) {
    await renderQday(mount);
  },
});

/**
 * Draws the screen from scratch. Reset calls this again, which seals twenty
 * brand-new ballots with fresh keys: a replay is a real second run, not a
 * rewind of the first.
 */
async function renderQday(mount: HTMLElement) {
    mount.innerHTML = '';

    mount.append(
      el('h2', {}, 'Q-Day: what happens when quantum computers arrive?'),
      el('p', { className: 'sim-badge' }, 'SIMULATION — no real election is involved, and no quantum computer exists'),
      el(
        'div',
        { className: 'story' },
        el(
          'p',
          {},
          'It’s 2040. Someone saved every encrypted ballot from a 2027 election. That was easy: ' +
            'on a blockchain, the locked ballots are public for anyone to copy and keep.',
        ),
        el(
          'p',
          {},
          'Now they have a quantum computer — a new kind of computer that can break the locks most ' +
            'systems use today. They want to know how each person voted.',
        ),
        el(
          'p',
          {},
          'Below are ten voters’ ballots, locked two ways. On the left, the way most encrypted ' +
            'systems lock data today. On the right, the way Booth locks every vote.',
        ),
      ),
      el('p', { className: 'loading', id: 'qday-building' }, 'Locking twenty ballots…'),
    );

    // 300ms of real ML-KEM-1024 and X25519 work. Yield first so the message paints.
    await wait(16);
    const sim: Simulation = buildSimulation(VOTERS);
    const attacker = prepareAttacker(sim);
    document.getElementById('qday-building')?.remove();

    const button = el('button', { type: 'button' }, 'Fast-forward to 2040');
    const reset = el('button', { type: 'button', className: 'secondary', hidden: true }, 'Reset');
    reset.addEventListener('click', () => {
      reset.disabled = true;
      void renderQday(mount);
    });
    const actions = el('div', { className: 'actions' }, button, reset);
    const verdict = el('p', { className: 'muted' });

    const grid = el('div', { className: 'qday-grid' });
    const left = el('div', { className: 'qday-col' });
    const right = el('div', { className: 'qday-col' });

    left.append(
      el('h3', {}, 'Locked the usual way'),
      el('p', { className: 'muted small' }, 'Today’s common encryption (X25519 + ChaCha20-Poly1305)'),
    );
    right.append(
      el('h3', {}, 'Locked the Booth way'),
      el('p', { className: 'muted small' }, 'Quantum-safe ML-KEM-1024, combined with X25519'),
    );

    const leftRows: HTMLElement[] = [];
    const rightRows: HTMLElement[] = [];

    sim.ballots.forEach((ballot) => {
      const l = el('div', { className: 'qday-row sealed' }, el('span', {}, '🔒 locked ballot'));
      const r = el('div', { className: 'qday-row sealed' }, el('span', {}, '🔒 locked ballot'));
      leftRows.push(l);
      rightRows.push(r);
      left.append(l);
      right.append(r);
      void ballot;
    });

    grid.append(left, right);
    mount.append(actions, verdict, grid);

    button.addEventListener('click', async () => {
      button.disabled = true;
      verdict.className = 'warn';
      verdict.textContent =
        'The quantum computer breaks the classical (X25519) keys for both ballot boxes…';
      await wait(500);

      let broken = 0;
      let held = 0;

      for (let i = 0; i < sim.ballots.length; i++) {
        const ballot = sim.ballots[i]!;

        // LEFT: the recovered secret is all it takes.
        try {
          const revealed = attackClassical(ballot.classical, sim.recovered.classicalSecret);
          const row = leftRows[i]!;
          row.className = 'qday-row broken';
          row.replaceChildren(el('span', {}, '🔓 ' + revealed));
          broken++;
        } catch (err) {
          // Would mean the classical baseline was wrong. Say so rather than hide it.
          const row = leftRows[i]!;
          row.className = 'qday-row';
          row.replaceChildren(
            el('span', { className: 'error' }, `classical attack failed: ${String(err)}`),
          );
        }

        // RIGHT: same recovered X25519 secret, plus the on-chain ML-KEM public
        // key. QoreSeal refuses, and we print its own error code.
        const result = attackPostQuantum(ballot.postQuantum, attacker);
        const row = rightRows[i]!;
        if (result.opened) {
          // Must never happen. If it ever does, show it loudly.
          row.className = 'qday-row broken';
          row.replaceChildren(el('span', { className: 'error' }, '🔓 ' + result.plaintext));
        } else {
          row.className = 'qday-row held';
          row.replaceChildren(
            el('span', {}, '🔒 still locked'),
            el('code', {}, result.code),
          );
          held++;
        }

        await wait(70); // cascade, for the camera
      }

      // Neutral, not green: half of this line is ten voters losing their secrecy.
      verdict.className = held === sim.ballots.length ? 'verdict' : 'error';
      verdict.textContent =
        `${broken} of ${sim.ballots.length} voters on the left are exposed, names and all. ` +
        `${held} of ${sim.ballots.length} on the right are still locked.`;

      await wait(400);
      mount.append(
        el(
          'div',
          { className: 'panel' },
          el('h3', {}, 'Why the Booth side held'),
          el(
            'p',
            { className: 'muted' },
            'Booth’s lock needs two keys at once: an ordinary one and a quantum-safe one ' +
              '(ML-KEM-1024). A quantum computer can rebuild the ordinary key, but not the ' +
              'quantum-safe one, and half a key opens nothing.',
          ),
          el(
            'p',
            { className: 'muted small' },
            'The codes on the right are the encryption library’s own refusal messages, not ' +
              'labels this page made up. And the ballots are real: with the right key they open to ',
            el('code', {}, openWithRealKey(sim.ballots[0]!.postQuantum, sim)),
            '.',
          ),
          el(
            'div',
            { className: 'caveat' },
            el(
              'p',
              { className: 'muted' },
              el('strong', {}, 'What this does not claim. '),
              'Booth still relies on its trustees: any 2 of the 3, together, can open ballots ' +
                'after the polls close, quantum computer or not. Q-Day is about the locked votes ' +
                'on the blockchain outliving today’s encryption — not about trusting nobody.',
            ),
          ),
        ),
      );
      reset.hidden = false;
    });
}
