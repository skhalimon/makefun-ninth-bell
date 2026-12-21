# The Ninth Bell 🔔

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/skhalimon/makefun-ninth-bell/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/skhalimon/makefun-ninth-bell/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

An original one-room escape game for the browser. Clockmaker Elowen Vane
vanished the night her great clock stopped at nine — and her lamplit study
locked itself against the world, with you inside it.

**One room, three locks, every answer in plain sight:**

- a rug hiding a small brass key, a locked desk drawer, a screwed-shut vent;
- a dark keypad that wants a fuse, then four numbers the room already knows —
  the hour the clock stopped, the day circled on the calendar, the bells in
  the painting;
- a cabinet guarded by three symbol dials whose order the bookshelf keeps,
  spine by spine;
- and a chained door that takes two different keys, in the right order.

Click anything that catches your eye; found items collect in the satchel and
the right one is used for you when you click its lock. Hover names what you
are looking at, the objective line always knows the next thread, and `H`
asks for a hint when the room has truly stalled. Escape is graded on time,
hints and wrong codes.

## Play

Static files, no build step, no network, no libraries. Serve `game/` with any
static server, or:

```sh
node serve.ts          # then open http://localhost:8080/
```

## Layout

- `game/index.html`, `game/style.css` — page, HUD, panels, satchel
- `game/src/puzzle.js` — the pure, testable state machine (every rule)
- `game/src/room.js` — the study, drawn entirely on canvas
- `game/src/audio.js` — clicks, chimes and bells synthesized with WebAudio
- `game/src/main.js` — UI, input, panels, timer, screenshot poses
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json`
- `screenshots/` — the room, the title, the keypad, the way out

Screenshot poses are built in: `?shot=title|room|keypad|win` stages each
scene deterministically.
