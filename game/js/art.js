// Original card art: hand-drawn SVG silhouettes over a suit-coloured sea.
// No image files — every creature is a few paths, tinted by its suit.
import { SUITS } from './cards.js';

const SILHOUETTES = {
  crab: '<ellipse cx="50" cy="46" rx="22" ry="13"/><circle cx="24" cy="30" r="10"/><circle cx="76" cy="30" r="10"/><path d="M32 54 L16 64 M38 58 L28 68 M68 54 L84 64 M62 58 L72 68" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="43" cy="40" r="3" fill="#fff"/><circle cx="57" cy="40" r="3" fill="#fff"/>',
  gull: '<path d="M50 44 Q30 18 8 24 Q28 34 34 46 Q18 44 10 52 Q34 56 50 52 Q66 56 90 52 Q82 44 66 46 Q72 34 92 24 Q70 18 50 44Z"/><circle cx="50" cy="40" r="6"/><path d="M56 40 L68 43 L56 46Z" fill="#ffb03a"/>',
  fox: '<path d="M28 20 L40 34 Q50 28 60 34 L72 20 L70 44 Q66 62 50 66 Q34 62 30 44Z"/><circle cx="42" cy="44" r="3" fill="#fff"/><circle cx="58" cy="44" r="3" fill="#fff"/><path d="M46 56 Q50 60 54 56 L50 62Z" fill="#fff"/>',
  turtle: '<path d="M18 52 Q22 28 50 26 Q78 28 82 52 Q50 62 18 52Z"/><path d="M34 34 Q50 28 66 34 M30 46 Q50 40 70 46" stroke="#ffffff55" stroke-width="3" fill="none"/><circle cx="86" cy="46" r="7"/><path d="M26 56 L16 64 M74 56 L84 64" stroke-width="6" fill="none" stroke-linecap="round"/>',
  lance: '<path d="M50 6 L58 34 L52 34 L56 66 L50 60 L44 66 L48 34 L42 34Z"/><circle cx="50" cy="42" r="6" fill="#fff3"/>',
  wavefire: '<path d="M8 58 Q24 30 40 44 Q34 24 52 12 Q50 30 64 36 Q76 22 92 34 Q80 44 84 58 Q50 68 8 58Z"/>',
  sprite: '<circle cx="50" cy="30" r="13"/><path d="M38 42 Q50 70 62 42 Q56 52 50 46 Q44 52 38 42Z"/><circle cx="45" cy="29" r="2.6" fill="#fff"/><circle cx="55" cy="29" r="2.6" fill="#fff"/><path d="M36 34 Q20 26 14 36 Q26 42 37 40 M64 34 Q80 26 86 36 Q74 42 63 40Z"/>',
  eel: '<path d="M10 50 Q30 22 50 40 Q70 58 90 30 L94 22 Q96 44 76 56 Q54 70 34 54 Q20 62 10 50Z"/><circle cx="84" cy="34" r="3" fill="#fff"/>',
  seal: '<path d="M16 56 Q24 34 52 32 Q80 34 86 50 L94 58 L80 60 Q60 68 34 64 Q18 62 16 56Z"/><circle cx="76" cy="42" r="3" fill="#fff"/><path d="M38 58 L28 68 M62 60 L58 70" stroke-width="6" fill="none" stroke-linecap="round"/>',
  whale: '<path d="M8 44 Q30 22 62 26 Q84 30 88 44 L96 34 L94 54 Q70 66 40 62 Q14 58 8 44Z"/><circle cx="76" cy="42" r="3" fill="#fff"/><path d="M30 58 Q50 64 74 56" stroke="#ffffff66" stroke-width="3" fill="none"/>',
  vortex: '<path d="M50 66 Q30 50 34 34 Q38 18 56 18 Q72 18 74 32 Q76 44 64 46 Q54 48 52 40" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M20 66 Q50 74 82 66" stroke-width="5" fill="none" stroke-linecap="round"/>',
  moon: '<path d="M64 10 Q38 22 38 42 Q38 62 64 70 Q44 72 30 58 Q16 42 28 24 Q42 8 64 10Z"/><circle cx="74" cy="24" r="4"/><circle cx="84" cy="42" r="3"/><circle cx="70" cy="56" r="2.6"/>',
  moth: '<ellipse cx="50" cy="42" rx="7" ry="18"/><path d="M44 32 Q16 10 12 30 Q10 48 42 46 M56 32 Q84 10 88 30 Q90 48 58 46 M44 50 Q24 52 24 64 Q36 66 45 56 M56 50 Q76 52 76 64 Q64 66 55 56Z"/><path d="M46 26 Q38 12 30 10 M54 26 Q62 12 70 10" stroke-width="3" fill="none" stroke-linecap="round"/>',
  petrel: '<path d="M50 40 Q26 14 6 20 Q26 32 34 42 Q20 42 12 50 Q34 52 50 50 Q66 52 88 50 Q80 42 66 42 Q74 32 94 20 Q74 14 50 40Z"/><circle cx="50" cy="38" r="5"/><path d="M42 52 L38 64 M58 52 L62 64" stroke-width="4" fill="none" stroke-linecap="round"/>',
  stag: '<path d="M38 62 Q36 40 50 36 Q64 40 62 62 L56 62 Q56 48 50 46 Q44 48 44 62Z"/><path d="M42 38 Q30 24 22 26 M34 30 Q28 18 20 16 M58 38 Q70 24 78 26 M66 30 Q72 18 80 16" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="46" cy="42" r="2.4" fill="#fff"/><circle cx="54" cy="42" r="2.4" fill="#fff"/>',
  serpent: '<path d="M18 62 Q14 38 38 34 Q62 30 60 48 Q58 62 74 58 Q88 54 84 36 L92 24 Q98 48 82 64 Q62 76 46 62 Q30 50 34 66Z"/><circle cx="86" cy="34" r="3" fill="#fff"/>',
  gust: '<path d="M12 30 Q52 18 74 30 Q86 38 76 48 Q66 56 58 46 M8 48 Q44 40 66 48 M14 62 Q40 56 58 60" stroke-width="7" fill="none" stroke-linecap="round"/>',
  wind: '<path d="M10 26 Q56 14 80 28 Q92 36 80 46 Q70 54 62 44 M8 46 Q48 36 72 46 M16 64 Q44 58 64 62" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M84 14 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3Z"/>',
  golem: '<rect x="34" y="22" width="32" height="34" rx="8"/><rect x="18" y="34" width="14" height="26" rx="6"/><rect x="68" y="34" width="14" height="26" rx="6"/><circle cx="43" cy="38" r="3.4" fill="#ffe9a8"/><circle cx="57" cy="38" r="3.4" fill="#ffe9a8"/><path d="M40 58 L38 70 M60 58 L62 70" stroke-width="8" fill="none" stroke-linecap="round"/>',
  rhino: '<path d="M14 54 Q18 34 44 30 L70 28 Q86 30 88 44 L84 58 Q50 66 22 60Z"/><path d="M80 30 Q88 14 96 12 Q92 28 86 34Z"/><circle cx="74" cy="40" r="3" fill="#fff"/><path d="M28 60 L26 70 M66 60 L68 70" stroke-width="7" fill="none" stroke-linecap="round"/>',
  bear: '<ellipse cx="50" cy="48" rx="26" ry="20"/><circle cx="50" cy="28" r="15"/><circle cx="37" cy="17" r="7"/><circle cx="63" cy="17" r="7"/><ellipse cx="50" cy="34" rx="7" ry="5" fill="#ffffff88"/><circle cx="44" cy="26" r="2.6" fill="#fff"/><circle cx="56" cy="26" r="2.6" fill="#fff"/>',
  mountain: '<path d="M6 66 L36 24 L48 40 L62 16 L94 66Z"/><path d="M56 26 L62 16 L69 27 L63 31 L58 27Z" fill="#fff"/><circle cx="50" cy="52" r="7" fill="#ffd94d"/>',
  shield: '<path d="M50 8 L78 18 V40 Q78 60 50 72 Q22 60 22 40 V18Z"/><path d="M50 16 L70 23 V40 Q70 54 50 63 Q30 54 30 40 V23Z" fill="#ffffff33"/>',
  drum: '<ellipse cx="50" cy="24" rx="30" ry="10"/><path d="M20 24 V52 Q20 62 50 62 Q80 62 80 52 V24 Q50 34 20 24Z"/><path d="M28 14 L44 22 M72 10 L58 20" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="26" cy="12" r="5"/><circle cx="74" cy="8" r="5"/>',
};

// Suit glyphs: flame, feather, hexagon, wave — told apart by shape, not text.
export function suitGlyph(suitId, size = 16) {
  const suit = SUITS[suitId];
  const paths = {
    flame: '<path d="M12 2 Q16 8 18 12 Q19 18 15 21 Q12 23 9 21 Q5 18 6 12 Q7 8 10 5 Q10 9 12 10 Q11 6 12 2Z"/>',
    feather: '<path d="M19 3 Q8 5 5 15 Q4 20 6 21 Q7 15 12 10 Q7 16 6 21 Q16 21 19 12 Q21 7 19 3Z"/>',
    hex: '<path d="M12 2 L21 7 V17 L12 22 L3 17 V7Z"/>',
    wave: '<path d="M2 15 Q7 8 12 14 Q17 20 22 13 L22 19 Q17 25 12 19 Q7 14 2 20Z"/><path d="M4 10 Q8 4 13 8 Q17 11 20 7 L20 11 Q16 15 12 11 Q8 8 4 12Z"/>',
  };
  return `<svg class="glyph" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${suit.color}" aria-hidden="true">${paths[suit.glyph]}</svg>`;
}

// A card's art panel: gradient sea, a low sun, waves, and the silhouette.
export function artSVG(card) {
  const suit = SUITS[card.suit];
  const uid = `${card.id}-${Math.random().toString(36).slice(2, 7)}`;
  return `<svg class="card-art" viewBox="0 14 100 56" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="g${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${suit.color}"/><stop offset="1" stop-color="${suit.deep}"/>
    </linearGradient></defs>
    <rect width="100" height="76" fill="url(#g${uid})"/>
    <circle cx="78" cy="16" r="9" fill="#ffffff55"/>
    <path d="M0 62 Q16 54 32 62 Q48 70 64 62 Q80 54 100 62 V76 H0Z" fill="#00000030"/>
    <path d="M0 68 Q20 61 40 68 Q60 75 80 68 Q92 64 100 68 V76 H0Z" fill="#00000040"/>
    <g fill="#14202bd9" stroke="#14202bd9">${SILHOUETTES[card.art] ?? SILHOUETTES.sprite}</g>
  </svg>`;
}

