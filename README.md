# Tidebound Duel

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/1touhou/tidebound-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/1touhou/tidebound-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A card duel of four tides, built for the make.fun best-card-game bounty.
Hold the Reef, Shoal and Deep lanes against Mira, the Tidecaller.

## How to play

- Spend energy (it grows by 1 each round, to 7) to play creatures into
  empty lanes and cast spells. When you End Turn, every ready creature
  strikes down its lane; excess damage tramples into the opposing keeper's
  life, and an open lane hits directly. First keeper to 0 life loses.
- Four suits form a cycle: Ember scorches Gale, Gale wears down Stone,
  Stone dams Tide, Tide quenches Ember. Striking the suit you beat deals
  +2 damage; striking the suit that beats you deals −1.
- Each round the tide turns to the next suit. Creatures of that suit enter
  with +1/+1 (resonance); matching spells refund 1 energy.
- Playing suits in cycle order chains for +1 energy per step, so a hand
  can be sequenced, not just spent.
- Mira's intent banner shows the suit she is gathering and what she can
  afford next turn — counter it with the beating suit, a Bulwark, or a
  freeze. Three difficulties: Calm, Storm, Tempest.
- Mouse: click a card, then a lane. Keys: 1–8 select, Q/W/E lane,
  Enter end turn, H rules, M sound, R rematch.

## Layout

- `game/` — the static game (no build step, no network): `index.html`,
  `styles.css`, and `js/` split by job — `cards.js` (the 24-card pool),
  `engine.js` (rules), `ai.js` (Mira), `render.js` (the table),
  `art.js` (original SVG card art), `audio.js` (synthesised sound),
  `main.js` (screens, input, animation).
- `screenshots/` — real renders of the game in a browser.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to
  `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`.

Serve `game/` with any static HTTP server and open it in desktop Chrome.
