/* PLAYGROUND: a message from Dad.
   When the kids open the Playground, a little envelope buddy hops in: "Dad sent you a message!"
   Tapping it (the tap also lets the browser talk) opens today's joke or fun fact, read out loud
   with the device's own voice, and it ALWAYS ends with "Love you and miss you! Dad".
   Dad's own voice notes come first: put a recording in dad/voice/ named 1.m4a, 2.m4a, 3.m4a...
   (mp3 works too). A note the kids haven't heard yet plays instead of the joke; after that
   there's a "Dad's voice" button to hear them again. Shown once each time the app is opened
   (not again when coming back from a game). The heart button at the top opens it any time.
   Add ?dad to the address to see it again while testing. */
(() => {
"use strict";
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const sess = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- what Dad says (add more any time: keep jokes as [question, answer]) ---------- */
const JOKES = [
  ["Why did the cookie go to the doctor?", "Because it felt crummy!"],
  ["What do you call a dinosaur that is sleeping?", "A dino-snore!"],
  ["Why can't you give Elsa a balloon?", "Because she will let it go!"],
  ["What do you call a fish with no eyes?", "A fsh!"],
  ["Why did the banana go to the doctor?", "It wasn't peeling well!"],
  ["What do you call a cow with no legs?", "Ground beef!"],
  ["Why do bees have sticky hair?", "Because they use honeycombs!"],
  ["What do you call a bear with no teeth?", "A gummy bear!"],
  ["Why did the teddy bear say no to dessert?", "Because she was already stuffed!"],
  ["What has ears but cannot hear?", "A cornfield!"],
  ["Why did the math book look so sad?", "Because it had too many problems!"],
  ["What do you call a sleeping bull?", "A bulldozer!"],
  ["How do you make an octopus laugh?", "With ten-tickles!"],
  ["What did the ocean say to the beach?", "Nothing. It just waved!"],
  ["Why are fish so smart?", "Because they live in schools!"],
  ["What do you call a pig that does karate?", "A pork chop!"],
  ["Why did the cow cross the road?", "To get to the udder side!"],
  ["What do elves learn in school?", "The elf-abet!"],
  ["What kind of tree fits in your hand?", "A palm tree!"],
  ["Why did the golfer bring two pairs of pants?", "In case he got a hole in one!"],
  ["What do you call a duck that gets all A's?", "A wise quacker!"],
  ["What's orange and sounds like a parrot?", "A carrot!"],
  ["Why don't eggs tell jokes?", "They would crack each other up!"],
  ["What do you call a train that sneezes?", "Achoo-choo train!"],
  ["What did one plate say to the other plate?", "Dinner is on me!"],
  ["Why was the broom late for school?", "It over-swept!"],
  ["What do you call a snowman in the summer?", "A puddle!"],
  ["What kind of music do balloons hate?", "Pop music!"],
  ["Why did the kid bring a ladder to school?", "Because she wanted to go to high school!"],
  ["What do you get when you cross a vampire and a snowman?", "Frostbite!"],
  ["What animal is always at a baseball game?", "A bat!"],
  ["Why did the tomato turn red?", "Because it saw the salad dressing!"],
  ["What do you call a dog magician?", "A labracadabrador!"],
  ["How does a penguin build its house?", "Igloos it together!"],
  ["What's a cat's favorite color?", "Purr-ple!"],
  ["Why can't a nose be twelve inches long?", "Because then it would be a foot!"],
  ["What do you call a sheep with no legs?", "A cloud!"],
  ["What did the left eye say to the right eye?", "Between you and me, something smells!"],
  ["Why do cows wear bells?", "Because their horns don't work!"],
  ["What did the big flower say to the little flower?", "Hi, bud!"]
];
const FACTS = [
  "Octopuses have three hearts, and their blood is blue!",
  "A group of flamingos is called a flamboyance.",
  "Sloths can hold their breath longer than dolphins. Up to forty minutes!",
  "Brazil has the biggest rainforest in the whole world: the Amazon!",
  "Honey never goes bad. People found honey in ancient Egypt that was still good to eat.",
  "A baby kangaroo is called a joey, and it is as small as a jelly bean when it is born.",
  "Cows have best friends, and they get sad when they are apart. Just like me and you!",
  "Butterflies taste with their feet!",
  "A day on Venus is longer than a whole year on Venus.",
  "Sea otters hold hands when they sleep so they don't float away.",
  "The heart of a blue whale is as big as a small car.",
  "Bananas are berries, but strawberries are not!",
  "Elephants can't jump. Not even a tiny bit.",
  "Penguins give pebbles to the penguin they love.",
  "Your nose can remember about fifty thousand different smells.",
  "A snail can sleep for three whole years!",
  "There are more stars in space than grains of sand on all the beaches on Earth.",
  "Toucans live in Brazil, and their giant beak is very light, like a sponge inside.",
  "Hummingbirds are the only birds that can fly backwards.",
  "Cats sleep for about two thirds of their whole life.",
  "The Moon is slowly moving away from the Earth, about as fast as your fingernails grow.",
  "Giraffes have the same number of neck bones as you do: seven!",
  "A rainbow is really a full circle. We only see half of it from the ground.",
  "Ants never sleep the way we do. They take tiny naps all day long.",
  "Capybaras live in Brazil, and they are the biggest rodents in the world. Like a giant guinea pig!",
  "Dolphins give each other names, using special whistles.",
  "A bolt of lightning is five times hotter than the surface of the Sun.",
  "Koalas sleep up to twenty hours a day.",
  "Your bones are stronger than steel, for their size.",
  "Frogs drink water through their skin. No cups needed!",
  "The Eiffel Tower grows a little taller in the summer, because the heat makes the metal stretch.",
  "A shrimp's heart is in its head.",
  "Owls can turn their heads almost all the way around!",
  "There is a pink river dolphin that lives in the Amazon river in Brazil.",
  "Polar bears have black skin under their white fur.",
  "Starfish don't have a brain, and they don't have blood either.",
  "Some turtles can breathe through their bottoms!",
  "Saturn would float in a bathtub, if you could find a bathtub big enough.",
  "A cloud can weigh as much as a hundred elephants.",
  "Every snowflake has six sides."
];
// alternate joke, fact, joke, fact... a new one every time
const ITEMS = [];
for (let i = 0; i < Math.max(JOKES.length, FACTS.length); i++) {
  if (JOKES[i]) ITEMS.push({ kind: "joke", q: JOKES[i][0], a: JOKES[i][1] });
  if (FACTS[i]) ITEMS.push({ kind: "fact", q: FACTS[i] });
}
const HELLOS = ["Hi kids! Dad here.", "Hello my favorite kids!", "Hey there, buddies!", "Hi! It's Dad!", "Guess who? It's Dad!", "Good morning, or good night, from Dad!"];
const JOKE_INTROS = ["I have a joke for you.", "Ready for a silly joke?", "Here's a funny one.", "This one is really silly."];
const FACT_INTROS = ["Did you know?", "Here's a cool fact.", "Get ready to say wow!", "Fun fact time!"];
const LOVE = "Love you and miss you!";
const pick = a => a[Math.floor(Math.random() * a.length)];

/* ---------- Dad's own voice notes: dad/voice/1.m4a, 2.m4a ... (found automatically) ---------- */
const EXTS = ["m4a", "mp3", "aac", "wav", "ogg", "webm", "mp4"];
const VOICE_DIR = new URL("dad/voice/", document.currentScript ? document.currentScript.src : location.href);
let notes = JSON.parse(store.get("pg-dad-notes") || "[]"); // last known list (works with no internet)
const heard = new Set(JSON.parse(store.get("pg-dad-heard") || "[]"));
let netErr = false;
const exists = u => fetch(u, { method: "HEAD", cache: "no-store" }).then(r => r.ok, () => { netErr = true; return false; });
async function findNotes() {
  if (!navigator.onLine) return notes;
  const found = []; let misses = 0;
  for (let n = 1; n <= 60 && misses < 2; n++) {
    const hits = await Promise.all(EXTS.map(x => exists(new URL(n + "." + x, VOICE_DIR).href).then(ok => ok && n + "." + x)));
    const f = hits.find(Boolean);
    if (f) { found.push(f); misses = 0; } else misses++;
  }
  if (netErr) return notes; // no internet right now: keep the list we already know
  notes = found; store.set("pg-dad-notes", JSON.stringify(found));
  found.forEach(f => fetch(new URL(f, VOICE_DIR).href).catch(() => {})); // the Playground's offline saver keeps a copy
  return found;
}
const notesReady = findNotes().catch(() => notes);

/* ---------- the device's voice ---------- */
const hasTTS = "speechSynthesis" in window;
let VOICE = null;
function pickVoice() {
  const vs = speechSynthesis.getVoices();
  VOICE = vs.find(v => /en[-_]US/i.test(v.lang) && v.localService) || vs.find(v => /en[-_]US/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
}
if (hasTTS) { pickVoice(); speechSynthesis.addEventListener ? speechSynthesis.addEventListener("voiceschanged", pickVoice) : (speechSynthesis.onvoiceschanged = pickVoice); }
let run = 0; // bumps when the message is closed or restarted, so old steps stop
let spoke = false; const keep = []; // keep utterances referenced (Chrome drops "end" if they get garbage collected)
/* iPhones/iPads only let a page talk if it starts talking right inside a tap. The message waits a moment
   (looking for Dad's voice notes) before the first words, so the tap itself says a silent word first. */
const SILENT = "data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==";
const player = new Audio(); // one player, woken up by the tap so Dad's voice notes may play on iPhones too
function unlock() {
  try { player.src = SILENT; const p = player.play(); p && p.catch(() => {}); } catch (e) {}
  if (!hasTTS) return;
  try {
    speechSynthesis.resume();
    const u = new SpeechSynthesisUtterance(" "); u.volume = 0; u.lang = "en-US";
    keep.push(u); speechSynthesis.speak(u);
  } catch (e) {}
}
function say(text, my) {
  return new Promise(res => {
    if (my !== run) return res();
    // fallback timer: some tablets never fire "end"
    const t = setTimeout(res, 1500 + text.length * 80);
    if (!hasTTS) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      if (VOICE) u.voice = VOICE;
      u.lang = VOICE ? VOICE.lang : "en-US"; u.rate = .92; u.pitch = 1.05; u.volume = 1;
      u.onend = u.onerror = () => { clearTimeout(t); setTimeout(res, 250); };
      keep.push(u); if (keep.length > 30) keep.splice(0, 10);
      spoke = true;
      speechSynthesis.resume(); // Chrome sometimes leaves speech stuck "paused"
      speechSynthesis.speak(u);
    } catch (e) {}
  });
}
const wait = (ms, my) => new Promise(r => setTimeout(r, my === run ? ms : 0));
// stop talking, but never cancel the silent unlock word before the first real line
const hush = () => { run++; try { if (hasTTS && spoke && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel(); } catch (e) {} if (audio) { audio.onended = audio.onerror = null; audio.pause(); audio = null; } };
let audio = null;

/* little sounds (same mute switch as the Playground's sounds) */
let AC = null;
function tone(f, d, type = "sine", vol = .1, slide = 1, delay = 0) {
  if (store.get("pg-mute") === "1") return;
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === "suspended") AC.resume();
    const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(f * slide, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .03);
  } catch (e) {}
}
const drum = () => { for (let i = 0; i < 9; i++) tone(140 + Math.random() * 30, .05, "triangle", .07, 1, i * .07); };
const badumTss = () => { tone(180, .12, "sine", .16, .6); tone(150, .12, "sine", .16, .6, .16); tone(5000, .3, "sawtooth", .025, 1.3, .34); };
const wow = () => [660, 880, 1320].forEach((f, i) => tone(f, .16, "triangle", .08, 1.05, i * .09));
const love = () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .3, "sine", .07, 1, i * .1));

