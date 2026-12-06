/* =====================================================================
   PLAYGROUND — GAME MANIFEST
   Every crate in the loading bay is one entry below.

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
     icon      hologram drawing: orbit, dodo, speeder, zunex, bounce,
               puck, blade, letters, unicorn, book, speech, spark
     color     accent color (hex)
     home      where the code lives (shown small on the crate)
     extras    optional list of {title, url} shown as small buttons
     hidden    true to keep it off the page without deleting it
   ===================================================================== */
window.PLAYGROUND_GAMES = [
  {
    id: "orbit",
    title: "ORBit",
    tagline: "Gravity sandbox",
    desc: "Launch planets into orbit around a hungry sun. Stable blue orbits score, perfect circles score ten times more, and every planet it eats pushes it closer to becoming a black hole.",
    controls: "Pull the launcher and release. Hold anywhere for a gravity well",
    url: "https://az-build.github.io/zen-drift/ORBit.html",
    shelf: "arcade", icon: "orbit", color: "#ffaa33", home: "zen-drift repo"
  },
  {
    id: "dodo",
    title: "Save the Dodo",
    tagline: "You can't control him. You can only try.",
    desc: "A run-based survival comedy. Nudge a magnificently stupid dodo, keep Doda on the last egg, and stay out of the T-rex's sight until sunset.",
    controls: "Drag anywhere to nudge him",
    url: "https://az-build.github.io/Save-the-Dodo/",
    shelf: "arcade", icon: "dodo", color: "#7ddc6a", home: "Save-the-Dodo repo"
  },
  {
    id: "speeder",
    title: "Speeder",
    tagline: "Left. Right. No brakes.",
    desc: "A one-thumb neon hover racer. Race through five worlds, drive through gates to steal their power, and chase down the boss.",
    controls: "Drag to steer. Your guns fire on their own",
    url: "https://speeder-game.com/",
    shelf: "arcade", icon: "speeder", color: "#ff4fd8", home: "speeder repo"
  },
  {
    id: "zunex",
    title: "Zunex Waves",
    tagline: "Twin-stick survival aboard Halcyon-9",
    desc: "Hold out against waves of Zunex on a derelict research ship. Grab drops, hit speed pads and shoot red barrels into the pack.",
    controls: "Left thumb moves, right thumb aims and fires",
    url: "https://az-build.github.io/zunex-waves/",
    shelf: "arcade", icon: "zunex", color: "#8bff5a", home: "zunex-waves repo"
  },
  {
    id: "arcblade",
    title: "Arcblade",
    tagline: "Energy-blade corridor run",
    desc: "Guide your blade down a starship corridor. Red aim lines show where each shot is going: block the ones that will hit and slash what's in your way.",
    controls: "Two thumbs on the hilt, or one-thumb pivot aim",
    url: "games/arcblade/",
    shelf: "lab", icon: "blade", color: "#36e8ff", home: "lives here in playground"
  },
  {
    id: "puck-puck",
    title: "Puck Puck",
    tagline: "Two thumbs. Two skaters. One heavy puck.",
    desc: "Neon rink hockey against the bots. Each thumb drives a skater; swipe through the puck to shoot, ease into it to carry.",
    controls: "One thumb per skater, swipe to shoot",
    url: "games/puck-puck/",
    shelf: "lab", icon: "puck", color: "#ff3fb4", home: "lives here in playground"
  },
  {
    id: "bounce-lab",
    title: "Bounce Lab",
    tagline: "A neon arcade of one-finger ball games",
    desc: "Four physics ball games under one roof, each with its own version history. Jump straight into one, or open the lab.",
    controls: "One finger. Each game teaches you in seconds",
    url: "https://az-build.github.io/bounce-lab/",
    shelf: "arcade", icon: "bounce", color: "#5ef2ff", home: "bounce-lab repo",
    extras: [
      { title: "Bouncer", url: "https://az-build.github.io/bounce-lab/games/bouncer/" },
      { title: "Smashball", url: "https://az-build.github.io/bounce-lab/games/smashball/" },
      { title: "Ascent", url: "https://az-build.github.io/bounce-lab/games/ascent/" },
      { title: "Summit", url: "https://az-build.github.io/bounce-lab/games/summit/" }
    ]
  },
  {
    id: "letter-pop",
    title: "Letter Pop!",
    tagline: "Pop the bubbles, learn your letters",
    desc: "A bubble-popping letters, numbers and spelling game for early readers. Aim the cannon at the one the voice calls out and fill the treasure chest.",
    controls: "Slide to aim, tap to shoot",
    url: "https://az-build.github.io/letter-pop/",
    shelf: "kids", icon: "letters", color: "#ffd23f", home: "letter-pop repo"
  },
  {
    id: "math-kingdom",
    title: "Unicorn Math Kingdom",
    tagline: "Free the five Color Crystals",
    desc: "A story-driven math game. Solve problems to win back the stolen Color Crystals and bring color home to the rainbow kingdom.",
    controls: "Tap the answers",
    url: "https://az-build.github.io/Unicorn-Math-Kingdom/",
    shelf: "kids", icon: "unicorn", color: "#c58bff", home: "Unicorn-Math-Kingdom repo"
  },
  {
    id: "story-time",
    title: "Unicorn Story Time",
    tagline: "Choose-your-own-adventure",
    desc: "Three branching chapters with riddles, number puzzles and a glossary that fills itself in as you tap glowing words.",
    controls: "Read, choose, tap any glowing word",
    url: "https://az-build.github.io/Unicorn-Story-Time/",
    shelf: "kids", icon: "book", color: "#ff9ccf", home: "Unicorn-Story-Time repo"
  },
  {
    id: "speech",
    title: "Speech Adventure",
    tagline: "Say the words, outrun the T-Rex",
    desc: "A T-Rex chase that turns speech practice words into play. Say each word out loud to keep running.",
    controls: "Say the word on screen",
    url: "https://az-build.github.io/theo-speech/",
    shelf: "kids", icon: "speech", color: "#ff8a3d", home: "theo-speech repo"
  }
];
