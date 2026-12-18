// Tidebound Duel front door: screens, input (mouse and keyboard), turn flow
// against Mira, combat animation, floating numbers, and the sea behind it all.
import { SUITS, cardById, chainFollows } from './cards.js';
import {
  canPlay, createGame, describeEvent, endTurn, playCard, redrawHand, targetKind,
} from './engine.js';
import { aiIntent, chooseAiPlay } from './ai.js';
import { cardBackHTML, creatureHTML, handCardHTML, keeperHTML, logHTML, tideHTML } from './render.js';
import {
  isMuted, setMuted, soundChain, soundDeal, soundDown, soundFreeze, soundHeal,
  soundHit, soundLose, soundPlay, soundRefused, soundWin,
} from './audio.js';

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let state = null;
let difficulty = 'storm';
let selected = null;
let busy = false;
let logLines = [];

function pushLog(events) {
  for (const e of events) {
    const line = describeEvent(state, e);
    if (line) logLines.push(line);
  }
  logLines = logLines.slice(-30);
}

function targetableLanes() {
  if (selected === null || !state || state.turn !== 'player' || busy) return { side: null, lanes: [] };
  const card = cardById(state.player.hand[selected]);
  if (!card) return { side: null, lanes: [] };
  const kind = targetKind(card);
  if (kind === 'lane') return { side: 'player', lanes: [0, 1, 2].filter((l) => !state.player.lanes[l]) };
  if (kind === 'foe-creature') return { side: 'foe', lanes: [0, 1, 2].filter((l) => state.foe.lanes[l]) };
  if (kind === 'friend-creature') return { side: 'player', lanes: [0, 1, 2].filter((l) => state.player.lanes[l]) };
  return { side: null, lanes: [] };
}

function promptText() {
  if (!state) return '';
  if (state.phase === 'over') return state.winner === 'player' ? 'The reef is yours.' : 'Mira holds the tide.';
  if (busy) return state.turn === 'foe' ? 'Mira is playing…' : 'The clash resolves…';
  if (selected !== null) {
    const card = cardById(state.player.hand[selected]);
    if (card) {
      const kind = targetKind(card);
      if (kind === 'lane') return `Choose a lane for ${card.name} (Q / W / E).`;
      if (kind === 'foe-creature') return `Choose a foe creature for ${card.name}.`;
      if (kind === 'friend-creature') return `Choose your creature for ${card.name}.`;
      return `Click ${card.name} again to cast it.`;
    }
  }
  const playable = state.player.hand.some((_, i) => canPlay(state, 'player', i).ok);
  if (!playable) return 'Nothing playable — End Turn and let your creatures strike.';
  if (state.lastSuit) {
    const next = SUITS[Object.keys(SUITS).find((k) => chainFollows(state.lastSuit, k))];
    return `Chain window: a ${next.name} card next refunds 1 energy.`;
  }
  return 'Choose a card, then a lane. End Turn to strike.';
}

function render({ deal = false } = {}) {
  if (!state) return;
  $('tide-slot').innerHTML = tideHTML(state);
  $('foe-keeper').innerHTML = keeperHTML('foe', state);
  $('player-keeper').innerHTML = keeperHTML('player', state);
  $('foe-hand-slot').innerHTML = cardBackHTML(state.foe.hand.length);
  $('intent').textContent = state.phase === 'play' ? aiIntent(state).text : 'The duel is decided.';
  const targets = targetableLanes();
  $('foe-lanes').innerHTML = state.foe.lanes.map((c, lane) =>
    creatureHTML(c, { side: 'foe', lane, targetable: targets.side === 'foe' && targets.lanes.includes(lane) })).join('');
  $('player-lanes').innerHTML = state.player.lanes.map((c, lane) =>
    creatureHTML(c, { side: 'player', lane, targetable: targets.side === 'player' && targets.lanes.includes(lane) })).join('');
  $('hand').innerHTML = state.player.hand.map((id, index) => {
    const card = cardById(id);
    return handCardHTML(card, {
      index,
      playable: !busy && canPlay(state, 'player', index).ok,
      selected: selected === index,
      resonant: card.suit === state.tide,
      chainNext: chainFollows(state.lastSuit, card.suit),
    });
  }).join('');
  if (deal) {
    document.querySelectorAll('#hand .card').forEach((el, i) => {
      el.classList.add('dealing');
      el.style.animationDelay = `${i * 90}ms`;
    });
    soundDeal();
  }
  $('prompt').textContent = promptText();
  $('btn-end').disabled = busy || state.phase !== 'play' || state.turn !== 'player';
  const redrawBtn = $('btn-redraw');
  redrawBtn.disabled = busy || state.player.redrawUsed || state.player.turnsTaken > 1 || state.phase !== 'play';
  redrawBtn.textContent = state.player.redrawUsed ? 'Hand redrawn' : 'Redraw hand (once)';
  $('log').innerHTML = logHTML(logLines);
  bindBoardClicks();
}

