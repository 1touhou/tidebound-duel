// Tidebound Duel rules engine: pure state transitions, no DOM. Every action
// returns a list of events so the UI can animate and narrate what happened.
import { SUITS, SUIT_ORDER, buildDeck, cardById, chainFollows, suitBonus } from './cards.js';

export const LANES = ['Reef', 'Shoal', 'Deep'];
let uidCounter = 1;

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function makeSide(life, deck) {
  return {
    life, maxLife: life, energy: 0, maxEnergy: 3,
    hand: deck.splice(0, 5), deck, lanes: [null, null, null],
    turnsTaken: 0, fatigue: 0, redrawUsed: false,
  };
}

export function createGame({ difficulty = 'storm', seed = Date.now() } = {}) {
  const rng = makeRng(seed);
  const foeLife = difficulty === 'calm' ? 24 : difficulty === 'tempest' ? 32 : 28;
  const state = {
    difficulty, rng, round: 1, turn: 'player', phase: 'play', winner: null,
    tide: SUIT_ORDER[0], lastSuit: null, chain: 0,
    player: makeSide(26, buildDeck(rng)),
    foe: makeSide(foeLife, buildDeck(rng)),
    stats: { dealt: 0, taken: 0, played: 0, biggest: 0, chains: 0 },
    log: ['The tide is Ember. Resonance favours Ember cards.'],
  };
  if (difficulty === 'tempest') state.foe.maxEnergy = 4;
  beginTurn(state, 'player', []);
  return state;
}

export const other = (side) => (side === 'player' ? 'foe' : 'player');
export const tideForRound = (round) => SUIT_ORDER[(round - 1) % SUIT_ORDER.length];

function drawCards(state, side, count, events) {
  const s = state[side];
  for (let i = 0; i < count; i++) {
    if (s.deck.length === 0) {
      s.fatigue += 1;
      s.life -= s.fatigue;
      events.push({ type: 'fatigue', side, amount: s.fatigue });
    } else if (s.hand.length < 8) {
      s.hand.push(s.deck.pop());
      events.push({ type: 'draw', side });
    }
  }
}

export function beginTurn(state, side, events) {
  const s = state[side];
  state.turn = side;
  state.lastSuit = null;
  state.chain = 0;
  if (s.turnsTaken > 0) s.maxEnergy = Math.min(7, s.maxEnergy + 1);
  s.turnsTaken += 1;
  s.energy = s.maxEnergy;
  for (const c of s.lanes) if (c) { c.ready = true; c.justPlayed = false; }
  if (!(side === 'player' && s.turnsTaken === 1)) drawCards(state, side, 1, events);
  checkWin(state, events);
}

export function redrawHand(state, side) {
  const s = state[side];
  if (s.redrawUsed || s.turnsTaken > 1) return false;
  s.redrawUsed = true;
  s.deck.push(...s.hand);
  s.hand = [];
  const rng = state.rng;
  for (let i = s.deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [s.deck[i], s.deck[j]] = [s.deck[j], s.deck[i]];
  }
  s.hand = s.deck.splice(0, 5);
  return true;
}

// Which targets a card needs: 'lane' (empty friendly lane), 'foe-creature',
// 'friend-creature', or 'none' for spells that resolve immediately.
export function targetKind(card) {
  if (card.kind === 'creature') return 'lane';
  if (['bolt3', 'freeze'].includes(card.ability)) return 'foe-creature';
  if (['buff22', 'stone-skin'].includes(card.ability)) return 'friend-creature';
  return 'none';
}

export function canPlay(state, side, handIndex) {
  const s = state[side];
  const card = cardById(s.hand[handIndex]);
  if (!card || state.phase !== 'play' || state.turn !== side) return { ok: false, why: 'Not your turn.' };
  if (card.cost > s.energy) return { ok: false, why: `Needs ${card.cost} energy.` };
  const kind = targetKind(card);
  if (kind === 'lane' && s.lanes.every(Boolean)) return { ok: false, why: 'Every lane is held.' };
  if (kind === 'foe-creature' && state[other(side)].lanes.every((c) => !c)) return { ok: false, why: 'No foe creature to target.' };
  if (kind === 'friend-creature' && s.lanes.every((c) => !c)) return { ok: false, why: 'No friendly creature to target.' };
  return { ok: true, card, kind };
}

function summon(state, side, card, lane, events) {
  const resonant = card.suit === state.tide;
  const creature = {
    uid: uidCounter++, cardId: card.id, suit: card.suit, lane,
    power: card.power + (resonant ? 1 : 0),
    guard: card.guard + (resonant ? 1 : 0),
    maxGuard: card.guard + (resonant ? 1 : 0),
    ready: card.ability === 'swift', justPlayed: true, frozen: false,
  };
  state[side].lanes[lane] = creature;
  events.push({ type: 'summon', side, lane, cardId: card.id, resonant, uid: creature.uid });
  return creature;
}

