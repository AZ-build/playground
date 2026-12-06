# Playground: notes for Claude

- Static site on GitHub Pages from `main` (root). No build step. Keep it that way.
- `games.js` is the single source of truth for the hub. Every game gets an entry; field docs are at the top of that file.
- New game experiments go in `games/<id>/index.html` as self-contained single-file HTML (CDN imports are fine), with `shelf: "lab"`.
- Only games go here. Adrian's non-game projects (finance tracker, time tracker, Bag Bot, Populi, shopping list, etc.) stay out.
- Art must be original. The hub is the "Fabrication Lab": a three.js scene (top) where the FAB-01 machine spits each game out onto a conveyor as its own 3D object, and a scrollable card menu (bottom) with PLAY. Look matches Bounce Lab: void black, brushed steel, real neon glow; fonts Chakra Petch + Tilt Neon.
- The 3D scene lives in `lab.js`: FORGE-01 tower feeds a portal hanging over the right end of the track like a chute; the track carries the pile left to a fixed display spot (finish line) while a game's parts (top-level children of its builder group) drop in a jumbled pile, two industrial IK robot arms on floor rails (R-01 behind the track, R-02 in front for depth) race alongside and carry the big parts into place (small ones snap in by magnet), then a gag plays (`userData.gag`: "pat" = pat the dodo's head, "bite" = T-rex snaps at an arm, otherwise high-five). Old pieces ride the mag-rail track off to the left. Each game's piece is a builder there keyed by its `icon` in games.js, made to look like a real piece of that game. A new game can reuse an icon, use `spark`, or get its own builder (also add an `ICONS` svg in index.html).
- `assets/*.json` are real models exported from the games (dodo + T-rex from Save the Dodo, crawler from Zunex Waves) via three.js `toJSON` (call `updateMatrixWorld(true)` before exporting or every part lands at the origin).
- The piece on the track is a toy: tap = hop + sparks + "boop", drag = spin with momentum. First visit shows a "TAP · SPIN" hint (localStorage pg-poked).
- Keep it crisp: composer uses an MSAA render target, light bloom, pixel ratio up to 3 on phones.
- The menu must keep working if the 3D scene fails to load.
- Adrian isn't a coder: anything he has to do himself needs plain click-by-click steps.
- Back button: every game link from the hub gets `?from=playground`. Games include `<script src="https://az-build.github.io/playground/back.js" defer></script>` before `</body>`, which shows a small draggable "back to Playground" button only for players who came from the hub. Add that line to every new game (and bump the game's service-worker cache name if it has one).