/* ---------- look ---------- */
const css = `
#dad{position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(14,6,36,.62);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);font-family:var(--f,"Nunito",system-ui,sans-serif);color:#2a1650}
#dad.open{display:flex}
#dad .x{all:unset;cursor:pointer;position:absolute;top:calc(env(safe-area-inset-top,0px) + 12px);right:14px;width:48px;height:48px;border-radius:50%;background:rgba(255,255,255,.16);display:grid;place-items:center}
#dad .x svg{width:22px;height:22px}
#dad .stage{position:relative;width:min(560px,100%);max-height:100%;display:flex;flex-direction:column;align-items:center;text-align:center}
#dad .buddy{width:min(230px,52vw,34dvh);overflow:visible;filter:drop-shadow(0 10px 18px rgba(0,0,0,.35))}
#dad .buddy .flap{transform-box:fill-box;transform-origin:50% 0;transition:transform .45s cubic-bezier(.3,1.5,.5,1)}
#dad.opened .buddy .flap{transform:scaleY(-1)}
#dad .letterIn{transform-box:fill-box;transition:transform .5s .2s cubic-bezier(.3,1.4,.5,1)}
#dad.opened .letterIn{transform:translateY(-34px)}
#dad .lids{transform-box:fill-box;transform-origin:center;animation:dblink 3.6s infinite}
@keyframes dblink{0%,46%,52%,100%{transform:scaleY(1)}49%{transform:scaleY(.1)}}
#dad .hop{animation:dhop 1.1s ease-in-out infinite}
@keyframes dhop{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-14px) rotate(3deg)}}
#dad .laugh{animation:dlaugh .18s linear 8}
@keyframes dlaugh{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg) translateY(-4px)}}
#dad .wow{animation:dwow .7s cubic-bezier(.3,1.6,.5,1)}
@keyframes dwow{40%{transform:scale(1.18) translateY(-10px)}}
#dad .hi{animation:dhi .6s cubic-bezier(.3,1.6,.5,1)}
@keyframes dhi{from{transform:translateY(60vh) rotate(25deg)}}
#dad .big{font:400 clamp(28px,7.5vw,44px)/1.05 var(--title,"Lilita One",system-ui);color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.25);margin-top:10px}
#dad .open-btn{all:unset;cursor:pointer;margin-top:18px;height:64px;padding:0 34px;border-radius:999px;font:400 28px/64px var(--title,"Lilita One",system-ui);color:#fff;background:linear-gradient(180deg,#ff6fb5,#ff2d8a);box-shadow:0 6px 0 #b0105a,0 14px 30px rgba(0,0,0,.35);animation:dpulse 1.3s ease-in-out infinite}
#dad .open-btn:active{transform:translateY(4px);box-shadow:0 2px 0 #b0105a}
@keyframes dpulse{50%{transform:scale(1.07)}}
#dad .paper{position:relative;width:100%;margin-top:-6px;background:#fffdf6;border-radius:26px;padding:22px 20px 18px;box-shadow:0 8px 0 #e8d9b8,0 24px 50px rgba(0,0,0,.4);background-image:repeating-linear-gradient(transparent 0 33px,#e9f0ff 33px 35px);animation:dpaper .5s cubic-bezier(.3,1.4,.5,1)}
@keyframes dpaper{from{transform:translateY(40px) scale(.9);opacity:0}}
#dad .tag{display:inline-block;font:900 14px/1 var(--f,"Nunito",system-ui,sans-serif);letter-spacing:.06em;text-transform:uppercase;padding:8px 14px;border-radius:999px;background:#ffe3f1;color:#c0186c}
#dad .tag.fact{background:#dff4ff;color:#0b6fa8}#dad .tag.voice{background:#e6ffe0;color:#257a1d}
#dad .line{font:800 clamp(20px,5.4vw,28px)/1.25 var(--f,"Nunito",system-ui,sans-serif);margin-top:12px;transition:opacity .3s,transform .3s}
#dad .line.now{color:#7a2bd6}
#dad .ans{font:400 clamp(28px,7.5vw,40px)/1.1 var(--title,"Lilita One",system-ui);color:#ff2d8a;margin-top:14px;min-height:1.1em}
#dad .ans.pop{animation:dpop .5s cubic-bezier(.3,1.7,.5,1)}
@keyframes dpop{from{transform:scale(.3) rotate(-8deg);opacity:0}}
#dad .dots span{display:inline-block;animation:ddot .5s ease-in-out infinite alternate}
#dad .dots span:nth-child(2){animation-delay:.15s}#dad .dots span:nth-child(3){animation-delay:.3s}
@keyframes ddot{to{transform:translateY(-8px)}}
#dad .love{margin-top:16px;font:400 clamp(26px,7vw,38px)/1.1 var(--title,"Lilita One",system-ui);color:#e0115f;opacity:0;transform:scale(.6);transition:opacity .4s,transform .6s cubic-bezier(.3,1.6,.5,1)}
#dad .love.on{opacity:1;transform:none}
#dad .love small{display:block;font:900 clamp(18px,5vw,24px)/1.2 var(--f,"Nunito",system-ui,sans-serif);color:#2a1650;margin-top:6px}
#dad .wave{display:flex;gap:5px;justify-content:center;align-items:center;height:56px;margin-top:14px}
#dad .wave i{width:8px;border-radius:4px;background:#3fb44a;animation:dwave .9s ease-in-out infinite}
@keyframes dwave{0%,100%{height:12px}50%{height:50px}}
#dad .btns{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:16px}
#dad .b{all:unset;cursor:pointer;display:flex;white-space:nowrap;align-items:center;gap:8px;height:52px;padding:0 18px;border-radius:999px;font:900 17px/1 var(--f,"Nunito",system-ui,sans-serif);background:#f1eaff;color:#2a1650;box-shadow:0 4px 0 #cbbbe8}
#dad .b:active{transform:translateY(3px);box-shadow:0 1px 0 #cbbbe8}
#dad .b svg{width:22px;height:22px}
#dad .b.go{background:linear-gradient(180deg,#7ddc6a,#3fb44a);color:#fff;box-shadow:0 4px 0 #2a7a32}
#dad .b.dv{background:#e6ffe0;color:#257a1d;box-shadow:0 4px 0 #a9dca0}
#dad .hearts{position:absolute;inset:0;pointer-events:none;overflow:visible}
#dad .hearts b{position:absolute;bottom:20%;font-size:28px;animation:dheart 2.6s ease-out forwards}
@keyframes dheart{0%{transform:translate(0,0) scale(.4);opacity:0}15%{opacity:1}100%{transform:translate(var(--dx),-70vh) scale(1.2) rotate(var(--r));opacity:0}}
@media (max-height:560px){#dad .buddy{width:110px}#dad .paper{padding:14px 14px 12px}#dad .btns{margin-top:10px}#dad .b{height:44px}}
.pill.dadbtn{background:rgba(255,79,163,.28);box-shadow:inset 0 0 0 2px #ff7cc0}
.pill.dadbtn svg{fill:#ff7cc0}
@media (prefers-reduced-motion:reduce){#dad *{animation:none!important}}
`;
const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

