[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/KaiserHxZ/ember-duel/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/KaiserHxZ/ember-duel/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

[Play Ember Duel's bounty on make.fun](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

# Ember Duel

An original two-player fighting game that runs offline in a desktop browser from static files — no build step, no network requests, no libraries. Two ember-keepers duel in a forge yard at dusk: best of three rounds, 60 seconds a round, first to two rounds takes the match.

## The fighters

Four original ember-keepers, each with a distinct silhouette, colour, speed, health and reach:

| Keeper | Style | Health | Speed | Signature |
|---|---|---|---|---|
| **Bara**, Coal-Stoker | Slow heavy | 115 | 3.1 | Furnace Hammer (12 dmg) and Coal Burst |
| **Nara**, Spark-Runner | Fast light | 88 | 5.4 | Spark Dash, quickest jab in the game |
| **Sela**, Lantern-Keeper | Long reach | 98 | 3.9 | Lantern Arc — the longest special (176 px) |
| **Damar**, Ember-Grappler | Grappler | 108 | 3.5 | Ember Grip, a throw that beats blocks |

## Moves

Every fighter has five counted, named moves — jab, heavy, kick, special and throw/uppercut — each with its own startup, active and recovery frames, reach and damage (see `game/src/moves.js`), plus block (chip damage only), dash (double-tap a direction), jump and crouch. Hits freeze the action for a few frames (hitstop), heavy hits shake the screen, a knockout plays in slow motion, and inputs pressed a few frames early are buffered so moves come out when you mean them. Throws beat blocks; slow moves reach further and hurt more, but a whiff can be punished.

## Controls

- **Player 1:** A / D move, W jump, S crouch, hold E to block. Attacks: F jab, G heavy, H kick, J special, T throw.
- **Player 2:** Arrow keys move / jump / crouch, hold M to block. Attacks: K jab, L heavy, O kick, P special, U throw. Numpad 1–5 and 0 work as aliases.
- **Mouse:** title menu, fighter select, rematch. **C** toggles a CPU opponent for player 2. **N** toggles sound. **Esc** returns to the title.
- The full move list for both fighters is drawn on screen during every fight.

## Sound

All sound is synthesised with WebAudio — hits, blocks, the round bell, the KO boom and a low forge drone. No audio files.

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome, for example:

```
node serve.ts
```

Deterministic screenshot scenes: `index.html?shot=fight&seed=1` (also `start`, `special`, `ko`, `winner`) poses a fixed staged fight from the game's own code.

## Structure

- `game/src/config.js` — arena, timing and palette constants
- `game/src/random.js` — seeded RNG (mulberry32)
- `game/src/fighters.js` — the roster and live-fighter state
- `game/src/moves.js` — frame data for every move
- `game/src/combat.js` — hits, blocks, projectiles, knockback, KOs
- `game/src/input.js` — keyboard / mouse controls and buffering
- `game/src/ai.js` — the optional CPU opponent
- `game/src/stage.js` — the forge-yard backdrop
- `game/src/render.js` — fighters, HUD, sparks, banners, buttons
- `game/src/audio.js` — synthesised WebAudio sounds
- `game/src/shots.js` — deterministic staged screenshot scenes
- `game/src/main.js` — state machine, fixed-timestep loop, round flow
- `main.ts` — copies `game/` and `screenshots/` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Licence

MIT — see `LICENSE`.