// Mira's portrait and the player's, drawn as simple tidecaller busts.
export function portraitSVG(who) {
  const foe = who === 'foe';
  const skin = foe ? '#c98a5e' : '#e8b48a';
  const hair = foe ? '#173f52' : '#5a3a22';
  const robe = foe ? '#14506e' : '#7a2e1d';
  const accent = foe ? '#3fc7e8' : '#ff7a3c';
  return `<svg class="portrait" viewBox="0 0 80 80" aria-hidden="true">
    <circle cx="40" cy="40" r="38" fill="${robe}"/>
    <path d="M8 80 Q14 58 40 56 Q66 58 72 80Z" fill="${robe}"/>
    <path d="M30 58 L40 72 L50 58 L44 56 L40 62 L36 56Z" fill="${accent}"/>
    <circle cx="40" cy="36" r="17" fill="${skin}"/>
    <path d="M23 36 Q22 16 40 15 Q58 16 57 36 Q56 24 46 22 Q34 20 27 27 Q24 31 23 36Z" fill="${hair}"/>
    ${foe ? '<path d="M24 30 Q20 52 27 62 L33 58 Q28 44 29 32Z M56 30 Q60 52 53 62 L47 58 Q52 44 51 32Z" fill="' + hair + '"/>' : ''}
    <circle cx="34" cy="37" r="2.2" fill="#1c1410"/><circle cx="46" cy="37" r="2.2" fill="#1c1410"/>
    <path d="M35 46 Q40 49 45 46" stroke="#1c1410" stroke-width="2" fill="none" stroke-linecap="round"/>
    <circle cx="40" cy="12" r="4" fill="${accent}"/>
  </svg>`;
}
