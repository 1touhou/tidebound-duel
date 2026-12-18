// Card pool for Tidebound Duel: four suits in a beating cycle, creatures that
// hold a lane, and spells that bend a single clash. Every name and creature
// here is original to this game.

// The cycle: Ember scorches Gale, Gale wears down Stone,
// Stone dams Tide, Tide quenches Ember.
export const SUITS = {
  ember: { id: 'ember', name: 'Ember', beats: 'gale', color: '#ff7a3c', deep: '#8f2f12', glyph: 'flame' },
  gale: { id: 'gale', name: 'Gale', beats: 'stone', color: '#ffd94d', deep: '#8a6d12', glyph: 'feather' },
  stone: { id: 'stone', name: 'Stone', beats: 'tide', color: '#b8c4a8', deep: '#47543c', glyph: 'hex' },
  tide: { id: 'tide', name: 'Tide', beats: 'ember', color: '#3fc7e8', deep: '#14506e', glyph: 'wave' },
};
export const SUIT_ORDER = ['ember', 'gale', 'stone', 'tide'];

// kind: 'creature' holds a lane with power/guard; 'spell' resolves at once.
// ability keys are resolved in engine.js: swift, bulwark, surge-draw,
// surge-energy, surge-heal, surge-bolt, thorns, venom, rally, mend, freeze.
export const CARD_POOL = [
  // --- Ember: fast, hot, fragile ---
  { id: 'cinder-crab', name: 'Cinder Crab', suit: 'ember', kind: 'creature', cost: 1, power: 2, guard: 1, art: 'crab', text: 'Swift. Strikes the turn it lands.', ability: 'swift' },
  { id: 'ashwing-gull', name: 'Ashwing Gull', suit: 'ember', kind: 'creature', cost: 2, power: 3, guard: 2, art: 'gull', text: 'Swift. A gull that nests in chimneys.', ability: 'swift' },
  { id: 'kiln-fox', name: 'Kiln Fox', suit: 'ember', kind: 'creature', cost: 3, power: 4, guard: 3, art: 'fox', text: 'Surge: deal 1 damage to the foe.', ability: 'surge-bolt' },
  { id: 'magma-turtle', name: 'Magma Turtle', suit: 'ember', kind: 'creature', cost: 5, power: 5, guard: 7, art: 'turtle', text: 'Thorns 2. Attackers take 2 back.', ability: 'thorns' },
  { id: 'flare-lance', name: 'Flare Lance', suit: 'ember', kind: 'spell', cost: 2, art: 'lance', text: 'Deal 3 damage to any creature.', ability: 'bolt3' },
  { id: 'wildfire-tide', name: 'Wildfire Tide', suit: 'ember', kind: 'spell', cost: 4, art: 'wavefire', text: 'Deal 2 damage to every foe creature.', ability: 'sweep2' },
  // --- Tide: draw, heal, slip away ---
  { id: 'foam-sprite', name: 'Foam Sprite', suit: 'tide', kind: 'creature', cost: 1, power: 1, guard: 2, art: 'sprite', text: 'Surge: draw a card.', ability: 'surge-draw' },
  { id: 'glass-eel', name: 'Glass Eel', suit: 'tide', kind: 'creature', cost: 2, power: 2, guard: 3, art: 'eel', text: 'Venom. Any damage it deals is fatal.', ability: 'venom' },
  { id: 'pearl-seal', name: 'Pearl Seal', suit: 'tide', kind: 'creature', cost: 3, power: 3, guard: 4, art: 'seal', text: 'Surge: restore 3 life.', ability: 'surge-heal' },
  { id: 'abyss-whale', name: 'Abyss Whale', suit: 'tide', kind: 'creature', cost: 6, power: 7, guard: 8, art: 'whale', text: 'Bulwark. The deep itself, surfacing.', ability: 'bulwark' },
  { id: 'undertow', name: 'Undertow', suit: 'tide', kind: 'spell', cost: 2, art: 'vortex', text: 'Freeze a foe creature: it skips its next attack.', ability: 'freeze' },
  { id: 'moonlit-surge', name: 'Moonlit Surge', suit: 'tide', kind: 'spell', cost: 3, art: 'moon', text: 'Draw 2 cards and gain 1 energy.', ability: 'surge-spell' },
  // --- Gale: cheap, chained, relentless ---
  { id: 'kite-moth', name: 'Kite Moth', suit: 'gale', kind: 'creature', cost: 1, power: 2, guard: 2, art: 'moth', text: 'Surge: gain 1 energy.', ability: 'surge-energy' },
  { id: 'storm-petrel', name: 'Storm Petrel', suit: 'gale', kind: 'creature', cost: 2, power: 3, guard: 2, art: 'petrel', text: 'Swift. It rides the squall in.', ability: 'swift' },
  { id: 'zephyr-stag', name: 'Zephyr Stag', suit: 'gale', kind: 'creature', cost: 4, power: 4, guard: 5, art: 'stag', text: 'Rally: your other creatures get +1 power.', ability: 'rally' },
  { id: 'cyclone-serpent', name: 'Cyclone Serpent', suit: 'gale', kind: 'creature', cost: 6, power: 8, guard: 6, art: 'serpent', text: 'Swift. The storm, given a spine.', ability: 'swift' },
  { id: 'gust-step', name: 'Gust Step', suit: 'gale', kind: 'spell', cost: 1, art: 'gust', text: 'Give a friendly creature +2/+2.', ability: 'buff22' },
  { id: 'second-wind', name: 'Second Wind', suit: 'gale', kind: 'spell', cost: 2, art: 'wind', text: 'Your creatures attack again at once.', ability: 'attack-again' },
  // --- Stone: walls that hit back ---
  { id: 'pebble-golem', name: 'Pebble Golem', suit: 'stone', kind: 'creature', cost: 1, power: 1, guard: 4, art: 'golem', text: 'Bulwark. Small, and immovable.', ability: 'bulwark' },
  { id: 'reef-rhino', name: 'Reef Rhino', suit: 'stone', kind: 'creature', cost: 3, power: 3, guard: 6, art: 'rhino', text: 'Thorns 2. Coral grows on its horn.', ability: 'thorns' },
  { id: 'basalt-bear', name: 'Basalt Bear', suit: 'stone', kind: 'creature', cost: 4, power: 5, guard: 6, art: 'bear', text: 'Bulwark. It sleeps through sieges.', ability: 'bulwark' },
  { id: 'mountain-heart', name: 'Mountain Heart', suit: 'stone', kind: 'creature', cost: 6, power: 6, guard: 10, art: 'mountain', text: 'Thorns 2. The island stands up.', ability: 'thorns' },
  { id: 'stone-skin', name: 'Stone Skin', suit: 'stone', kind: 'spell', cost: 2, art: 'shield', text: 'Give a friendly creature +0/+4 and mend it fully.', ability: 'stone-skin' },
  { id: 'quake-drum', name: 'Quake Drum', suit: 'stone', kind: 'spell', cost: 3, art: 'drum', text: 'Deal 2 damage to the foe and freeze their strongest creature.', ability: 'quake' },
];

const byId = new Map(CARD_POOL.map((c) => [c.id, c]));
export function cardById(id) { return byId.get(id); }

// Two copies of every card: a 48-card deck both duelists draw from separately.
export function buildDeck(rng) {
  const deck = [];
  for (const card of CARD_POOL) deck.push(card.id, card.id);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Suit advantage in a clash: +2 power against the suit you beat,
// -1 against the suit that beats you.
export function suitBonus(attackerSuit, defenderSuit) {
  if (SUITS[attackerSuit].beats === defenderSuit) return 2;
  if (SUITS[defenderSuit].beats === attackerSuit) return -1;
  return 0;
}

// The chain rule: playing suits in cycle order (Ember -> Gale -> Stone ->
// Tide -> Ember) refunds energy, so a hand can be sequenced, not just spent.
export function chainFollows(prevSuit, nextSuit) {
  if (!prevSuit) return false;
  const i = SUIT_ORDER.indexOf(prevSuit);
  return SUIT_ORDER[(i + 1) % SUIT_ORDER.length] === nextSuit;
}