function damageCreature(state, ownerSide, lane, amount, events, source) {
  const c = state[ownerSide].lanes[lane];
  if (!c || amount <= 0) return 0;
  c.guard -= amount;
  events.push({ type: 'creature-damage', side: ownerSide, lane, amount, source, uid: c.uid });
  if (c.guard <= 0) {
    state[ownerSide].lanes[lane] = null;
    events.push({ type: 'creature-down', side: ownerSide, lane, cardId: c.cardId, uid: c.uid });
    return amount + c.guard; // damage actually absorbed
  }
  return amount;
}

function damageLife(state, side, amount, events, source) {
  if (amount <= 0) return;
  state[side].life -= amount;
  if (side === 'foe') {
    state.stats.dealt += amount;
    state.stats.biggest = Math.max(state.stats.biggest, amount);
  } else state.stats.taken += amount;
  events.push({ type: 'life-damage', side, amount, source });
  checkWin(state, events);
}

function healLife(state, side, amount, events) {
  const s = state[side];
  const healed = Math.min(amount, s.maxLife - s.life);
  s.life += healed;
  if (healed > 0) events.push({ type: 'heal', side, amount: healed });
}

// Play hand[handIndex] for `side`. targetLane is a lane index for creatures
// and targeted spells. Returns events; throws nothing, checks via canPlay.
export function playCard(state, side, handIndex, targetLane = null) {
  const check = canPlay(state, side, handIndex);
  if (!check.ok) return [{ type: 'refused', why: check.why }];
  const { card, kind } = check;
  const s = state[side];
  const foeSide = other(side);
  const events = [];
  s.hand.splice(handIndex, 1);
  s.energy -= card.cost;
  if (side === 'player') state.stats.played += 1;
  events.push({ type: 'played', side, cardId: card.id, lane: targetLane });

  // Chain: suits in cycle order refund 1 energy.
  if (chainFollows(state.lastSuit, card.suit)) {
    s.energy += 1;
    state.chain += 1;
    if (side === 'player') state.stats.chains += 1;
    events.push({ type: 'chain', side, suit: card.suit, chain: state.chain });
  }
  state.lastSuit = card.suit;
  // Resonance: a spell matching the tide refunds 1 energy.
  if (card.kind === 'spell' && card.suit === state.tide) {
    s.energy += 1;
    events.push({ type: 'resonance', side, suit: card.suit });
  }

  if (card.kind === 'creature') {
    const creature = summon(state, side, card, targetLane, events);
    if (card.ability === 'surge-draw') drawCards(state, side, 1, events);
    if (card.ability === 'surge-energy') { s.energy += 1; events.push({ type: 'energy', side, amount: 1 }); }
    if (card.ability === 'surge-heal') healLife(state, side, 3, events);
    if (card.ability === 'surge-bolt') damageLife(state, foeSide, 1, events, card.id);
    if (card.ability === 'rally') {
      for (const c of s.lanes) if (c && c !== creature) { c.power += 1; events.push({ type: 'buff', side, lane: c.lane, power: 1, guard: 0 }); }
    }
    return events;
  }

  switch (card.ability) {
    case 'bolt3': damageCreature(state, foeSide, targetLane, 3, events, card.id); break;
    case 'sweep2':
      state[foeSide].lanes.forEach((c, lane) => { if (c) damageCreature(state, foeSide, lane, 2, events, card.id); });
      break;
    case 'freeze': {
      const c = state[foeSide].lanes[targetLane];
      if (c) { c.frozen = true; events.push({ type: 'frozen', side: foeSide, lane: targetLane, uid: c.uid }); }
      break;
    }
    case 'surge-spell':
      drawCards(state, side, 2, events);
      s.energy += 1;
      events.push({ type: 'energy', side, amount: 1 });
      break;
    case 'buff22': {
      const c = s.lanes[targetLane];
      if (c) { c.power += 2; c.guard += 2; c.maxGuard += 2; events.push({ type: 'buff', side, lane: targetLane, power: 2, guard: 2 }); }
      break;
    }
    case 'stone-skin': {
      const c = s.lanes[targetLane];
      if (c) { c.maxGuard += 4; c.guard = c.maxGuard; events.push({ type: 'buff', side, lane: targetLane, power: 0, guard: 4 }); }
      break;
    }
    case 'attack-again': events.push(...resolveAttacks(state, side)); break;
    case 'quake': {
      damageLife(state, foeSide, 2, events, card.id);
      const lanes = state[foeSide].lanes;
      let best = -1;
      lanes.forEach((c, lane) => { if (c && (best < 0 || c.power > lanes[best].power)) best = lane; });
      if (best >= 0) { lanes[best].frozen = true; events.push({ type: 'frozen', side: foeSide, lane: best, uid: lanes[best].uid }); }
      break;
    }
    default: break;
  }
  checkWin(state, events);
  return events;
}

