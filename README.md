# EMBER CLASH — Two-Player Fighting Game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/bowxxx/two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/bowxxx/two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An original two-player fighting game for the [make.fun bounty "Make the best two-player fighting game"](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200). Two fighters share one screen and one keyboard on a dusk rooftop arena — first to 2 rounds takes the roof.

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome. No build step, no network request: every script, style and sound is a file under `game/` (sounds are synthesized live with WebAudio).

```sh
node serve.ts        # or: npx serve game / python3 -m http.server -d game
```

## How to play

| | Player 1 — EMBER | Player 2 — TEMPEST |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Crouch | S | ↓ |
| Jab (fast, short) | F | K |
| Kick (long reach) | G | L |
| Special (50 meter) | H | ; |
| Sweep (crouch + kick) | S + G | ↓ + L |
| Uppercut (jump + kick) | W + G | ↑ + L |

- **Block:** hold **away** from your opponent. Blocking eats 1 chip damage instead of the full hit.
- **Meter:** builds when you hit, get hit, or block. At 50+ you can throw your special — Ember's **Inferno Bolt** (fast, straight) or Tempest's **Storm Bolt** (the fastest projectile in the game).
- **Rounds:** best of 3, 60-second clock. A round ends by KO or by time (higher health wins; an exact draw replays the round).
- **Menu/mouse:** click **FIGHT!** to start, **REMATCH** after a match, or press Enter / R. **M** mutes.

## The fighters

- **EMBER — Kira "Ember" Sol, The Forge Brawler.** Short, wide, close-range. Her fireball travels fast and straight; her uppercut hits the hardest in the game (13 damage, launches). Fights like the forge: close, hot, relentless.
- **TEMPEST — Nix "Tempest" Vale, The Storm Duelist.** Tall, slim, long-legged. Her kick (146 px) and sweep (150 px) out-range Ember's, and her Storm Bolt is the fastest projectile. Never stands still.

## Feel

Hit-stop freezes the action for a few frames on every clean hit, heavy hits shake the screen, sparks and rings burst at the point of contact, and a KO drops into slow motion with a flash. Footsteps kick up dust; braziers flicker on the rooftop; a driving bassline and synthesized punch/kick/whoosh/bell sounds play throughout (M to mute).

## Dossier — design decisions

- **Original everything.** Fighters, names, stage ("The Skyforge Roof"), moves, music and art are all original; all art is drawn in code on canvas and all sound is synthesized — there are no image or audio files at all, so the game cannot phone home.
- **Moves with distinct reach and recovery.** Jab (92 px, 5 dmg, 18f total), kick (124–146 px, 8–9 dmg, 30f), sweep (138–150 px, knockdown, 37f), uppercut (anti-air, launches, 36f), special (projectile, 50 meter). Every move has real startup / active / recovery frames, hitstun and blockstun, so reads and punishes matter.
- **Depth in the matchup.** Ember wants to be close (jab pressure, hard uppercut); Tempest wants mid-range (long kick, fast bolt). Blocking is directional (hold back), meter rewards aggression and defense alike, and the 60-second clock punishes stalling.
- **Source split by job** (the judge's outline shows this): `config.js` (tuning + fighters), `fighter.js` (state machine), `world.js` (match/rounds/hits), `render.js` (stage, fighters, HUD), `particles.js` (sparks, projectiles, shake), `audio.js` (synth SFX + music), `input.js` (keyboard + mouse), `shots.js` (deterministic screenshot scenes), `main.js` (boot + loop).
- **Screenshots are real renders.** `?shot=fight|special|ko|menu` stages a frame by playing the real rules forward from a fresh match with a scripted autopilot — the cover shows a mid-round exchange with health bars and a hit spark, the second shows a fireball mid-flight against a blocking Tempest, the third shows the KO banner with the loser down.

## Files

```
main.ts                  Node 22 program: copies game/ + screenshots/ to /output, writes dossier.json
vendor/makefun-game.ts   make.fun dossier library, copied from the kit unchanged
game/
  index.html             the page (loads style.css + src/main.js, nothing else)
  style.css              page chrome only
  src/config.js          constants, move frame data, fighter + stage definitions
  src/fighter.js         fighter state machine (idle/walk/jump/crouch/attack/hit/block/KO)
  src/world.js           match flow, rounds, timer, hit resolution, projectiles
  src/render.js          canvas drawing: stage, fighters, HUD, title/end screens
  src/particles.js       hit sparks, dust, rings, projectiles, screen shake, hit-stop
  src/audio.js           WebAudio synth: SFX + bassline music, no audio files
  src/input.js           keyboard (P1 WASD+F/G/H, P2 arrows+K/L/;) + mouse clicks
  src/shots.js           deterministic ?shot= scenes for the screenshots
  src/main.js            boot, fixed-step loop, UI keys, ?shot= capture mode
screenshots/            4 real renders of the game's own code (cover first by name)
LICENSE                  MIT (SPDX-License-Identifier: MIT)
```

## License

MIT — see [LICENSE](LICENSE).
