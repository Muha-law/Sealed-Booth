/**
 * Icons and the fictional party symbols, as inline SVG in currentColor.
 *
 * The parties are invented for the demo. Their symbols are deliberately simple
 * everyday objects that no party on INEC's register uses as far as we could
 * check (broom, umbrella, cockerel, cassava, boot and maize are all taken).
 * None of this goes on chain: the ballot option is the plain string
 * "Name (Party)", and the page draws the symbol from the party name.
 */

const svg = (body: string, viewBox = '0 0 24 24') =>
  `<svg viewBox="${viewBox}" fill="none" stroke="currentColor" stroke-width="1.6" ` +
  `stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const ICONS = {
  lock: svg('<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.3"/>'),
  phoneLock: svg('<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/><rect x="9" y="10" width="6" height="4.5" rx="1"/><path d="M10.3 10V8.8a1.7 1.7 0 0 1 3.4 0V10"/>'),
  thumb: svg('<path d="M12 3.5c-3.6 0-6.5 2.9-6.5 6.5v3.5"/><path d="M18.5 13.5V10A6.5 6.5 0 0 0 9 4.3"/><path d="M8.5 20c-.6-1.5-.9-3.2-.9-5V10.5a4.4 4.4 0 0 1 8.8 0V14"/><path d="M12 10.5v4.5c0 2 .4 3.8 1.2 5.5"/><path d="M16.4 16.5c-.1 1.3-.3 2.5-.7 3.6"/>'),
  boxClock: svg('<path d="M3.5 11.5h17v9h-17z"/><path d="M8 11.5 9.5 8h5l1.5 3.5"/><path d="M10 6h4"/><circle cx="17.5" cy="5.5" r="3"/><path d="M17.5 4.2v1.3l.9.7"/>'),
  ballot: svg('<rect x="4" y="5" width="16" height="15" rx="1.5"/><path d="M4 9h16M8 13h5M8 16h3"/><path d="m14.5 14.5 1.5 1.5 3-3"/>', '0 0 24 24'),
  shield: svg('<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8 7.5 9.5 4.3-1.5 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>'),
};

/** A thumbprint mark, filled in ink, for the ballot box. */
export const THUMBPRINT =
  '<svg viewBox="0 0 40 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">' +
  '<path d="M20 4C11 4 5 11 5 20v8"/><path d="M35 28v-8C35 11 29 4 20 4"/>' +
  '<path d="M10 38c-1.5-3-2.2-6.5-2.2-10V20a12.2 12.2 0 0 1 24.4 0v6"/>' +
  '<path d="M13.5 42c-1.3-3.4-2-7-2-10.5V20a8.5 8.5 0 0 1 17 0v9c0 3.5-.5 7-1.5 10"/>' +
  '<path d="M17.5 44c-1.1-3.6-1.7-7.4-1.7-11.2V20a4.2 4.2 0 0 1 8.4 0v10.5c0 3.3-.3 6.6-1 9.5"/>' +
  '<path d="M20 20v12c0 4 .5 8 1.5 12"/></svg>';

const PARTY_SYMBOLS: Record<string, string> = {
  'Lantern Party': svg(
    '<path d="M9 5h6"/><path d="M12 2.5V5"/><path d="M8 7h8l1 2v8l-1 2H8l-1-2V9z"/><path d="M7 9h10M7 17h10"/><path d="M12 10.5c1.3 1.4 1.3 3.4 0 4.6-1.3-1.2-1.3-3.2 0-4.6z"/><path d="M9.5 21.5h5"/>',
  ),
  // Seen from the side: two drumheads in perspective, laced together with
  // tension cords, a waisted body, and the hooked stick it is played with.
  'Talking Drum Party': svg(
    '<ellipse cx="11" cy="5" rx="6" ry="1.9"/><path d="M5 19c0 1.05 2.7 1.9 6 1.9s6-.85 6-1.9"/>' +
      '<path d="M5 5c1.9 4 1.9 10 0 14M17 5c-1.9 4-1.9 10 0 14"/>' +
      '<path d="M6.4 6.6 9 18.6 11 6.9 13 18.6 15.6 6.6" stroke-width="1.1"/>' +
      '<path d="M7.6 12h6.8" stroke-width="2.2"/>' +
      '<path d="M18.5 9.5c1.6-1.2 2.4-3 2-5" /><circle cx="20.4" cy="4.2" r="0.9" fill="currentColor"/>',
  ),
  'Water Pot Party': svg(
    '<path d="M9 3.5h6"/><path d="M9.5 3.5c0 2-.5 3-1.8 4C5.4 9 4.5 11.4 4.5 14c0 4 3.4 6.5 7.5 6.5s7.5-2.5 7.5-6.5c0-2.6-.9-5-3.2-6.5-1.3-1-1.8-2-1.8-4"/><path d="M6.5 12h11"/><path d="M7.5 15.5c1.5.8 3 1 4.5 1s3-.2 4.5-1"/>',
  ),
  'Canoe Party': svg(
    '<path d="M2.5 13.5c3 3.3 6 4.5 9.5 4.5s6.5-1.2 9.5-4.5"/><path d="M2.5 13.5h19"/><path d="M15 3.5 9.5 16"/><path d="M8.5 18.5c-1 1.3-2 2-3.5 2"/><path d="M4 21h16" stroke-dasharray="2 2.5"/>',
  ),
};

export interface Candidate {
  /** The exact option string on chain. This is what gets sealed. */
  option: string;
  name: string;
  party: string;
  symbol: string;
}

/** "Ifeoma Nnadi (Lantern Party)" -> its parts and symbol. Any other string still renders. */
export function candidate(option: string): Candidate {
  const m = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(option);
  const name = m ? m[1]! : option;
  const party = m ? m[2]! : '';
  return { option, name, party, symbol: PARTY_SYMBOLS[party] ?? ICONS.ballot };
}

/** Build an element from trusted markup in this module (never from chain data). */
export function icon(markup: string, className = ''): HTMLElement {
  const span = document.createElement('span');
  if (className) span.className = className;
  span.innerHTML = markup;
  return span;
}