function centreOf(el) {
  const table = $('table').getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return { x: r.left - table.left + r.width / 2, y: r.top - table.top + r.height / 2 };
}

function floater(text, el, cls = '') {
  if (!el) return;
  const { x, y } = centreOf(el);
  const div = document.createElement('div');
  div.className = `floater ${cls}`;
  div.textContent = text;
  div.style.left = `${x}px`;
  div.style.top = `${y}px`;
  $('floaters').appendChild(div);
  setTimeout(() => div.remove(), 1250);
}

function laneElement(side, lane) {
  return document.querySelector(`#${side}-lanes [data-lane="${lane}"]`);
}
function keeperElement(side) {
  return document.querySelector(`[data-keeper="${side}"]`);
}

// Cosmetic pass over engine events: lunges, shakes, numbers, sounds, banners.
async function playFx(events, { attacksOnly = false } = {}) {
  for (const e of events) {
    if (e.type === 'attack') {
      const attacker = laneElement(e.side, e.lane);
      if (attacker?.classList.contains('creature')) {
        attacker.classList.add(e.side === 'player' ? 'lunging-up' : 'lunging-down');
        setTimeout(() => attacker.classList.remove('lunging-up', 'lunging-down'), 420);
      }
      soundHit(e.damage >= 6);
      await sleep(430);
    } else if (attacksOnly) {
      continue;
    } else if (e.type === 'summon') {
      const el = laneElement(e.side, e.lane);
      el?.classList.add('summoning');
      if (e.resonant) floater('RESONANT +1/+1', el, 'info');
    } else if (e.type === 'creature-damage') {
      const el = laneElement(e.side, e.lane);
      el?.classList.add('shaking');
      floater(`−${e.amount}`, el);
    } else if (e.type === 'creature-down') {
      soundDown();
      floater('DOWN!', laneElement(e.side, e.lane), 'info');
    } else if (e.type === 'life-damage') {
      const el = keeperElement(e.side);
      el?.classList.add('shaking');
      setTimeout(() => el?.classList.remove('shaking'), 550);
      floater(`−${e.amount} ♥`, el);
    } else if (e.type === 'heal') {
      soundHeal();
      floater(`+${e.amount} ♥`, keeperElement(e.side), 'good');
    } else if (e.type === 'frozen') {
      soundFreeze();
      floater('FROZEN', laneElement(e.side, e.lane), 'info');
    } else if (e.type === 'chain') {
      soundChain(e.chain);
      const banner = document.createElement('div');
      banner.id = 'chain-banner';
      banner.textContent = `⛓ CHAIN ×${e.chain}  +1 ⚡`;
      $('table').appendChild(banner);
      setTimeout(() => banner.remove(), 1250);
    } else if (e.type === 'buff') {
      floater(`+${e.power}/+${e.guard}`, laneElement(e.side, e.lane), 'good');
    }
  }
}

