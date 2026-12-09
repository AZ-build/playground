/* =====================================================================
   PLAYGROUND — TILE ART
   One little animated scene per game, drawn in SVG (all original art).
   Keyed by game id; anything missing falls back to the game's icon key,
   then to "spark". Scenes are 200 x 140. Animation classes (a-bob, a-rise...)
   are defined in index.html and only run on the tiles near the middle.
   ===================================================================== */
(function () {
  const star = (x, y, r, fill, cls = "", st = "") => {
    let p = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
      p.push((x + Math.cos(a) * rr).toFixed(1) + "," + (y + Math.sin(a) * rr).toFixed(1));
    }
    return `<polygon class="${cls}" style="${st}" points="${p.join(" ")}" fill="${fill}"/>`;
  };
  const twinkle = (x, y, r, fill, d = 0) =>
    `<path class="a-tw" style="animation-delay:${d}s" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${fill}"/>`;
  const rays = (cx, cy, n, col, op) => {
    let s = `<g class="a-spin" style="transform-origin:${cx}px ${cy}px;transform-box:view-box">`;
    for (let i = 0; i < n; i++) s += `<path d="M${cx} ${cy}L${cx - 10} ${cy - 170}L${cx + 10} ${cy - 170}Z" transform="rotate(${i * 360 / n} ${cx} ${cy})" fill="${col}" opacity="${op}"/>`;
    return s + "</g>";
  };
  const sky = (id, a, b) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="200" height="140" fill="url(#${id})"/>`;
  const stars = (n, seed, col = "#fff") => {
    let s = "", r = seed;
    const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < n; i++) s += `<circle class="a-tw" style="animation-delay:${(-rnd() * 3).toFixed(2)}s" cx="${(rnd() * 200).toFixed(0)}" cy="${(rnd() * 140).toFixed(0)}" r="${(0.6 + rnd() * 1.2).toFixed(1)}" fill="${col}"/>`;
    return s;
  };
  const cloud = (x, y, s, d, dur = 14) =>
    `<g class="a-cloud" style="animation-delay:${d}s;animation-duration:${dur}s"><g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="16" ry="9" fill="#fff"/><ellipse cx="12" cy="-5" rx="11" ry="9" fill="#fff"/><ellipse cx="-11" cy="-3" rx="9" ry="7" fill="#fff"/></g></g>`;
  const INK = "#2a1650";

  const ART = {
    "reader-champ": () => `${sky("rc-bg", "#ffe27a", "#ff9418")}
      ${rays(100, 64, 14, "#fff", 0.22)}
      <g class="a-bob">
        <path d="M78 46h-13c0 17 9 24 20 24M122 46h13c0 17-9 24-20 24" fill="none" stroke="#9a5300" stroke-width="6" stroke-linecap="round"/>
        <path d="M74 34h52v16c0 22-11 34-26 34s-26-12-26-34z" fill="#ffd84a" stroke="#8a4b00" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M83 40v10c0 11 4 19 10 23" stroke="#fff7cf" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>
        <rect x="93" y="84" width="14" height="10" fill="#e0a018" stroke="#8a4b00" stroke-width="3"/>
        <rect x="81" y="92" width="38" height="12" rx="3" fill="#ffd84a" stroke="#8a4b00" stroke-width="3.5"/>
        ${star(100, 55, 10, "#fff")}
      </g>
      <g transform="translate(100 112)">
        <path d="M-60 0Q-30-12 0-2Q30-12 60 0V16Q30 4 0 16Q-30 4-60 16Z" fill="#fff" stroke="#8a4b00" stroke-width="3" stroke-linejoin="round"/>
        <path d="M0-2V16M-48 4q16-5 38 0M-48 9q16-5 38 0M10 4q22-5 38 0M10 9q22-5 38 0" stroke="#c9a46b" stroke-width="1.6" fill="none"/>
      </g>
      <text class="a-rise" style="animation-delay:-1s" x="34" y="150" font-family="Lilita One" font-size="20" fill="#fff">A</text>
      <text class="a-rise" style="animation-delay:-3.4s" x="160" y="150" font-family="Lilita One" font-size="18" fill="#fff">b</text>
      <text class="a-rise" style="animation-delay:-5s" x="146" y="150" font-family="Lilita One" font-size="16" fill="#fff8">c</text>
      ${twinkle(46, 30, 7, "#fff", 0)}${twinkle(158, 40, 6, "#fff", -1.2)}${twinkle(140, 18, 4, "#fff", -0.6)}`,

    "art-studio": () => `${sky("as-bg", "#ffe3f0", "#ffb3d6")}
      ${rays(100, 70, 14, "#fff", 0.25)}
      <g class="a-float" style="animation-duration:5s"><rect x="54" y="26" width="92" height="70" rx="5" fill="#fff" stroke="${INK}" stroke-width="3"/>
        <path d="M64 80c8-26 20-26 26-8s18 16 30-14" fill="none" stroke="#ff4f8b" stroke-width="6" stroke-linecap="round"/>
        <circle cx="122" cy="44" r="9" fill="#ffd23f" stroke="${INK}" stroke-width="2"/><path d="M66 92l16-18 12 10 14-12 30 20z" fill="#49d17a" opacity=".9"/></g>
      <g class="a-bob"><g transform="translate(22 86) rotate(-12)"><path d="M24 4C12 4 4 12 4 21c0 8 6 10 11 8 4-1 5 2 3 6-2 4 1 6 5 6 11 0 19-8 19-19S35 4 24 4z" fill="#ffd23f" stroke="${INK}" stroke-width="2.5"/><circle cx="14" cy="17" r="3.5" fill="#ff4f8b"/><circle cx="23" cy="11" r="3.5" fill="#7a4cff"/><circle cx="32" cy="16" r="3.5" fill="#33c3ff"/><circle cx="33" cy="26" r="3.5" fill="#49d17a"/></g></g>
      <g class="a-steer" style="animation-duration:2.4s"><g transform="translate(150 70) rotate(30)"><rect x="-6" y="-4" width="12" height="48" rx="3" fill="#7a4cff" stroke="${INK}" stroke-width="2.5"/><path d="M-6 44l6 14 6-14z" fill="#f6d2a6" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M-2 53l2 5 2-5z" fill="#7a4cff"/></g></g>
      ${twinkle(40, 26, 7, "#fff", 0)}${twinkle(170, 30, 6, "#fff", -1)}${twinkle(176, 118, 5, "#fff", -.5)}`,

    "puzzle-park": () => `${sky("pp-bg", "#b5ecff", "#45b8ff")}
      ${cloud(30, 20, .7, -4, 18)}${cloud(176, 14, .6, -10, 22)}
      <path d="M0 118Q50 100 100 114T200 108V140H0z" fill="#7fd66a"/>
      <rect x="46" y="22" width="108" height="96" rx="12" fill="#fffbe8" stroke="${INK}" stroke-width="3.5"/>
      <path d="M73 22v70M100 46v72M127 22v48M113 94h41M46 58h14" stroke="#3fae5c" stroke-width="6" stroke-linecap="round" fill="none"/>
      <path d="M59 106H86V34H113V82H140V34" stroke="#ff9f3d" stroke-width="4" stroke-dasharray="4 6" stroke-linecap="round" fill="none" opacity=".75"/>
      ${star(140, 34, 9, "#ffd23f", "a-tw")}
      <g><g transform="translate(0 -2)"><path d="M-6-6l2-6 3 4 2-5 3 5" fill="#ff9f3d" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><circle r="8" fill="#66d17a" stroke="${INK}" stroke-width="2.5"/><circle cx="-3" cy="-1" r="2.2" fill="#fff"/><circle cx="3" cy="-1" r="2.2" fill="#fff"/><circle cx="-2.6" cy="-.6" r="1.2" fill="${INK}"/><circle cx="3.4" cy="-.6" r="1.2" fill="${INK}"/></g><animateMotion dur="6s" repeatCount="indefinite" path="M59 106H86V34H113V82H140V34"/></g>
      <g class="a-float"><path d="M8 46h9a5 5 0 1 1 10 0h9v9a5 5 0 1 0 0 10v9h-9a5 5 0 1 0-10 0H8v-9a5 5 0 1 1 0-10z" fill="#ff6b8b" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/></g>
      <g class="a-bob" style="animation-delay:-1s"><circle cx="178" cy="52" r="9" fill="#ffd23f" stroke="${INK}" stroke-width="2.5"/><rect x="169" y="68" width="18" height="18" rx="4" fill="#a77bff" stroke="${INK}" stroke-width="2.5"/><path d="M178 92l10 17h-20z" fill="#2fd16b" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/></g>
      ${twinkle(30, 104, 5, "#fff", -.8)}${twinkle(170, 126, 4, "#fff", -1.6)}`,

    "letter-pop": () => {
      const b = (x, l, d, c, r = 15) => `<g class="a-rise" style="animation-delay:${d}s;animation-duration:7s"><g transform="translate(${x} 160)"><circle r="${r}" fill="${c}" fill-opacity=".55" stroke="#fff" stroke-width="2.5"/><ellipse cx="${-r * .4}" cy="${-r * .45}" rx="${r * .25}" ry="${r * .15}" fill="#fff" opacity=".8" transform="rotate(-35 ${-r * .4} ${-r * .45})"/><text y="${r * .38}" text-anchor="middle" font-family="Lilita One" font-size="${r * 1.15}" fill="#fff">${l}</text></g></g>`;
      return `${sky("lp-bg", "#7fdcff", "#2f86ff")}
        ${cloud(40, 30, 1, -2, 18)}${cloud(150, 20, .8, -9, 22)}
        ${b(30, "A", 0, "#ff5fa2")}${b(72, "B", -2.4, "#ffd23f", 17)}${b(118, "C", -4.6, "#7ddc6a")}${b(160, "D", -1.2, "#c58bff", 14)}${b(96, "E", -5.8, "#ff8a3d", 12)}
        <path d="M0 132q50-10 100 0t100 0v8H0z" fill="#1c5fd1"/>
        <g class="a-sway" style="transform-origin:100px 128px;transform-box:view-box">
          <rect x="93" y="94" width="14" height="34" rx="6" fill="#ffd23f" stroke="${INK}" stroke-width="3"/>
          <rect x="90" y="92" width="20" height="8" rx="3" fill="#ff5fa2" stroke="${INK}" stroke-width="3"/>
        </g>
        <path d="M78 140a22 18 0 0144 0z" fill="#ff5fa2" stroke="${INK}" stroke-width="3"/>
        <circle cx="100" cy="128" r="4" fill="#fff"/>`;
    },

    "math-kingdom": () => {
      const arcs = ["#ff5f6d", "#ffa94d", "#ffe14d", "#6ee27a", "#5cc8ff", "#a77bff"].map((c, i) => `<path d="M${10 + i * 8} 140a${90 - i * 8} ${90 - i * 8} 0 01${180 - i * 16} 0" fill="none" stroke="${c}" stroke-width="8"/>`).join("");
      return `${sky("mk-bg", "#ffe0f7", "#b995ff")}
        <g opacity=".9">${arcs}</g>
        <g fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round">
          <path d="M66 140V96h10v-8h8v8h8v-8h8v8h8v-8h8v8h10v44z"/>
          <path d="M80 140v-14a8 8 0 0116 0v14zM104 140v-14a8 8 0 0116 0v14z" fill="#b995ff"/>
          <path d="M56 140V86h12v54zM132 140V86h12v54z"/>
          <path d="M54 88l8-16 8 16zM130 88l8-16 8 16z" fill="#ff7ac8"/>
        </g>
        <g class="a-bob">
          <path d="M100 14l14 18-14 26-14-26z" fill="#7df3ff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
          <path d="M86 32h28M100 14v44" stroke="#fff" stroke-width="2" opacity=".7"/>
        </g>
        <text class="a-float" style="animation-delay:-.4s" x="22" y="46" font-family="Lilita One" font-size="22" fill="#fff" stroke="${INK}" stroke-width="1.5">3</text>
        <text class="a-float" style="animation-delay:-1.4s" x="160" y="44" font-family="Lilita One" font-size="22" fill="#fff" stroke="${INK}" stroke-width="1.5">+</text>
        <text class="a-float" style="animation-delay:-2.2s" x="40" y="80" font-family="Lilita One" font-size="16" fill="#fff" stroke="${INK}" stroke-width="1.2">7</text>
        <text class="a-float" style="animation-delay:-.9s" x="148" y="80" font-family="Lilita One" font-size="18" fill="#fff" stroke="${INK}" stroke-width="1.2">&#215;</text>
        ${twinkle(124, 18, 5, "#fff", -1)}${twinkle(74, 22, 4, "#fff", -2)}`;
    },

    "story-time": () => `${sky("st-bg", "#241a63", "#6a3fb8")}
      ${stars(26, 7)}
      <circle cx="160" cy="28" r="14" fill="#fff4c2"/><circle cx="166" cy="24" r="12" fill="#3b2786"/>
      <g class="a-rise" style="animation-duration:5s">${star(70, 150, 6, "#ffe066")}</g>
      <g class="a-rise" style="animation-duration:5s;animation-delay:-1.7s">${star(124, 150, 5, "#ff9ccf")}</g>
      <g class="a-rise" style="animation-duration:5s;animation-delay:-3.3s">${star(98, 150, 7, "#9ff")}</g>
      <g class="a-bob" style="animation-duration:3s">
        <path d="M86 92V60l6-8 6 8v32zM102 92V48l7-10 7 10v44z" fill="#ffb3dc" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M112 38v-10l8 3-8 3" fill="#ffe066" stroke="${INK}" stroke-width="2"/>
        <rect x="106" y="58" width="6" height="8" rx="3" fill="#ffe066"/>
      </g>
      <g transform="translate(100 112)">
        <path d="M-74 -8Q-36-24 0-10Q36-24 74-8V22Q36 8 0 24Q-36 8-74 22Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M0-10V24" stroke="${INK}" stroke-width="3"/>
        <path d="M-62 0q24-8 52-2M-62 7q24-8 52-2M-62 14q24-8 40-2M10 -2q26-8 52 0M10 5q26-8 52 0M10 12q22-6 36 0" stroke="#c7b6ee" stroke-width="1.8" fill="none"/>
      </g>`,

    speech: () => `${sky("sp-bg", "#aef06a", "#2f9e4a")}
      <g fill="#1f7a3a" opacity=".55"><path d="M0 100q20-40 40 0zM150 100q25-50 50 0z"/><circle cx="170" cy="70" r="22"/><circle cx="20" cy="76" r="18"/></g>
      <rect y="112" width="200" height="28" fill="#c98a4a"/><path d="M0 112h200" stroke="#8a5a2b" stroke-width="3"/>
      <g class="a-dash" stroke="#a46d36" stroke-width="3" stroke-linecap="round"><path d="M0 126h200" stroke-dasharray="10 18"/></g>
      <g class="a-run">
        <path d="M18 104q-2-22 18-30l8-20q4-8 14-8h26q8 0 8 8v8q0 6-6 6H74v5h8v6H66q-4 18-18 24l4 13h-9l-4-10-5 10h-9l5-12q-10 0-14-6z" fill="#3a8f2e" stroke="#163d12" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="66" cy="56" r="3.5" fill="#fff"/><circle cx="67" cy="56" r="1.8" fill="#111"/>
        <path d="M74 66l3 3 3-3 3 3" stroke="#fff" stroke-width="1.6" fill="none"/>
        <path d="M58 82l7 4" stroke="#163d12" stroke-width="3" stroke-linecap="round"/>
      </g>
      <g class="a-wob" style="transform-origin:150px 60px;transform-box:view-box">
        <path d="M112 30h76a8 8 0 018 8v30a8 8 0 01-8 8h-48l-14 12 3-12h-17a8 8 0 01-8-8V38a8 8 0 018-8z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        <text x="150" y="62" text-anchor="middle" font-family="Lilita One" font-size="22" fill="#ff8a3d">ROAR!</text>
      </g>
      <g transform="translate(150 92)"><rect x="-6" y="0" width="12" height="18" rx="6" fill="#ff8a3d" stroke="${INK}" stroke-width="2.5"/><path d="M-10 10a10 10 0 0020 0M0 20v4" stroke="${INK}" stroke-width="2.5" fill="none"/></g>`,

    towerz: () => `${sky("tw-bg", "#8fdcff", "#e2f6ff")}
      ${cloud(30, 24, .9, -3, 20)}${cloud(150, 34, .7, -11, 24)}
      <rect y="108" width="200" height="32" fill="#2a8ad6"/>
      <path class="a-wave" d="M-20 110q10-5 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0" stroke="#bfe8ff" stroke-width="3" fill="none"/>
      <ellipse cx="100" cy="112" rx="78" ry="14" fill="#e9c97a"/><ellipse cx="100" cy="106" rx="70" ry="12" fill="#5cc94f"/>
      <g stroke="${INK}" stroke-width="3" stroke-linejoin="round">
        <path d="M54 106V80h-4v-8h6v4h5v-4h5v4h5v-4h6v8h-4v26z" fill="#d6cdb8"/>
        <path d="M128 106V80h-4v-8h6v4h5v-4h5v4h5v-4h6v8h-4v26z" fill="#d6cdb8"/>
        <path d="M78 106V56h-5v-10h7v5h6v-5h7v5h6v-5h7v5h6v-5h7v10h-5v50z" fill="#efe6cf"/>
        <path d="M94 106V92a6 6 0 0112 0v14z" fill="#7a4a24"/>
        <rect x="96" y="66" width="8" height="12" rx="4" fill="#2a1650"/>
        <path d="M100 46V26" fill="none"/>
      </g>
      <g class="a-flag" style="transform-origin:101px 30px;transform-box:view-box"><path d="M101 26h22l-6 6 6 6h-22z" fill="#ff4b4b" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/></g>
      <g class="a-arrow"><path d="M20 70l16-6" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><path d="M36 64l-5 0 2 4z" fill="${INK}"/></g>
      <g class="a-arrow" style="animation-delay:-1.1s"><path d="M30 50l16-6" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><path d="M46 44l-5 0 2 4z" fill="${INK}"/></g>
      <g transform="translate(176 96)" class="a-bob" style="animation-duration:1.4s"><circle r="6" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="-2" cy="-1" r="1.4" fill="${INK}"/><circle cx="2" cy="-1" r="1.4" fill="${INK}"/><path d="M0 6v8M-5 9h10M0 14l-4 6M0 14l4 6" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></g>`,

    terraffic: () => {
      const road = "M40 40H160A14 14 0 01174 54V86A14 14 0 01160 100H40A14 14 0 0126 86V54A14 14 0 0140 40Z";
      const car = (c, b) => `<g><rect x="-8" y="-5" width="16" height="10" rx="3" fill="${c}" stroke="${INK}" stroke-width="2"/><rect x="0" y="-4" width="5" height="8" rx="1.5" fill="#cfefff"/><animateMotion dur="7s" repeatCount="indefinite" rotate="auto" begin="${b}s" path="${road}"/></g>`;
      const house = (x, y, c) => `<g transform="translate(${x} ${y})" stroke="${INK}" stroke-width="2" stroke-linejoin="round"><rect x="-8" y="-6" width="16" height="12" fill="#fff"/><path d="M-10-6L0-14 10-6z" fill="${c}"/></g>`;
      return `${sky("tf-bg", "#58c4f0", "#2e8fd6")}
        <path class="a-wave" d="M-20 20q10-4 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0" stroke="#9fe0ff" stroke-width="2" fill="none" opacity=".7"/>
        <rect x="12" y="24" width="176" height="94" rx="34" fill="#f1dc9a"/><rect x="16" y="26" width="168" height="88" rx="30" fill="#6bd16a"/>
        <path d="${road}" fill="none" stroke="#4b4f5c" stroke-width="13"/>
        <path d="${road}" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="6 6"/>
        <path d="M100 40V100" stroke="#4b4f5c" stroke-width="13"/>
        ${house(64, 66, "#ff6b6b")}${house(136, 74, "#ffb83d")}${house(66, 84, "#5c8bff")}
        <circle cx="140" cy="58" r="7" fill="#2f9e4a"/><circle cx="148" cy="62" r="5" fill="#3cba57"/>
        ${car("#ff4f6d", 0)}${car("#ffd23f", -2.3)}${car("#ffffff", -4.6)}
        <g transform="translate(114 52)"><rect x="-4" y="-12" width="8" height="20" rx="3" fill="${INK}"/><circle cy="-7" r="2.4" class="a-light1" fill="#ff4b4b"/><circle cy="-1" r="2.4" fill="#5a4a2a"/><circle cy="5" r="2.4" class="a-light2" fill="#38e07a"/></g>`;
    },

    dodo: () => `${sky("dd-bg", "#9ee6ff", "#ffe8a3")}
      ${cloud(160, 26, .8, -4, 20)}
      <path d="M0 108q60-24 120-6t80-6v44H0z" fill="#6ccf4d"/><path d="M0 120q70-14 200 0v20H0z" fill="#4fb53a"/>
      <g class="a-peek"><circle cx="176" cy="96" r="22" fill="#2f8f3a"/><circle cx="160" cy="104" r="16" fill="#38a144"/>
        <g class="a-blink" style="transform-origin:172px 92px;transform-box:view-box"><ellipse cx="166" cy="92" rx="4" ry="3" fill="#ffe14d"/><ellipse cx="178" cy="92" rx="4" ry="3" fill="#ffe14d"/><rect x="165" y="90" width="2" height="4" fill="#111"/><rect x="177" y="90" width="2" height="4" fill="#111"/></g></g>
      <g class="a-wob" style="transform-origin:124px 116px;transform-box:view-box"><ellipse cx="124" cy="106" rx="10" ry="13" fill="#fffaf0" stroke="${INK}" stroke-width="2.5"/><circle cx="120" cy="102" r="2" fill="#d9c7ff"/><circle cx="127" cy="110" r="1.6" fill="#d9c7ff"/></g>
      <g class="a-bob" style="animation-duration:1.6s">
        <path d="M34 82q-12-6-10-18q8 4 14 10" fill="#d9e2ff" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M60 110l-4 12h-8M74 110l2 12h8" stroke="#f0a020" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <ellipse cx="64" cy="88" rx="30" ry="24" fill="#8fa0c4" stroke="${INK}" stroke-width="3"/>
        <ellipse cx="70" cy="96" rx="16" ry="12" fill="#c9d3ec"/>
        <path d="M54 84q10 10 22 2" fill="none" stroke="#6a7ba3" stroke-width="3" stroke-linecap="round"/>
        <path d="M80 72q-2-30 14-32q16-2 16 14q0 10-12 14z" fill="#8fa0c4" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M106 48q18 2 18 14q0 8-8 6q0-6-6-8l-6 2z" fill="#ffc23a" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="98" cy="50" r="6" fill="#fff" stroke="${INK}" stroke-width="2"/><circle class="a-look" cx="100" cy="50" r="2.6" fill="#111"/>
      </g>`,

    speeder: () => `${sky("sd-bg", "#12062e", "#5a0f6e")}
      ${stars(18, 3)}
      <g><circle cx="100" cy="62" r="30" fill="#ff8a3d"/><g fill="#3a0a5e"><rect x="60" y="66" width="80" height="3"/><rect x="60" y="74" width="80" height="4"/><rect x="60" y="83" width="80" height="6"/></g></g>
      <rect y="72" width="200" height="68" fill="#1a0533"/>
      <path d="M86 72L14 140H186L114 72z" fill="#260a46"/>
      <path d="M86 72L14 140M114 72L186 140" stroke="#ff4fd8" stroke-width="3"/>
      <path class="a-road" d="M100 72V140" stroke="#5ef2ff" stroke-width="3" stroke-dasharray="6 10"/>
      <g stroke="#ff4fd8" stroke-width="1" opacity=".35"><path d="M0 80h200M0 90h200M0 104h200M0 122h200"/></g>
      <g class="a-steer">
        <ellipse cx="100" cy="128" rx="22" ry="4" fill="#5ef2ff" opacity=".45"/>
        <path d="M100 96l24 26-24-6-24 6z" fill="#ff4fd8" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M100 102l6 10h-12z" fill="#5ef2ff"/>
        <path d="M84 124h-6M122 124h-6" stroke="#ffd23f" stroke-width="3" stroke-linecap="round" class="a-tw"/>
      </g>`,

    "puck-puck": () => `${sky("pp-bg", "#2a0b3d", "#160624")}
      <rect x="10" y="14" width="180" height="112" rx="40" fill="#eaf6ff" stroke="#ff3fb4" stroke-width="4"/>
      <path d="M100 14v112" stroke="#ff4b6b" stroke-width="3"/><path d="M64 14v112M136 14v112" stroke="#4a8bff" stroke-width="3"/>
      <circle cx="100" cy="70" r="14" fill="none" stroke="#4a8bff" stroke-width="2.5"/>
      <path d="M14 56h8v28h-8M186 56h-8v28h8" fill="none" stroke="#ff4b6b" stroke-width="3"/>
      <g><circle r="9" fill="#ff3fb4" stroke="${INK}" stroke-width="2.5"/><animateMotion dur="3s" repeatCount="indefinite" path="M60 50Q80 90 70 70T60 50" /></g>
      <g><circle r="9" fill="#36e8ff" stroke="${INK}" stroke-width="2.5"/><animateMotion dur="3.4s" repeatCount="indefinite" path="M140 90Q120 50 130 70T140 90" /></g>
      <g><ellipse rx="6" ry="4" fill="#111"/><animateMotion dur="2.4s" repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;.5;1" calcMode="linear" path="M34 70L100 40L166 70"/></g>`,

    orbit: () => `<defs><radialGradient id="ob-sun"><stop offset="0" stop-color="#fff6c8"/><stop offset=".5" stop-color="#ffaa33"/><stop offset="1" stop-color="#ff5a1f" stop-opacity="0"/></radialGradient></defs>
      <rect width="200" height="140" fill="#0b0828"/>${stars(40, 11)}
      <ellipse cx="100" cy="70" rx="80" ry="36" fill="none" stroke="#5ef2ff" stroke-width="1.5" stroke-dasharray="3 5" opacity=".7" transform="rotate(-12 100 70)"/>
      <ellipse cx="100" cy="70" rx="46" ry="20" fill="none" stroke="#7ddc6a" stroke-width="1.5" stroke-dasharray="3 5" opacity=".6" transform="rotate(-12 100 70)"/>
      <circle class="a-pulse" cx="100" cy="70" r="34" fill="url(#ob-sun)"/>
      <circle cx="100" cy="70" r="14" fill="#ffd36b"/>
      <g transform="rotate(-12 100 70)">
        <g><circle r="8" fill="#4a8bff" stroke="#bfe0ff" stroke-width="2"/><path d="M-6-2q6 3 12 0" stroke="#7ddc6a" stroke-width="2.5" fill="none"/><animateMotion dur="6s" repeatCount="indefinite" path="M180 70A80 36 0 1 1 20 70A80 36 0 1 1 180 70"/></g>
        <g><circle r="5" fill="#7ddc6a"/><animateMotion dur="3s" repeatCount="indefinite" path="M54 70A46 20 0 1 0 146 70A46 20 0 1 0 54 70"/></g>
      </g>`,

    zunex: () => `${sky("zx-bg", "#0d2b2e", "#061416")}
      <g stroke="#8bff5a" stroke-width="1" opacity=".22">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<path d="M${100 + (i - 4) * 8} 70L${100 + (i - 4) * 60} 140"/>`).join("")}<path d="M0 80h200M0 94h200M0 114h200"/></g>
      <rect y="60" width="200" height="10" fill="#14393c"/>
      <g transform="translate(160 104)"><rect x="-10" y="-16" width="20" height="26" rx="3" fill="#e5383b" stroke="#2a0a0a" stroke-width="2.5"/><path d="M-10-8h20M-10 2h20" stroke="#ffb703" stroke-width="2.5"/></g>
      <g class="a-bob" style="animation-duration:1.8s">
        <path d="M70 110q-8 14-16 8M86 114q0 14-8 14M104 114q4 14 12 12M118 108q12 10 18 2" stroke="#4fd13a" stroke-width="6" fill="none" stroke-linecap="round"/>
        <path d="M62 96q0-44 34-44t34 44q0 20-34 20t-34-20z" fill="#8bff5a" stroke="#1d4d12" stroke-width="3"/>
        <ellipse cx="84" cy="80" rx="9" ry="11" fill="#fff"/><ellipse cx="108" cy="80" rx="9" ry="11" fill="#fff"/>
        <circle class="a-look" cx="86" cy="82" r="4.5" fill="#1a0b2e"/><circle class="a-look" cx="110" cy="82" r="4.5" fill="#1a0b2e"/>
        <path d="M86 100q10 6 20 0" stroke="#1d4d12" stroke-width="3" fill="none" stroke-linecap="round"/>
      </g>
      <g class="a-aim"><circle cx="0" cy="0" r="12" fill="none" stroke="#ff4b4b" stroke-width="2.5"/><path d="M0-18v8M0 10v8M-18 0h8M10 0h8" stroke="#ff4b4b" stroke-width="2.5"/></g>`,

    arcblade: () => `${sky("ab-bg", "#0a1a30", "#03070f")}
      <g stroke="#36e8ff" stroke-width="1.5" opacity=".35" fill="none"><path d="M0 0L80 50M200 0L120 50M0 140L80 92M200 140L120 92"/><rect x="80" y="50" width="40" height="42"/><rect x="50" y="32" width="100" height="78"/><rect x="24" y="16" width="152" height="110"/></g>
      <rect x="84" y="54" width="32" height="34" fill="#0d2440"/>
      <g class="a-bolt"><path d="M100 70l10 4" stroke="#ff4b4b" stroke-width="3" stroke-linecap="round"/></g>
      <g class="a-bolt" style="animation-delay:-.7s"><path d="M100 70l-10 6" stroke="#ff4b4b" stroke-width="3" stroke-linecap="round"/></g>
      <path d="M100 70L60 40M100 70L150 60" stroke="#ff4b4b" stroke-width="1" stroke-dasharray="2 3" opacity=".6"/>
      <g class="a-swing" style="transform-origin:100px 128px;transform-box:view-box">
        <path d="M100 118V26" stroke="#36e8ff" stroke-width="10" stroke-linecap="round" opacity=".35"/>
        <path d="M100 118V26" stroke="#dffcff" stroke-width="4" stroke-linecap="round"/>
        <rect x="94" y="114" width="12" height="22" rx="3" fill="#9aa3ad" stroke="#2a2f36" stroke-width="2"/>
        <rect x="92" y="114" width="16" height="4" fill="#5a636d"/>
      </g>
      ${twinkle(70, 36, 6, "#ffd23f", 0)}`,

    bouncer: () => `<defs><radialGradient id="bc-orb" cx=".35" cy=".35"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#b8c4d6"/><stop offset="1" stop-color="#4a5566"/></radialGradient></defs>
      ${sky("bc-bg", "#081a2e", "#0c2c48")}${stars(14, 5, "#5ef2ff")}
      <g class="a-scroll"><path d="M210 22l6-10 6 10M240 118l6 10 6-10" fill="#ff4b6b"/><circle cx="250" cy="60" r="5" fill="#ffd23f" stroke="#a87b00" stroke-width="2"/><circle cx="300" cy="84" r="5" fill="#ffd23f" stroke="#a87b00" stroke-width="2"/><path d="M330 22l6-10 6 10" fill="#ff4b6b"/></g>
      <rect class="a-plat" x="60" y="10" width="80" height="12" rx="6" fill="#5ef2ff" stroke="#fff" stroke-width="2"/>
      <rect class="a-plat" x="60" y="118" width="80" height="12" rx="6" fill="#5ef2ff" stroke="#fff" stroke-width="2"/>
      <g class="a-bounce"><circle cx="100" cy="70" r="12" fill="url(#bc-orb)" stroke="#fff" stroke-width="1.5"/></g>`,

    smashball: () => `${sky("sb-bg", "#3fb44a", "#2e8f3a")}
      <g fill="#fff" opacity=".1"><rect x="0" width="25" height="140"/><rect x="50" width="25" height="140"/><rect x="100" width="25" height="140"/><rect x="150" width="25" height="140"/></g>
      <path d="M100 0v140" stroke="#fff" stroke-width="2.5" opacity=".8"/><circle cx="100" cy="70" r="22" fill="none" stroke="#fff" stroke-width="2.5" opacity=".8"/>
      <path d="M0 44h18v52H0M200 44h-18v52h18" fill="none" stroke="#fff" stroke-width="3"/>
      <g fill="none" stroke="#fff" stroke-width="1" opacity=".6"><path d="M0 50h10M0 58h10M0 66h10M0 74h10M0 82h10M0 90h10M190 50h10M190 58h10M190 66h10M190 74h10M190 82h10M190 90h10"/></g>
      <g transform="translate(150 90)" class="a-bob" style="animation-duration:1s"><circle r="10" fill="#4a8bff" stroke="${INK}" stroke-width="2.5"/><circle cx="3" cy="-2" r="2" fill="#fff"/></g>
      <g><g class="a-kick"><circle r="10" fill="#fff" stroke="${INK}" stroke-width="2.5"/>${star(0, 0, 5, "#222")}</g><animateMotion dur="2.6s" repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;.5;1" calcMode="spline" keySplines=".4 0 .2 1;.4 0 .2 1" path="M40 76Q100 20 160 70"/></g>
      <g transform="translate(48 90)" class="a-bob" style="animation-duration:1.2s"><circle r="10" fill="#ff9a3c" stroke="${INK}" stroke-width="2.5"/><circle cx="3" cy="-2" r="2" fill="#fff"/></g>`,

    ascent: () => `${sky("as-bg", "#1d0636", "#5c0f6e")}${stars(20, 9, "#ffb3ef")}
      <g stroke-linecap="round" stroke-width="5"><path d="M22 34h30" stroke="#5ef2ff"/><path d="M140 52h36" stroke="#ffd23f"/><path d="M40 74h24" stroke="#ff4fd8"/><path d="M150 92h22" stroke="#5ef2ff"/></g>
      <g class="a-float">${star(160, 24, 8, "#ffd23f")}</g>
      <g class="a-fall"><rect x="30" y="-20" width="26" height="8" rx="3" fill="#ff4b6b"/></g>
      <g class="a-fall" style="animation-delay:-1.6s"><rect x="120" y="-20" width="30" height="8" rx="3" fill="#ff4b6b"/></g>
      <path d="M100 18l-8 10h5v10h6V28h5z" fill="#fff" opacity=".35"/>
      <g class="a-hop"><circle cx="88" cy="100" r="8" fill="#fff" stroke="#ff4fd8" stroke-width="3"/></g>
      <g class="a-hop" style="animation-delay:-.6s"><circle cx="112" cy="100" r="6" fill="#ffd23f" stroke="#fff" stroke-width="2"/></g>
      <g class="a-hop" style="animation-delay:-.3s;animation-duration:1.5s"><circle cx="100" cy="96" r="5" fill="#5ef2ff" stroke="#fff" stroke-width="2"/></g>
      <g class="a-steer" style="animation-duration:3s"><path d="M66 118q34 16 68 0" stroke="#ff4fd8" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M66 118q34 16 68 0" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`,

    summit: () => `${sky("sm-bg", "#ffc27a", "#ff6a3d")}
      <circle cx="40" cy="44" r="16" fill="#fff1c2" opacity=".85"/>
      <g class="a-cloud" style="animation-duration:16s"><g transform="translate(150 22)"><ellipse rx="22" ry="9" fill="#6b5b8a"/><ellipse cx="10" cy="-6" rx="12" ry="8" fill="#6b5b8a"/></g></g>
      <path class="a-flash" d="M150 30l-8 18h8l-6 16 14-22h-8l6-12z" fill="#fff36b"/>
      <path d="M-10 140L60 70l20 16 50-66 80 120z" fill="#5a2a6e"/>
      <path d="M130 20l-12 16 6-1 4 5 5-6 6 2z" fill="#fff" opacity=".8"/>
      <g transform="translate(130 20)" stroke="${INK}" stroke-width="1.5"><path d="M-12 0h24l-12-8z" fill="#fff"/><rect x="-11" y="0" width="22" height="3" fill="#fff"/><path d="M-8 3v8M-3 3v8M3 3v8M8 3v8" stroke="#fff" stroke-width="2.5"/><rect x="-12" y="11" width="24" height="3" fill="#fff"/></g>
      <g><g class="a-roll"><circle r="9" fill="#9a8fa8" stroke="${INK}" stroke-width="2.5"/><path d="M-4-3l3 2M2 3l3-1" stroke="${INK}" stroke-width="1.5"/></g><animateMotion dur="5s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;.85;1" calcMode="linear" path="M73 80.6L119 18.6"/></g>`,

    spark: (c) => `<rect width="200" height="140" fill="${c || "#3ef6ff"}"/>${rays(100, 70, 12, "#fff", .25)}<g class="a-bob">${star(100, 70, 30, "#fff")}</g>`
  };

  window.PG_ART = (g) => {
    const f = ART[g.id] || ART[g.icon] || ART.spark;
    let body; try { body = f(g.color); } catch (e) { body = ART.spark(g.color); }
    return `<svg viewBox="0 0 200 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;
  };
})();
