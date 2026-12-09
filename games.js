/* =====================================================================
   PLAYGROUND — GAME MANIFEST
   Every tile on the main page is one entry below.

   To add a game:
     • Built here? Put it in games/<id>/index.html and set url: "games/<id>/"
     • Lives somewhere else? Just set url to its live address.
   Then add an entry. Order here = order of the holograms.

   Fields
     id        short lowercase name, also used in links (playground/#id)
     title     name on the crate
     tagline   one short line
     desc      one or two sentences
     controls  how to play, one line
     url       where PLAY goes
     shelf     "arcade", "kids" or "lab" (lab = fresh experiments)
     icon      hologram drawing: orbit, dodo, speeder, zunex, bouncer,
               smashball, ascent, summit, puck, blade, letters, palette,
               unicorn, book, speech, traffic, maze, spark
     color     accent color (hex)
     home      where the code lives (shown small on the crate)
     extras    optional list of {title, url} shown as small buttons
     hidden    true to keep it off the page without deleting it
     isNew     true to show a NEW sticker on the tile (take it off after a while)
     sw        offline helper (service worker) of a game that lives in another repo on
               az-build.github.io, relative to url. The "Save for offline" button installs it.
               Games in games/<id>/ don't need it: the Playground's own sw.js saves them.
     grownup   true to keep it off the kids' main page (too grown-up, or too heavy for the kids' old tablet) (still in the 3D Lab at lobby-classic/)
     online    true if the game can't work offline (different website, needs internet)

   The main page (index.html) shows the tiles in this order, so the learning games go
   first and Speeder/ORBit last (Adrian's call). The old 3D lab lives at lobby-classic/.
   ===================================================================== */
