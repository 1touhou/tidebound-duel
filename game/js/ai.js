// Mira, the Tidecaller: an opponent whose plan you can read. Her intent
// banner is computed from her real hand, and her plays are chosen by scoring
// simulated positions, so a counter-play (the beating suit, a Bulwark in the
// open lane, freezing her Swift creature) genuinely changes her arithmetic.
import { SUITS, cardById } from './cards.js';
import { canPlay, playCard, targetKind } from './engine.js';

function cloneState(state) {
  const side = (s) => ({
    ...s, hand: [...s.hand], deck: [...s.deck],
    lanes: s.lanes.map((c) => (c ? { ...c } : null)),
  });
  return {
    ...state, player: side(state.player), foe: side(state.foe),
    stats: { ...state.stats }, log: [...state.log],
  };
}

// How good the position is for Mira: life, board weight, open-lane pressure
// (a ready creature facing nothing is damage already promised), and cards.
export function scoreForFoe(state) {
  if (state.phase === 'over') return state.winner === 'foe' ? 10000 : -10000;
  let score = (state.player.maxLife - state.player.life) * 3.2
    - (state.foe.maxLife - state.foe.life) * 3.0;
  for (let lane = 0; lane < 3; lane++) {
    const mine = state.foe.lanes[lane];
    const theirs = state.player.lanes[lane];
    if (mine) {
      score += mine.power * 1.5 + mine.guard * 1.1;
      if (mine.ready && !mine.frozen && !theirs) score += mine.power * 1.6;
      if (mine.frozen) score -= 3;
      if (cardById(mine.cardId).ability === 'bulwark') score += 2.5;
    }
    if (theirs) {
      score -= theirs.power * 1.5 + theirs.guard * 1.1;
      if (theirs.ready && !theirs.frozen && !mine) score -= theirs.power * 1.6;
      if (theirs.frozen) score += 3;
      if (cardById(theirs.cardId).ability === 'bulwark') score -= 2.5;
    }
  }
  score += state.foe.hand.length * 0.7 - state.player.hand.length * 0.7;
  score += state.foe.energy * 0.15;
  return score;
}

function legalTargets(state, card) {
  const kind = targetKind(card);
  if (kind === 'lane') return [0, 1, 2].filter((l) => !state.foe.lanes[l]);
  if (kind === 'foe-creature') return [0, 1, 2].filter((l) => state.player.lanes[l]);
  if (kind === 'friend-creature') return [0, 1, 2].filter((l) => state.foe.lanes[l]);
  return [null];
}

// One decision: the best single play by simulation, or null to end the turn.
// Calm Mira sometimes takes a merely decent line; Tempest Mira also values
// holding a removal spell for a bigger target.
export function chooseAiPlay(state) {
  const base = scoreForFoe(state);
  const options = [];
  state.foe.hand.forEach((cardId, handIndex) => {
    const check = canPlay(state, 'foe', handIndex);
    if (!check.ok) return;
    for (const lane of legalTargets(state, check.card)) {
      const sim = cloneState(state);
      playCard(sim, 'foe', handIndex, lane);
      let value = scoreForFoe(sim) - base + check.card.cost * 0.35;
      // A creature that cannot strike yet is worth a little less now.
      if (check.card.kind === 'creature' && check.card.ability !== 'swift') value -= 0.4;
      // Holding Flare Lance for a worthier target, on the hardest setting.
      if (state.difficulty === 'tempest' && check.card.ability === 'bolt3'
        && lane !== null && state.player.lanes[lane].guard > 3) value -= 2;
      options.push({ handIndex, lane, cardId, value });
    }
  });
  if (!options.length) return null;
  options.sort((a, b) => b.value - a.value);
  if (options[0].value < 0.6) return null; // nothing worth spending on
  if (state.difficulty === 'calm' && state.rng() < 0.45 && options.length > 1) {
    return options[Math.floor(state.rng() * Math.min(3, options.length))];
  }
  return options[0];
}

// The readable tell: what Mira is gathering for next turn, from her hand.
export function aiIntent(state) {
  const nextEnergy = Math.min(7, state.foe.maxEnergy + (state.foe.turnsTaken > 0 ? 1 : 0));
  const hand = state.foe.hand.map(cardById).filter(Boolean);
  const removal = hand.find((c) => c.ability === 'bolt3' || c.ability === 'sweep2');
  const yourBest = Math.max(0, ...state.player.lanes.map((c) => (c ? c.power : 0)));
  if (removal && yourBest >= 4) {
    return { suit: removal.suit, text: `Mira is eyeing your strongest creature (${SUITS[removal.suit].name} removal in hand)` };
  }
  const affordable = hand.filter((c) => c.cost <= nextEnergy)
    .sort((a, b) => b.cost - a.cost);
  if (affordable.length) {
    const top = affordable[0];
    return {
      suit: top.suit,
      text: `Mira gathers ${SUITS[top.suit].name} — expect a ${top.cost}-energy ${top.kind} next turn. ${SUITS[Object.keys(SUITS).find((k) => SUITS[k].beats === top.suit)].name} answers it.`,
    };
  }
  return { suit: state.tide, text: 'Mira is short on energy. Press the open lanes.' };
}