// the envelope buddy (original drawing): body, flap, heart seal, googly eyes, a grin, little feet
const BUDDY = `<svg class="buddy" viewBox="0 0 200 170" aria-hidden="true"><g class="body">
  <g class="letterIn"><rect x="38" y="24" width="124" height="90" rx="8" fill="#fffdf6" stroke="#2a1650" stroke-width="5"/><path d="M58 46h84M58 62h70" stroke="#c9b8ef" stroke-width="5" stroke-linecap="round"/><path d="M100 98c-9-8-16-12-16-19a8 8 0 0116-3 8 8 0 0116 3c0 7-7 11-16 19z" fill="#ff2d8a"/></g>
  <rect x="20" y="52" width="160" height="100" rx="14" fill="#ff9ccf" stroke="#2a1650" stroke-width="6"/>
  <path d="M24 146l62-46M176 146l-62-46" stroke="#e86aa9" stroke-width="5" stroke-linecap="round"/>
  <path class="flap" d="M22 58q0-6 7-6h142q7 0 7 6l-68 50q-10 7-20 0z" fill="#ffb6dc" stroke="#2a1650" stroke-width="6" stroke-linejoin="round"/>
  <g class="lids"><circle cx="72" cy="112" r="15" fill="#fff" stroke="#2a1650" stroke-width="4"/><circle cx="128" cy="112" r="15" fill="#fff" stroke="#2a1650" stroke-width="4"/><circle cx="76" cy="115" r="7" fill="#2a1650"/><circle cx="124" cy="115" r="7" fill="#2a1650"/><circle cx="79" cy="112" r="2.4" fill="#fff"/><circle cx="127" cy="112" r="2.4" fill="#fff"/></g>
  <path d="M86 134q14 12 28 0" fill="#7a1040" stroke="#2a1650" stroke-width="4" stroke-linecap="round"/>
  <circle cx="52" cy="132" r="7" fill="#ff6fb0" opacity=".6"/><circle cx="148" cy="132" r="7" fill="#ff6fb0" opacity=".6"/>
  <path d="M70 152v10h-12M130 152v10h12" fill="none" stroke="#2a1650" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
</g></svg>`;
const ICON = {
  heart: '<svg viewBox="0 0 24 24"><path d="M12 21C5 15.5 2 12.5 2 8.5A5 5 0 0112 6a5 5 0 0110 2.5c0 4-3 7-10 12.5z"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  again: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.1 1.2 6L12 16.5 6.6 19.4l1.2-6-4.5-4.1 6.1-.7z"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4v16l14-8z"/></svg>'
};

