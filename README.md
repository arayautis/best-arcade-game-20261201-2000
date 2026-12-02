# best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/arayautis/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/arayautis/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Lumen Reef** is a top-down glowfish arcade game: Luma, a little lantern-fish, swims a neon reef eating glowing plankton motes, chaining them into combos up to x8, and grabbing golden sun pearls — while spiky urchins, sine-swimming eels and pulsing jellyfish hunt the same water. Three lives, escalating waves with a mote quota each, a dash with a cooldown ring, and an instant restart. One rule learned in ten seconds, a hundred waves to master.

## Run it

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests — every file the game loads lives under `game/`.

## How to play

- **Mouse / WASD / Arrow keys** — swim (the fish follows your cursor)
- **Space / Click** — dash (a burst with a brief invulnerable window, 0.9 s cooldown)
- **R** — instant restart after game over · **P / Esc** — pause · **M** — mute

Eat motes to fill the wave quota; eating within 2.5 s of the last mote raises the combo multiplier. Golden sun pearls pay 50 × combo but spawn near the hazards — risk pays. Touch an urchin, eel or jellyfish and you lose a life and your combo. Lose all three lives and the game over screen shows your final score, wave reached and best.

All art is drawn in code (canvas) and all sound is synthesized with WebAudio — no borrowed assets.

---

Entered on [make.fun](https://make.fun/?ref=jm3nw0tn&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards
