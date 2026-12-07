# Playground

Adrian's game playground: one landing page for every game, plus a home for new game experiments.

**Live:** https://az-build.github.io/playground/

## The landing page: Fabrication Lab
Top half: a 3D lab. Pick a game and the FAB-01 fabricator shakes, steams and spits that game out onto the conveyor
as its own object (a planet for ORBit, an egg for Save the Dodo, a hover-speeder, an alien in a jar, an energy blade...).
Bottom half: every game on one scrollable menu, with filters, search and a big PLAY button.

Fast paths: tap a card, tap it again to play. Arrow keys, `/` to search, `R` (or the dice) for a random pick.
Links like `playground/#speeder` open with that game already selected.

## Files
```
index.html          the page and game menu
lab.js              the 3D forge scene and one game piece per game
assets/             real 3D models exported from the games
games.js            the list of games: edit this to add, reorder or hide one
games/<id>/         games that live here (Puck Puck, Arcblade, Terraffic, and future experiments)
```

## Adding a game
1. If it's new, put it in `games/<id>/index.html` (a single self-contained HTML file works best).
2. Add an entry to `games.js` with `url: "games/<id>/"` (or the game's live address if it lives elsewhere).
   Use `shelf: "lab"` for fresh experiments so it shows the NEW stamp.
3. Push to `main`. GitHub Pages updates in about a minute.