const root = document.createElement("div");
root.id = "dad"; root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", "A message from Dad");
document.body.appendChild(root);
const $ = s => root.querySelector(s);

function hearts(n = 14) {
  if (reduce) return;
  const box = $(".hearts"); if (!box) return;
  const cols = ["❤️", "💖", "💗", "💕", "💜"];
  for (let i = 0; i < n; i++) {
    const h = document.createElement("b");
    h.textContent = cols[i % cols.length];
    h.style.left = (10 + Math.random() * 80) + "%";
    h.style.setProperty("--dx", ((Math.random() - .5) * 160).toFixed(0) + "px");
    h.style.setProperty("--r", ((Math.random() - .5) * 60).toFixed(0) + "deg");
    h.style.animationDelay = (i * .09).toFixed(2) + "s";
    box.appendChild(h); setTimeout(() => h.remove(), 3200 + i * 90);
  }
}
const react = cls => { const b = $(".buddy .body"); if (!b) return; b.classList.remove("laugh", "wow", "hop"); void b.getBoundingClientRect(); b.classList.add(cls); };

/* step 1: the envelope buddy hops in */
function show() {
  hush();
  root.className = "open";
  root.innerHTML = `<button class="x" aria-label="Close">${ICON.x}</button>
    <div class="stage"><div class="hi">${BUDDY}</div>
    <div class="big">Dad sent you a message!</div>
    <button class="open-btn">Open it!</button></div>`;
  $(".buddy .body").classList.add("hop");
  $(".x").onclick = close;
  $(".open-btn").onclick = $(".buddy").onclick = () => { unlock(); openIt(); };
  tone(880, .12, "sine", .08, 1.5); tone(1320, .14, "sine", .07, 1.3, .12);
}

