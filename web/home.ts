/**
 * Home: what Booth does, in ten seconds, and one button.
 *
 * The claim is deliberately narrow. Booth seals a vote so nobody can read it
 * before the polls close, and outsiders cannot read it even with a future
 * quantum computer. It does NOT stop vote buying or coercion (a voter can
 * still photograph their own screen), and after the close any k of the n
 * trustees together can open ballots. The page says both.
 */
import { registerScreen, type ScreenContext } from './main.ts';
import { read, until, type ElectionData } from './chain.ts';
import { el } from './dom.ts';
import { ICONS, icon } from './symbols.ts';

registerScreen({
  id: 'home',
  label: 'Home',

  async render({ mount, pool }: ScreenContext) {
    mount.innerHTML = '';

    const step = (svgMarkup: string, title: string, body: string) =>
      el('li', {}, icon(svgMarkup, 'icon'), el('div', {}, el('strong', {}, title), el('span', {}, body)));

    mount.append(
      el(
        'section',
        { className: 'hero' },
        el('span', { className: 'eyebrow' }, 'A demo secret ballot'),
        el('h1', {}, 'Your vote. Sealed for life.'),
        el(
          'p',
          { className: 'problem' },
          'Many voters worry that their vote can be seen or traced back to them, and ' +
            'vote buyers ask for proof of how someone voted.',
        ),
        el(
          'p',
          { className: 'lede' },
          'Booth locks your vote on your own phone before it is sent. Nobody — not the ' +
            'organisers, not whoever runs this site — can open it before the polls close. ' +
            'And it stays locked against outsiders even when quantum computers arrive.',
        ),
      ),
      el(
        'ol',
        { className: 'steps3' },
        step(ICONS.thumb, 'You vote', 'Tap the box next to your candidate, like thumbprinting a ballot paper.'),
        step(ICONS.phoneLock, 'Sealed on your phone', 'Your vote is locked on this device. Only the locked version is ever sent.'),
        step(ICONS.boxClock, 'Counted only after polls close', 'The key is split between independent trustees. They can only open the box together, after voting ends.'),
      ),
      el(
        'div',
        { className: 'actions' },
        el('a', { className: 'button block', href: '#/vote' }, 'Cast a demo vote'),
      ),
    );

    const strip = el('p', { className: 'live-strip' });
    mount.append(strip);
    if (pool) {
      try {
        const id = BigInt(pool.electionId);
        const e = await read<ElectionData>(pool.contract, 'getElection', [id]);
        strip.append(
          el('span', { className: 'dot' }),
          el('span', {}, `${e.question}: ${e.ballotCount} sealed votes so far, closes in ${until(e.closeAt)}.`),
        );
      } catch {
        /* the strip is decoration; the button still works */
      }
    }

    mount.append(
      el(
        'p',
        { className: 'muted small' },
        'Honest limits: Booth cannot stop someone photographing their own screen, so on ' +
          'its own it does not stop vote buying. What it guarantees is that the vote ' +
          'itself cannot be read before counting. After the polls close, the trustees ' +
          'together can open the ballots to count them — ',
        el('a', { href: '#/results' }, 'see how a finished test election was counted'),
        '.',
      ),
    );
  },
});
