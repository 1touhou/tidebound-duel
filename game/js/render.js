// Rendering: turns engine state into the table — hands, lanes, life, energy,
// the rotating tide, Mira's intent, and the battle log.
import { SUITS, cardById } from './cards.js';
import { LANES } from './engine.js';
import { artSVG, portraitSVG, suitGlyph } from './art.js';

const ABILITY_LABEL = {
  swift: 'SWIFT', bulwark: 'BULWARK', thorns: 'THORNS 2', venom: 'VENOM',
  'surge-draw': 'SURGE', 'surge-energy': 'SURGE', 'surge-heal': 'SURGE',
  'surge-bolt': 'SURGE', rally: 'RALLY',
};

export function handCardHTML(card, { index, playable, selected, resonant, chainNext }) {
  const suit = SUITS[card.suit];
  const stats = card.kind === 'creature'
    ? `<span class="stat power" title="Power">${card.power + (resonant ? 1 : 0)}</span>
       <span class="stat guard" title="Guard">${card.guard + (resonant ? 1 : 0)}</span>`
    : '<span class="spell-tag">SPELL</span>';
  return `<button class="card suit-${card.suit} ${playable ? 'playable' : 'unplayable'} ${selected ? 'selected' : ''}"
      data-hand-index="${index}" style="--suit:${suit.color};--suit-deep:${suit.deep}"
      aria-label="${card.name}, cost ${card.cost}, ${suit.name} ${card.kind}">
    <span class="card-top">
      <span class="cost" title="Energy cost">${card.cost}</span>
      <span class="card-name">${card.name}</span>
      ${suitGlyph(card.suit, 18)}
    </span>
    ${artSVG(card)}
    <span class="card-suit">${suitGlyph(card.suit, 13)} ${suit.name} ${card.kind}${resonant ? (card.kind === 'creature' ? ' · RESONANT +1/+1' : ' · RESONANT +1⚡') : ''}${chainNext ? ' · CHAIN +1⚡' : ''}</span>
    <span class="card-text">${card.text}</span>
    <span class="card-bottom">${stats}<span class="key-hint">${index + 1}</span></span>
  </button>`;
}

export function cardBackHTML(count) {
  let backs = '';
  for (let i = 0; i < count; i++) {
    backs += `<span class="card-back" style="--i:${i}"><span class="back-wave"></span></span>`;
  }
  return `<div class="foe-hand" aria-label="Mira holds ${count} cards">${backs}
    <span class="hand-count">${count} in hand</span></div>`;
}

export function creatureHTML(creature, { side, targetable, lane }) {
  if (!creature) {
    return `<div class="lane-slot empty ${targetable ? 'targetable' : ''}" data-lane="${lane}" data-side="${side}">
      <span class="lane-name">${LANES[lane]}</span>
      <span class="lane-hint">${targetable ? 'Play here' : 'open water'}</span></div>`;
  }
  const card = cardById(creature.cardId);
  const suit = SUITS[creature.suit];
  const hurt = creature.guard < creature.maxGuard;
  const label = ABILITY_LABEL[card.ability];
  return `<div class="creature suit-${creature.suit} ${creature.ready && !creature.frozen ? 'ready' : 'resting'}
      ${creature.frozen ? 'frozen' : ''} ${targetable ? 'targetable' : ''}"
      data-lane="${lane}" data-side="${side}" data-uid="${creature.uid}"
      style="--suit:${suit.color};--suit-deep:${suit.deep}">
    <span class="creature-art">${artSVG(card)}</span>
    <span class="creature-main">
      <span class="creature-name">${suitGlyph(creature.suit, 15)} ${card.name}</span>
      <span class="creature-tags">${label ? `<em>${label}</em>` : ''}${creature.frozen ? '<em class="ice">FROZEN</em>' : ''}${creature.justPlayed && card.ability !== 'swift' ? '<em>SUMMONED</em>' : ''}</span>
      <span class="creature-stats">
        <span class="stat power" title="Power">${creature.power}</span>
        <span class="stat guard ${hurt ? 'hurt' : ''}" title="Guard">${creature.guard}</span>
      </span>
    </span>
  </div>`;
}

export function keeperHTML(side, state) {
  const s = state[side];
  const foe = side === 'foe';
  const pips = Array.from({ length: Math.max(s.maxEnergy, s.energy) }, (_, i) =>
    `<span class="pip ${i < s.energy ? 'full' : ''}"></span>`).join('');
  return `<div class="keeper ${foe ? 'foe' : 'you'} ${state.turn === side && state.phase === 'play' ? 'active' : ''}" data-keeper="${side}">
    ${portraitSVG(side)}
    <div class="keeper-info">
      <div class="keeper-name">${foe ? 'Mira, the Tidecaller' : 'You · Reef Keeper'}</div>
      <div class="life-row"><span class="heart">♥</span><span class="life">${s.life}</span>
        <span class="life-bar"><span style="width:${Math.max(0, (s.life / s.maxLife) * 100)}%"></span></span>
        <span class="deck-count">deck ${s.deck.length}</span></div>
      <div class="energy-row" title="Energy">${pips}<span class="energy-num">${s.energy}/${s.maxEnergy} ⚡</span></div>
    </div>
  </div>`;
}

export function tideHTML(state) {
  const suit = SUITS[state.tide];
  const cycle = ['ember', 'gale', 'stone', 'tide'].map((id) =>
    `<span class="cycle-step ${id === state.tide ? 'now' : ''}" title="${SUITS[id].name} beats ${SUITS[SUITS[id].beats].name}">${suitGlyph(id, 15)}</span>`)
    .join('<span class="cycle-arrow">›</span>');
  return `<div class="tide-banner" style="--suit:${suit.color}">
    <span class="tide-label">ROUND ${state.round} · THE TIDE IS</span>
    <strong>${suitGlyph(state.tide, 20)} ${suit.name.toUpperCase()}</strong>
    <span class="tide-note">${suit.name} cards resonate · ${suit.name} beats ${SUITS[suit.beats].name}</span>
    <span class="cycle">${cycle}</span>
  </div>`;
}

export function logHTML(lines) {
  return lines.slice(-3).map((line, i, arr) =>
    `<div class="log-line ${i === arr.length - 1 ? 'latest' : ''}">${line}</div>`).join('');
}