/* step 2: open it. Dad's newest unheard voice note first, else the next joke or fact */
async function openIt(force) {
  hush(); const my = run;
  const list = await Promise.race([notesReady, new Promise(r => setTimeout(() => r(notes), 1500))]);
  if (my !== run) return;
  const fresh = list.filter(f => !heard.has(f));
  if (force === "voice" || (!force && fresh.length)) return playNote(force === "voice" ? pick(list) : fresh[fresh.length - 1], list);
  const n = +(store.get("pg-dad-n") || 0); store.set("pg-dad-n", n + 1);
  playItem(ITEMS[n % ITEMS.length], list);
}

function frame(tagCls, tagText, inner, list) {
  root.className = "open opened";
  root.innerHTML = `<button class="x" aria-label="Close">${ICON.x}</button>
    <div class="stage"><div class="hearts"></div>${BUDDY}
    <div class="paper"><span class="tag ${tagCls}">${tagText}</span>${inner}
      <div class="love" aria-live="polite">${LOVE}<small>Dad ❤️</small></div>
      <div class="btns">
        <button class="b" data-a="again">${ICON.again}Again</button>
        <button class="b" data-a="next">${ICON.next}Another one!</button>
        ${list.length ? `<button class="b dv" data-a="voice">${ICON.mic}Dad's voice</button>` : ""}
        <button class="b go" data-a="close">${ICON.play}Let's play!</button>
      </div></div></div>`;
  $(".x").onclick = close;
}

async function playItem(it, list) {
  hush(); const my = run;
  const joke = it.kind === "joke";
  const hello = pick(HELLOS), intro = joke ? pick(JOKE_INTROS) : pick(FACT_INTROS);
  frame(joke ? "" : "fact", joke ? "😂 A joke from Dad" : "🤓 Fun fact from Dad",
    `<div class="line q">${it.q}</div>${joke ? '<div class="ans"></div>' : ""}`, list);
  root.querySelector('[data-a="again"]').onclick = () => playItem(it, list);
  root.querySelector('[data-a="next"]').onclick = () => openIt("next");
  wire(list);
  const q = $(".q"); q.classList.add("now");
  await say(hello + " " + intro, my);
  await say(it.q, my);
  q.classList.remove("now");
  if (joke) {
    const a = $(".ans");
    if (my !== run) return;
    a.innerHTML = '<span class="dots"><span>.</span><span>.</span><span>.</span></span>'; drum();
    await wait(1500, my); if (my !== run) return;
    a.textContent = it.a; a.classList.add("pop"); react("laugh");
    await say(it.a, my); if (my !== run) return;
    badumTss(); await wait(700, my);
  } else { react("wow"); wow(); await wait(500, my); }
  if (my !== run) return;
  $(".love").classList.add("on"); hearts(); love(); react("hop");
  await say(LOVE + " Love, Dad.", my);
}

function playNote(file, list) {
  hush(); const my = run;
  frame("voice", "🎙️ Dad's voice", `<div class="line">Listen! A message from Dad.</div><div class="wave">${Array.from({ length: 9 }, (_, k) => `<i style="animation-delay:-${(k * .23 % .9).toFixed(2)}s"></i>`).join("")}</div>`, list);
  root.querySelector('[data-a="again"]').onclick = () => playNote(file, list);
  root.querySelector('[data-a="next"]').onclick = () => openIt("next");
  wire(list);
  react("hop");
  const done = () => {
    if (my !== run) return;
    heard.add(file); store.set("pg-dad-heard", JSON.stringify([...heard]));
    const w = $(".wave"); if (w) w.style.opacity = ".25";
    $(".love").classList.add("on"); hearts(); love();
  };
  const url = new URL(file, VOICE_DIR).href;
  // play from a downloaded copy, so it also works on the plane once it has been heard (or saved) with internet
  audio = player;
  const a = audio;
  a.onended = done; a.onerror = () => { if (my === run) { $(".line").textContent = "Dad's voice note needs internet the first time."; done(); } };
  fetch(url).then(r => { if (!r.ok) throw 0; return r.blob(); })
    .then(b => { if (a !== audio || my !== run) return; a.src = URL.createObjectURL(b); return a.play(); })
    .catch(() => { if (a !== audio || my !== run) return; a.src = url; a.play().catch(() => {}); });
}

function wire(list) {
  const v = root.querySelector('[data-a="voice"]'); if (v) v.onclick = () => openIt("voice");
  root.querySelector('[data-a="close"]').onclick = close;
}

function close() { hush(); root.className = ""; root.innerHTML = ""; }
addEventListener("keydown", e => { if (e.key === "Escape" && root.classList.contains("open")) close(); });
addEventListener("pagehide", hush);

/* the heart button at the top of the Playground opens it any time */
const tools = document.querySelector("header .tools");
if (tools) {
  const b = document.createElement("button");
  b.className = "pill dadbtn"; b.setAttribute("aria-label", "Message from Dad");
  b.innerHTML = ICON.heart + '<span class="lbl">Dad</span>';
  b.onclick = show;
  tools.insertBefore(b, tools.firstChild);
}

/* once each time the Playground is opened (coming back from a game doesn't count) */
const force = /[?&]dad\b/.test(location.search);
if (force || !sess.get("pg-dad-seen")) { sess.set("pg-dad-seen", "1"); setTimeout(show, 450); }
window.PG_DAD = { show };
})();
