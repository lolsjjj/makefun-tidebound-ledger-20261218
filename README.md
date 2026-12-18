# Tidebound Ledger — every card you leave unplayed raises the tide that floods a lane: 216 cards, 36 relics, 18 foes, 5 floors, 60 rooms, 24 events

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/lolsjjj/makefun-tidebound-ledger-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/lolsjjj/makefun-tidebound-ledger-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A complete card campaign for desktop Chrome: sail 5 flooded floors (60 charted rooms)
against 18 telegraphed foes, drafting from a 216-card ledger and collecting 36 relics.

## The hook

Every card you leave **unplayed** at end of turn raises the tide in a lane, starting at
your targeted lane and cycling right. At tide 5 the lane **floods**: its foe takes 12
damage, you take 4 backlash, and the tide falls back to 2. Spending energy, holding
cards to flood a lane, and ebbing the water back down are all live decisions, and every
foe wears its next intent (⚔ attack / ⛨ block / ✦ charge / ♺ mend, with numbers) as a
badge you can read and counter. A live **flood forecast** bar under the table shows
exactly where your currently held cards will push each lane's tide if you end the turn.

## Density, all real and playable

- **216 cards** = 6 houses (Ember ▲, Frost ✦, Thorn ✿, Tide ≈, Storm ϟ, Gloom ☾) ×
  12 ranks × 3 tides. Names, costs, values, effects, colours and icons all differ; every
  card is in the draft pool and browsable in the in-game Card Vault (with house filters
  and a live count).
- **36 relics** with real hooks into battle math (flood damage, backlash cuts, opening
  block/energy/draw, gold, shop prices, draft size…).
- **18 foes**, including a named boss guarding each floor, each with its own intent
  pattern, SVG portrait shape (crab claws, kelp-hair, eel lantern, hydra necks…) and
  palette.
- **5 floors × 12 rooms = 60 rooms**: battles, elites, harbour events, rests, shops,
  bosses, charted on a voyage map.
- **24 harbour events** with two priced choices each.
- Title screen with draft preview and counted density, battle table (your hand, foe
  hands and intents, draw and discard piles, energy orbs, both life totals, three tide
  meters, map strip, flood forecast), draft screen, shop, rest, event, and victory /
  defeat screens showing run stats, gathered relics and the final deck.
- WebAudio-synthesized sound (card snaps, tide rises, floods, coins, a harbour drone)
  — no audio files; card hover lift, dealt flip-in, play flight, damage shake and
  floating numbers.
- Keyboard + mouse: `1–5` play a card, `←`/`→` choose lane, `E` end turn, click lanes
  and cards. Pure static files, no network requests, no external fonts or images.

## Run it

Serve `game/` with any static server and open it in desktop Chrome, e.g.
`python3 -m http.server -d game 8080`, then visit the local address it prints.
Deterministic screenshot states: `?shot=battle|title|victory|defeat&seed=1`.

Hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` via
`vendor/makefun-game.ts`.

## Layout

- `game/index.html` — the page shell
- `game/styles.css` — harbour-table look, cards, lanes, tide meters, animations
- `game/cards.js` — the 216-card ledger (houses, ranks, tides, starter deck, drafts)
- `game/foes.js` — 18 foes, intent patterns, SVG portraits
- `game/campaign.js` — 60-room chart, 36 relics, 24 events, counted density
- `game/audio.js` — synthesized WebAudio sound
- `game/app.js` — screens, campaign flow, lane battles, flood forecast, the tide rule
- `main.ts` — hand-in program; `vendor/makefun-game.ts` — kit library, unchanged
- `screenshots/` — four real browser renders of the game

MIT licensed; see `LICENSE`.
