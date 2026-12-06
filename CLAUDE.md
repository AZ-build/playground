# Playground: notes for Claude

- Static site on GitHub Pages from `main` (root). No build step. Keep it that way.
- `games.js` is the single source of truth for the hub. Every game gets an entry; field docs are at the top of that file.
- New game experiments go in `games/<id>/index.html` as self-contained single-file HTML (CDN imports are fine), with `shelf: "lab"`.
- Only games go here. Adrian's non-game projects (finance tracker, time tracker, Bag Bot, Populi, shopping list, etc.) stay out.
- Art must be original. The hub's look: night-shift loading bay, cyan holograms, kraft crates, hazard yellow; fonts Space Grotesk, JetBrains Mono, Black Ops One.
- Adrian isn't a coder: anything he has to do himself needs plain click-by-click steps.
