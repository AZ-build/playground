# Playground

Adrian's game playground: one landing page for every game, plus a home for new game experiments.

**Live:** https://az-build.github.io/playground/

## The landing page: Game Shelf
One big row of game tiles you swipe left and right (arrows, drag, mouse wheel or arrow keys on a computer).
The tile in the middle comes alive with its own little animated scene; tap it to play. Tap the mini icons
at the bottom to jump to a game, or hit **Surprise me!** to spin to a random one.
Links like `playground/#speeder` open on that game; otherwise it opens on the last game you played.

The old 3D Fabrication Lab still works at https://az-build.github.io/playground/lobby-classic/ (the "3D Lab" button).

## Message from Dad
When the Playground opens, a little envelope says "Dad sent you a message!" Tap it to hear a joke or fun fact
read out loud, always ending with "Love you and miss you! Dad". Dad's own recordings go in `dad/voice/`
named `1.m4a`, `2.m4a`, ... and play first. The heart button at the top opens it again.

## Files
```
index.html          the game shelf (main page)
art.js              the little animated scene on each tile
games.js            the list of games: edit this to add, reorder or hide one
lobby-classic/      the old 3D Fabrication Lab lobby (lab.js, console.js, 3D models)
games/<id>/         games that live here (Puck Puck, Arcblade, Terraffic, Towerz, and future experiments)
```

## Adding a game
1. If it's new, put it in `games/<id>/index.html` (a single self-contained HTML file works best).
2. Add an entry to `games.js` with `url: "games/<id>/"` (or the game's live address if it lives elsewhere).
   Add `isNew: true` to show the NEW sticker, and add a scene for it in `art.js`.
3. Push to `main`. GitHub Pages updates in about a minute.