window.PLAYGROUND_GAMES = [
  {
    id: "art-studio",
    title: "Art Studio",
    tagline: "Draw, color, design and learn",
    desc: "A real art studio: pencils, crayons, markers, brushes, glitter, neon, stamps, fill bucket with patterns, mirror magic, stickers and words. 67 coloring pages (unicorns, Christmas, planes, animals and more), 12 hands-on art lessons, and a gallery that saves everything. Works offline.",
    controls: "Pick a tool and draw. Two fingers to zoom",
    url: "games/art-studio/",
    shelf: "kids", icon: "palette", color: "#ff4f8b", home: "lives here in playground", isNew: true
  },
  {
    id: "puzzle-park",
    title: "Puzzle Park",
    tagline: "Mazes, puzzles and brain games with Pip",
    desc: "Theo's puzzle park: mazes, jigsaws, slide puzzles, patterns, dot to dot, spot the difference, memory and shadow match. Pip the little dino talks you through every level. Works offline.",
    controls: "Tap and drag",
    url: "games/puzzle-park/",
    shelf: "kids", icon: "maze", color: "#33b5ff", home: "lives here in playground", isNew: true
  },
  {
    id: "reader-champ",
    title: "Reader Champ",
    tagline: "Read your way to the trophy",
    desc: "A reading game for growing readers. Read, earn stars and become the Reader Champ.",
    controls: "Tap to play",
    url: "https://az-build.github.io/reader-champ/",
    shelf: "kids", icon: "book", color: "#ffb21f", home: "reader-champ repo", isNew: true, sw: "sw.js"
  },
  {
    id: "letter-pop",
    title: "Letter Pop!",
    tagline: "Pop the bubbles, learn your letters",
    desc: "A bubble-popping letters, numbers and spelling game for early readers. Aim the cannon at the one the voice calls out and fill the treasure chest.",
    controls: "Slide to aim, tap to shoot",
    url: "https://az-build.github.io/letter-pop/",
    shelf: "kids", icon: "letters", color: "#ffd23f", home: "letter-pop repo", sw: "sw.js"
  },
  {
    id: "math-kingdom",
    title: "Unicorn Math Kingdom",
    tagline: "Free the five Color Crystals",
    desc: "A story-driven math game. Solve problems to win back the stolen Color Crystals and bring color home to the rainbow kingdom.",
    controls: "Tap the answers",
    url: "https://az-build.github.io/Unicorn-Math-Kingdom/",
    shelf: "kids", icon: "unicorn", color: "#c58bff", home: "Unicorn-Math-Kingdom repo", sw: "sw.js"
  },
  {
    id: "story-time",
    title: "Unicorn Story Time",
    tagline: "Choose-your-own-adventure",
    desc: "Three branching chapters with riddles, number puzzles and a glossary that fills itself in as you tap glowing words.",
    controls: "Read, choose, tap any glowing word",
    url: "https://az-build.github.io/Unicorn-Story-Time/",
    shelf: "kids", icon: "book", color: "#ff9ccf", home: "Unicorn-Story-Time repo", sw: "sw.js"
  },
  {
    id: "speech",
    title: "Speech Adventure",
    tagline: "Say the words, outrun the T-Rex",
    desc: "A T-Rex chase that turns speech practice words into play. Say each word out loud to keep running.",
    controls: "Say the word on screen",
    url: "https://az-build.github.io/theo-speech/",
    shelf: "kids", icon: "speech", color: "#ff8a3d", home: "theo-speech repo", sw: "service-worker.js"
  },
  {
    id: "dodo",
    title: "Save the Dodo",
    tagline: "You can't control him. You can only try.",
    desc: "A run-based survival comedy. Nudge a magnificently stupid dodo, keep Doda on the last egg, and stay out of the T-rex's sight until sunset.",
    controls: "Drag anywhere to nudge him",
    url: "https://az-build.github.io/Save-the-Dodo/",
    shelf: "arcade", icon: "dodo", color: "#7ddc6a", home: "Save-the-Dodo repo", sw: "sw.js", grownup: true
  },
  {
    id: "towerz",
    title: "Towerz",
    tagline: "Hold the island against skeleton raids",
    desc: "A cozy toy-diorama city defense. Build walls, archer and catapult towers, and moats that flood when they reach the sea. Survive 12 waves and your town grows; lose the castle and it's over.",
    controls: "Tap to build, drag to move the view",
    url: "games/towerz/",
    shelf: "lab", icon: "spark", color: "#e0b04a", home: "lives here in playground", isNew: true, grownup: true
  },
  {
    id: "terraffic",
    title: "Terraffic",
    tagline: "Keep a growing town moving",
    desc: "A little 3D island town that grows on its own. Paint streets, avenues, one-ways and tunnels, pick stop signs, lights or roundabouts, and beat rush hour. Save as many cities as you like.",
    controls: "Drag to paint roads, two fingers to move the view",
    url: "games/terraffic/",
    shelf: "lab", icon: "traffic", color: "#3fd58a", home: "lives here in playground", isNew: true, grownup: true
  },
  {
    id: "puck-puck",
    title: "Puck Puck",
    tagline: "One heavy puck. Bots or a friend.",
    desc: "Neon rink hockey from 1 v 1 to 4 v 4. Drive one or two skaters against the bots, or lay the phone flat and play a friend. Swipe through the puck to shoot, ease into it to carry.",
    controls: "Thumb just below your skater, swipe to shoot",
    url: "games/puck-puck/",
    shelf: "lab", icon: "puck", color: "#ff3fb4", home: "lives here in playground"
  },
  {
    id: "bouncer",
    title: "Bouncer",
    tagline: "Side-scroller between two platforms",
    desc: "Steer two thumb-locked platforms and keep a chrome orb bouncing through blades, gold and gravity flips. Every sector changes the rules. Part of Bounce Lab.",
    controls: "Drag up and down to move the platforms",
    url: "https://az-build.github.io/bounce-lab/games/bouncer/",
    shelf: "arcade", icon: "bouncer", color: "#5ef2ff", home: "bounce-lab repo", sw: "../../sw.js",
    extras: [{ title: "Bounce Lab lobby", url: "https://az-build.github.io/bounce-lab/" }]
  },
  {
    id: "smashball",
    title: "Smashball",
    tagline: "1v1 arena striker",
    desc: "Run your striker at a heavy ball, smash it past the bot and guard your own goal. 2-minute matches. Part of Bounce Lab.",
    controls: "Drag to run (up = toward the ball), tap to jump + smash",
    url: "https://az-build.github.io/bounce-lab/games/smashball/",
    shelf: "arcade", icon: "smashball", color: "#ff9a3c", home: "bounce-lab repo", sw: "../../sw.js",
    extras: [{ title: "Bounce Lab lobby", url: "https://az-build.github.io/bounce-lab/" }]
  },
  {
    id: "ascent",
    title: "Ascent",
    tagline: "Vertical neon climber",
    desc: "Move a curved pad to bounce orbs up through falling obstacles. Grab power-ups, juggle multi-orb, and bank a clutch save for when your last orb slips. Part of Bounce Lab.",
    controls: "Drag anywhere to move the pad",
    url: "https://az-build.github.io/bounce-lab/games/ascent/",
    shelf: "arcade", icon: "ascent", color: "#ff4fd8", home: "bounce-lab repo", sw: "../../sw.js",
    extras: [{ title: "Bounce Lab lobby", url: "https://az-build.github.io/bounce-lab/" }]
  },
  {
    id: "summit",
    title: "Summit",
    tagline: "Punch one boulder to the summit",
    desc: "Sisyphus has one boulder and a chain of mountains. Punch it up to the temple on each summit at sunrise, dodge Zeus's lightning, and pay Charon if you lose it. Part of Bounce Lab.",
    controls: "Hold to wind up, slide to steer, let go to punch",
    url: "https://az-build.github.io/bounce-lab/games/summit/",
    shelf: "arcade", icon: "summit", color: "#ff5226", home: "bounce-lab repo", sw: "../../sw.js",
    extras: [{ title: "Bounce Lab lobby", url: "https://az-build.github.io/bounce-lab/" }]
  },
  {
    id: "zunex",
    title: "Zunex Waves",
    tagline: "Twin-stick survival aboard Halcyon-9",
    desc: "Hold out against waves of Zunex on a derelict research ship. Grab drops, hit speed pads and shoot red barrels into the pack.",
    controls: "Left thumb moves, right thumb aims and fires",
    url: "https://az-build.github.io/zunex-waves/",
    shelf: "arcade", icon: "zunex", color: "#8bff5a", home: "zunex-waves repo", sw: "sw.js", grownup: true
  },
  {
    id: "arcblade",
    title: "Arcblade",
    tagline: "Energy-blade corridor run",
    desc: "Guide your blade down a starship corridor. Red aim lines show where each shot is going: block the ones that will hit and slash what's in your way.",
    controls: "Two thumbs on the hilt, or one-thumb pivot aim",
    url: "games/arcblade/",
    shelf: "lab", icon: "blade", color: "#36e8ff", home: "lives here in playground", grownup: true
  },
  {
    id: "orbit",
    title: "ORBit",
    tagline: "Gravity sandbox",
    desc: "Launch planets into orbit around a hungry sun. Stable blue orbits score, perfect circles score ten times more, and every planet it eats pushes it closer to becoming a black hole.",
    controls: "Pull the launcher and release. Hold anywhere for a gravity well",
    url: "https://az-build.github.io/zen-drift/ORBit.html",
    shelf: "arcade", icon: "orbit", color: "#ffaa33", home: "zen-drift repo", sw: "sw.js"
  },
  {
    id: "speeder",
    title: "Speeder",
    tagline: "Left. Right. No brakes.",
    desc: "A one-thumb neon hover racer. Race through five worlds, drive through gates to steal their power, and chase down the boss.",
    controls: "Drag to steer. Your guns fire on their own",
    url: "https://speeder-game.com/",
    shelf: "arcade", icon: "speeder", color: "#ff4fd8", home: "speeder repo", online: true
  }
];