function showEnd() {
  const won = state.winner === 'player';
  $('end-title').textContent = won ? 'VICTORY' : 'DEFEAT';
  $('end-title').className = won ? 'win' : 'lose';
  $('end-flavour').textContent = won
    ? `Mira bows as the tide goes out. “The reef remembers a keeper like you.” You held all three lanes of the shore.`
    : `The water closes over the reef. Mira gathers her cards: “Come back when the tide turns — it always does.”`;
  const s = state.stats;
  const boxes = [
    [state.round, 'Rounds'], [s.dealt, 'Damage dealt'], [s.taken, 'Damage taken'],
    [s.played, 'Cards played'], [s.biggest, 'Biggest hit'], [s.chains, 'Chain steps'],
  ];
  $('end-stats').innerHTML = boxes.map(([v, label]) =>
    `<div class="stat-box"><b>${v}</b><span>${label}</span></div>`).join('');
  $('end-screen').classList.remove('hidden');
  if (won) { soundWin(); confettiBurst(); } else soundLose();
}

async function afterAction(events) {
  pushLog(events);
  render();
  await playFx(events);
  if (state.phase === 'over') {
    busy = false;
    render();
    await sleep(650);
    showEnd();
    return true;
  }
  return false;
}

async function playerPlay(handIndex, lane) {
  if (busy) return;
  const events = playCard(state, 'player', handIndex, lane);
  if (events[0]?.type === 'refused') {
    soundRefused();
    $('prompt').textContent = events[0].why;
    return;
  }
  selected = null;
  soundPlay(state.chain);
  busy = true;
  const over = await afterAction(events);
  busy = false;
  if (!over) render();
}

async function runFoeTurn() {
  // Mira plays one card at a time so each choice can be read.
  for (let guard = 0; guard < 12 && state.phase === 'play'; guard++) {
    const choice = chooseAiPlay(state);
    if (!choice) break;
    await sleep(720);
    const events = playCard(state, 'foe', choice.handIndex, choice.lane);
    soundPlay(state.chain);
    if (await afterAction(events)) return true;
  }
  await sleep(650);
  const events = endTurn(state, 'foe');
  pushLog(events);
  render();
  await playFx(events);
  return state.phase === 'over';
}

async function playerEndTurn() {
  if (busy || !state || state.phase !== 'play' || state.turn !== 'player') return;
  selected = null;
  busy = true;
  render();
  const events = endTurn(state, 'player');
  pushLog(events);
  render();
  await playFx(events);
  if (state.phase === 'over') { busy = false; render(); await sleep(650); showEnd(); return; }
  const over = await runFoeTurn();
  busy = false;
  render({ deal: false });
  if (over) { await sleep(650); showEnd(); }
}

function selectCard(index) {
  if (busy || !state || state.phase !== 'play' || state.turn !== 'player') return;
  const check = canPlay(state, 'player', index);
  if (!check.ok) {
    soundRefused();
    $('prompt').textContent = check.why;
    document.querySelector(`[data-hand-index="${index}"]`)?.classList.add('shaking');
    return;
  }
  if (selected === index && targetKind(check.card) === 'none') {
    playerPlay(index, null);
    return;
  }
  selected = selected === index ? null : index;
  soundDeal();
  render();
}

function clickLane(side, lane) {
  if (selected === null || busy) return;
  const targets = targetableLanes();
  if (targets.side === side && targets.lanes.includes(lane)) playerPlay(selected, lane);
}

function bindBoardClicks() {
  document.querySelectorAll('#hand .card').forEach((el) => {
    el.addEventListener('click', () => selectCard(Number(el.dataset.handIndex)));
  });
  document.querySelectorAll('#foe-lanes [data-lane], #player-lanes [data-lane]').forEach((el) => {
    el.addEventListener('click', () => clickLane(el.dataset.side, Number(el.dataset.lane)));
  });
}

function startGame(seed = Date.now()) {
  state = createGame({ difficulty, seed });
  selected = null;
  busy = false;
  logLines = [...state.log, 'Your move. Click a card, then a lane.'];
  $('title-screen').classList.add('hidden');
  $('end-screen').classList.add('hidden');
  $('help-screen').classList.add('hidden');
  render({ deal: true });
}

