# Playground

Adrian's game playground: one landing page for every game, plus a home for new game experiments.

**Live:** https://az-build.github.io/playground/

## The landing page: Loading Bay 01
A bay robot projects every game as a spinning hologram. Pick one and the robot types the order;
a cardboard crate rolls in on the conveyor with the game's shipping label on the front. Hit **PLAY**.

Fast paths: arrow keys, number keys `1`–`9`, `/` for a searchable list of every game, `R` (or tap the robot) for a random pick.
Links like `playground/#speeder` open the bay with that crate already docked.

## Files
```
index.html          the loading bay (all the art is code, no image files)
games.js            the list of games: edit this to add, reorder or hide one
games/<id>/         games that live here (Puck Puck, Arcblade, and future experiments)
```

## Adding a game
1. If it's new, put it in `games/<id>/index.html` (a single self-contained HTML file works best).
2. Add an entry to `games.js` with `url: "games/<id>/"` (or the game's live address if it lives elsewhere).
   Use `shelf: "lab"` for fresh experiments so it shows the NEW stamp.
3. Push to `main`. GitHub Pages updates in about a minute.