// End-of-turn combat: each ready creature strikes down its lane. A Bulwark
// creature intercepts blows that would otherwise reach its keeper's life.
// Excess damage tramples through to life.
export function resolveAttacks(state, side) {
  const events = [];
  const foeSide = other(side);
  for (let lane = 0; lane < 3; lane++) {
    if (state.phase !== 'play') break;
    const attacker = state[side].lanes[lane];
    if (!attacker || !attacker.ready) continue;
    if (attacker.frozen) {
      attacker.frozen = false;
      events.push({ type: 'thaw', side, lane, uid: attacker.uid });
      continue;
    }
    const card = cardById(attacker.cardId);
    let targetLane = lane;
    let defender = state[foeSide].lanes[lane];
    let redirected = false;
    if (!defender) {
      const bulwarkLane = state[foeSide].lanes.findIndex(
        (c) => c && cardById(c.cardId).ability === 'bulwark');
      if (bulwarkLane >= 0) {
        targetLane = bulwarkLane;
        defender = state[foeSide].lanes[bulwarkLane];
        redirected = true;
      }
    }
    if (defender) {
      const bonus = suitBonus(attacker.suit, defender.suit);
      const damage = Math.max(1, attacker.power + bonus);
      events.push({ type: 'attack', side, lane, targetLane, damage, bonus, redirected, uid: attacker.uid, targetUid: defender.uid });
      const absorbed = damageCreature(state, foeSide, targetLane, damage, events, attacker.cardId);
      if (card.ability === 'venom' && state[foeSide].lanes[targetLane]) {
        damageCreature(state, foeSide, targetLane, 99, events, 'venom');
      }
      const trample = damage - absorbed;
      if (trample > 0 && !state[foeSide].lanes[targetLane]) {
        damageLife(state, foeSide, trample, events, attacker.cardId);
      }
      const defCard = cardById(defender.cardId);
      if (defCard.ability === 'thorns' && state[side].lanes[lane]) {
        damageCreature(state, side, lane, 2, events, 'thorns');
      }
    } else {
      events.push({ type: 'attack', side, lane, targetLane: lane, damage: attacker.power, bonus: 0, redirected: false, uid: attacker.uid, targetUid: null });
      damageLife(state, foeSide, attacker.power, events, attacker.cardId);
    }
  }
  return events;
}

export function endTurn(state, side) {
  const events = resolveAttacks(state, side);
  if (state.phase !== 'play') return events;
  if (side === 'foe') {
    state.round += 1;
    state.tide = tideForRound(state.round);
    events.push({ type: 'tide', suit: state.tide, round: state.round });
    state.log.push(`Round ${state.round}: the tide turns to ${SUITS[state.tide].name}.`);
  }
  beginTurn(state, other(side), events);
  return events;
}

export function checkWin(state, events = []) {
  if (state.phase !== 'play') return false;
  if (state.foe.life <= 0 || state.player.life <= 0) {
    state.phase = 'over';
    state.winner = state.foe.life <= 0 && state.player.life > 0 ? 'player'
      : state.player.life <= 0 && state.foe.life > 0 ? 'foe'
      : state.player.life >= state.foe.life ? 'player' : 'foe';
    events.push({ type: 'game-over', winner: state.winner });
    return true;
  }
  return false;
}

export function describeEvent(state, e) {
  const name = (id) => cardById(id)?.name ?? id;
  switch (e.type) {
    case 'played': return `${e.side === 'player' ? 'You play' : 'Mira plays'} ${name(e.cardId)}.`;
    case 'chain': return `Chain! ${SUITS[e.suit].name} follows the cycle: +1 energy.`;
    case 'resonance': return `Resonance: ${SUITS[e.suit].name} spell refunds 1 energy.`;
    case 'summon': return e.resonant ? `${name(e.cardId)} resonates with the tide: +1/+1.` : null;
    case 'attack': return e.targetUid
      ? `Lane ${LANES[e.lane]} strikes for ${e.damage}${e.bonus > 0 ? ' (suit advantage +2)' : e.bonus < 0 ? ' (suit disadvantage)' : ''}${e.redirected ? ', intercepted by a Bulwark' : ''}.`
      : `${LANES[e.lane]} lane hits home for ${e.damage}.`;
    case 'creature-down': return `${name(e.cardId)} goes under.`;
    case 'life-damage': return e.side === 'foe' ? `Mira takes ${e.amount}.` : `You take ${e.amount}.`;
    case 'heal': return `${e.side === 'player' ? 'You restore' : 'Mira restores'} ${e.amount} life.`;
    case 'frozen': return 'A creature is frozen solid.';
    case 'thaw': return 'A frozen creature thaws, having missed its strike.';
    case 'tide': return `Round ${e.round}: the tide turns to ${SUITS[e.suit].name}.`;
    default: return null;
  }
}