// A rich mid-duel position, used behind the title and for screenshots:
// every lane contested, a chain window open, Mira's intent on show.
function setupShowcase() {
  state = createGame({ difficulty: 'storm', seed: 20261218 });
  state.round = 4;
  state.tide = 'gale';
  state.player.life = 17;
  state.foe.life = 15;
  state.player.energy = 6;
  state.player.maxEnergy = 6;
  state.foe.maxEnergy = 6;
  state.player.turnsTaken = 4;
  state.foe.turnsTaken = 3;
  state.lastSuit = 'ember';
  state.chain = 1;
  const put = (side, lane, cardId, power, guard, maxGuard) => {
    const card = cardById(cardId);
    state[side].lanes[lane] = {
      uid: 900 + lane + (side === 'foe' ? 10 : 0), cardId, suit: card.suit, lane,
      power, guard, maxGuard, ready: true, justPlayed: false, frozen: false,
    };
  };
  put('foe', 0, 'magma-turtle', 5, 5, 7);
  put('foe', 1, 'glass-eel', 2, 3, 3);
  put('foe', 2, 'zephyr-stag', 4, 4, 5);
  put('player', 0, 'basalt-bear', 5, 6, 6);
  put('player', 1, 'storm-petrel', 4, 2, 2);
  state.player.hand = ['cyclone-serpent', 'flare-lance', 'pearl-seal', 'gust-step', 'kite-moth'];
  state.foe.hand = ['abyss-whale', 'undertow', 'cinder-crab', 'moonlit-surge'];
  state.stats = { dealt: 11, taken: 7, played: 9, biggest: 6, chains: 3 };
  logLines = [
    'Round 4: the tide turns to Gale.',
    'Mira plays Zephyr Stag. Her creatures rally.',
    'Chain! Gale follows the cycle: +1 energy.',
    'Shoal lane strikes for 4. Glass Eel is wounded.',
    'Mira takes 2. Your move — a Gale card chains.',
  ];
  selected = 0;
  busy = false;
}

function showShowcaseEnd(won) {
  setupShowcase();
  state.phase = 'over';
  state.winner = won ? 'player' : 'foe';
  state.foe.life = won ? 0 : 9;
  state.player.life = won ? 11 : 0;
  selected = null;
  render();
  showEnd();
}

// ---------- sea backdrop: drifting bubbles and light ----------
const bubbles = Array.from({ length: 70 }, () => ({
  x: Math.random(), y: Math.random(), r: 1 + Math.random() * 3.4, v: 0.008 + Math.random() * 0.03,
}));
let confetti = [];
function confettiBurst() {
  confetti = Array.from({ length: 130 }, () => ({
    x: Math.random(), y: -0.05 - Math.random() * 0.3,
    vx: (Math.random() - 0.5) * 0.05, vy: 0.12 + Math.random() * 0.2,
    r: 3 + Math.random() * 5, rot: Math.random() * 6.28,
    color: ['#ffd97a', '#3fc7e8', '#ff7a3c', '#8df0a8'][Math.floor(Math.random() * 4)],
  }));
}
function drawSea(t) {
  const canvas = $('sea');
  const ctx = canvas.getContext('2d');
  if (canvas.width !== innerWidth) { canvas.width = innerWidth; canvas.height = innerHeight; }
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const b of bubbles) {
    b.y -= b.v / 60;
    if (b.y < -0.02) { b.y = 1.02; b.x = Math.random(); }
    const x = (b.x + Math.sin(t / 1600 + b.r * 9) * 0.006) * canvas.width;
    ctx.beginPath();
    ctx.arc(x, b.y * canvas.height, b.r, 0, 6.29);
    ctx.strokeStyle = 'rgba(160,220,240,0.35)';
    ctx.stroke();
  }
  confetti = confetti.filter((c) => c.y < 1.1);
  for (const c of confetti) {
    c.x += c.vx / 60; c.y += c.vy / 60; c.rot += 0.06;
    ctx.save();
    ctx.translate(c.x * canvas.width, c.y * canvas.height);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.r / 2, -c.r / 4, c.r, c.r / 2);
    ctx.restore();
  }
  requestAnimationFrame(drawSea);
}

