[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Flowjack94/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Flowjack94/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)

# Ashfall Pact — a roguelike deckbuilder

A complete, original roguelike deckbuilder that runs as static files in a
desktop browser. No build step, no network requests, no external assets:
all art is drawn in code and all sound is synthesized with the Web Audio API.

**The game:** you are the Ashen Wanderer, walking the ember road. Build a
deck from 18 unique cards, read enemy intents before they act, manage
energy, block, burn, weak and vulnerable, collect 9 relics, and clear three
acts to defeat the Ashen Sovereign.

## What is in the game

- **Combat** — 3 energy per turn, hand of 5, draw/discard piles with counts,
  block, burn, weak, vulnerable, strength, powers (Ember Heart, Stone Skin,
  Blood Pact), energy refund and kill bonuses on cards.
- **18 cards** — attacks, skills and powers, every one upgradeable at rest
  sites (Strike, Guard, Ember Slash, Cinder Volley, Heavy Cleave, Frostbite,
  Blood Tithe, Ashen Lance, Piercing Shot, Ironbark, Kindle, Rally,
  Smoke Veil, Second Wind, Ember Heart, Stone Skin, Blood Pact).
- **10 enemies** — 6 regulars, 1 elite (Pyre Knight) and 3 act bosses, each
  with its own drawn art and a visible intent (attack / block / buff / debuff)
  with a number, chosen before it acts.
- **9 relics** — real effects: +1 energy on turn one, heal after combat,
  extra first-turn draw, thorns, +1 attack damage, stronger burn, heal on kill.
- **Branching map** — 3 acts of rooms (fight / elite / rest / shop / cache /
  boss). Click a glowing connected room to enter it; the run ends at the
  Act 3 boss (victory) or when your HP hits zero (defeat, with run stats).
- **Rewards, rest, shop** — pick 1 of 3 cards after combat (or skip), relics
  from elites and bosses, rest to heal 30% or upgrade a card, shop to buy
  cards and relics or remove a card, all with gold earned in fights.
- **Controls** — mouse + keyboard: click cards and rooms, `1`–`5` play cards,
  `E` end turn, `D` view deck, `M` mute, `Esc` pause. Pause, restart and
  mute buttons in the HUD.

## Play it

Serve `game/` with any static server and open `index.html`, e.g.:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

## Files

| File | Job |
| --- | --- |
| `game/index.html` | Page shell, HUD, screens |
| `game/style.css` | All styling (cards, map, combat, overlays) |
| `game/src/main.js` | Boot, run state machine, input, screenshot presets, autotest |
| `game/src/cards.js` | The 18 card definitions |
| `game/src/enemies.js` | The 10 enemy definitions and intent tables |
| `game/src/relics.js` | The 9 relic definitions |
| `game/src/combat.js` | Combat engine (turns, damage, statuses, powers, relics) |
| `game/src/map.js` | Act map generation, encounters, run state |
| `game/src/deck.js` | Draw / discard / reshuffle piles |
| `game/src/rng.js` | Seeded RNG for deterministic presets |
| `game/src/audio.js` | Synthesized Web Audio sound effects |
| `game/src/render.js` | DOM rendering, drawn enemy art, overlays |

Self-test: open `game/index.html?autotest=1` — it self-plays a full combat,
checks the reward → map flow, and reports `AUTOTEST PASS` in the title.

## License

MIT — see `LICENSE`.