// ---------- wiring ----------
function init() {
  const fan = ['magma-turtle', 'abyss-whale', 'cyclone-serpent', 'mountain-heart', 'kiln-fox'];
  $('title-fan').innerHTML = fan.map((id, i) => {
    const card = cardById(id);
    return handCardHTML(card, { index: i, playable: true, selected: false, resonant: false, chainNext: false })
      .replace('class="card', `class="card fan-${i}`);
  }).join('');
  document.querySelectorAll('#title-fan .card').forEach((el, i) => {
    el.style.transform = `rotate(${(i - 2) * 7}deg) translateY(${Math.abs(i - 2) * 10}px)`;
    el.tabIndex = -1;
  });

  document.querySelectorAll('.difficulty button').forEach((btn) => {
    btn.addEventListener('click', () => {
      difficulty = btn.dataset.difficulty;
      document.querySelectorAll('.difficulty button').forEach((b) => b.classList.toggle('chosen', b === btn));
      soundDeal();
    });
  });
  $('btn-start').addEventListener('click', () => startGame());
  $('btn-restart').addEventListener('click', () => startGame());
  $('btn-rematch').addEventListener('click', () => startGame());
  $('btn-to-title').addEventListener('click', () => {
    $('end-screen').classList.add('hidden');
    $('title-screen').classList.remove('hidden');
    setupShowcase();
    render();
  });
  $('btn-help').addEventListener('click', () => $('help-screen').classList.remove('hidden'));
  $('btn-title-help').addEventListener('click', () => $('help-screen').classList.remove('hidden'));
  $('btn-close-help').addEventListener('click', () => $('help-screen').classList.add('hidden'));
  $('btn-sound').addEventListener('click', () => {
    setMuted(!isMuted());
    $('btn-sound').textContent = isMuted() ? '♪ Muted' : '♪ Sound';
    if (!isMuted()) soundDeal();
  });
  $('btn-end').addEventListener('click', playerEndTurn);
  $('btn-redraw').addEventListener('click', () => {
    if (busy) return;
    if (redrawHand(state, 'player')) {
      selected = null;
      logLines.push('You redraw your opening hand.');
      render({ deal: true });
    }
  });

  document.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (key === 'h') { $('help-screen').classList.toggle('hidden'); return; }
    if (key === 'm') { $('btn-sound').click(); return; }
    if (key === 'escape') {
      $('help-screen').classList.add('hidden');
      selected = null;
      if (state) render();
      return;
    }
    if (!$('title-screen').classList.contains('hidden')) {
      if (key === 'enter' || key === ' ') startGame();
      return;
    }
    if (!$('end-screen').classList.contains('hidden')) {
      if (key === 'r' || key === 'enter') startGame();
      return;
    }
    if (!state || busy) return;
    if (key >= '1' && key <= '8') selectCard(Number(key) - 1);
    else if (['q', 'w', 'e'].includes(key)) {
      const lane = ['q', 'w', 'e'].indexOf(key);
      const targets = targetableLanes();
      if (targets.side) clickLane(targets.side, lane);
    } else if (key === 'enter') {
      if (selected !== null && targetKind(cardById(state.player.hand[selected])) === 'none') playerPlay(selected, null);
      else playerEndTurn();
    }
  });

  // Screenshot / showcase states: real game states, reached by URL for
  // documentation shots. Normal play never needs them.
  const shot = new URLSearchParams(location.search).get('shot');
  setupShowcase();
  render();
  if (shot === 'battle') {
    $('title-screen').classList.add('hidden');
  } else if (shot === 'victory') {
    $('title-screen').classList.add('hidden');
    showShowcaseEnd(true);
  } else if (shot === 'defeat') {
    $('title-screen').classList.add('hidden');
    showShowcaseEnd(false);
  } else if (shot === 'help') {
    $('help-screen').classList.remove('hidden');
  }
  requestAnimationFrame(drawSea);
}

init();
