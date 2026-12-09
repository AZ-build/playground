/* =====================================================================
   ART STUDIO — LESSONS
   Each lesson: line art (fillable, saved with the picture) + steps.
   A step can set: t (text, simple HTML), tool, color, colors (chips, or
   "shades" / "scale" = made from the current color), mixer (paint mixing
   bowl), sym (mirror magic), fill (fill style), guide (dashed blue hints that
   are never saved), fact (fun fact shown under the step).
   ===================================================================== */
(function () {
  const { c, e, p, rc, g, poly, star, heart, cloud, sun, ring, F, BK } = window.__TPL;
  const C = { red: "#e8262b", ro: "#f4511e", orange: "#ff7a1a", yo: "#ffb300", yellow: "#ffd400", yg: "#9ccc28", green: "#2fb84a", bg: "#13a89e", blue: "#1f5fd6", bp: "#4b3bc4", purple: "#7a2bc2", rp: "#c2185b", brown: "#7a4a26" };
  const ic = s => `<svg viewBox="0 0 72 72">${s}</svg>`;
  const K = 'stroke="#2a1650" stroke-width="2.5"';

  // color wheel: 12 wedges, marked ● primary, ▲ secondary
  let wheel = "";
  for (let i = 0; i < 12; i++) {
    const a0 = (i * 30 - 105) * Math.PI / 180, a1 = ((i + 1) * 30 - 105) * Math.PI / 180, R = 255, r = 115, cx = 400, cy = 300;
    const P = (a, rr) => `${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`;
    wheel += `<path d="M${P(a0, r)}L${P(a0, R)}A${R} ${R} 0 0 1 ${P(a1, R)}L${P(a1, r)}A${r} ${r} 0 0 0 ${P(a0, r)}Z"/>`;
    const am = (a0 + a1) / 2, mx = cx + Math.cos(am) * 225, my = cy + Math.sin(am) * 225;
    if (i % 4 === 0) wheel += c(mx, my, 9, BK);
    else if (i % 4 === 2) wheel += poly([[mx, my - 11], [mx + 10, my + 7], [mx - 10, my + 7]], BK);
  }
  wheel += c(400, 300, 70);

  const L = [
    {
      id: "primary", title: "Primary colors", color: "#ffe3f0", blurb: "Red, yellow and blue: the three magic colors that make all the others.",
      icon: ic(`<circle cx="36" cy="26" r="16" fill="${C.red}" fill-opacity=".85" ${K}/><circle cx="26" cy="44" r="16" fill="${C.yellow}" fill-opacity=".85" ${K}/><circle cx="46" cy="44" r="16" fill="${C.blue}" fill-opacity=".85" ${K}/>`),
      lines: c(400, 225, 150, F) + c(318, 375, 150, F) + c(482, 375, 150, F),
      steps: [
        { t: "<p><b>Red, yellow and blue</b> are the <b>primary colors</b>.</p><p>You can't make them by mixing other paints. But you can mix almost every other color <i>from</i> them! Try the mixing bowl: tap two different paint pots.</p>", mixer: true, fact: "Painters have used red, yellow and blue as their \"first\" colors for hundreds of years." },
        { t: "<p>Use the <span class=\"do\">Fill</span> bucket. Fill the <b>outside part</b> of each circle with one primary:</p><p>top circle red, left circle yellow, right circle blue.</p>", tool: "fill", fill: "solid", color: C.red, colors: [C.red, C.yellow, C.blue] },
        { t: "<p>Where two circles overlap, the colors <b>mix</b>!</p><p>Red + yellow = <b>orange</b>. Yellow + blue = <b>green</b>. Blue + red = <b>purple</b>.</p><p>Fill each overlap with the color it makes. These are the <b>secondary colors</b>.</p>", tool: "fill", color: C.orange, colors: [C.orange, C.green, C.purple] },
        { t: "<p>The very middle is where <b>all three</b> meet. Mixing red, yellow and blue together makes <b>brown</b>. Fill it in!</p>", tool: "fill", color: C.brown, colors: [C.brown] },
        { t: "<p>Now be a scientist! Use the mixing bowl. What happens with <b>2 yellow + 1 blue</b>? Or <b>1 red + 1 white</b>?</p><p>Tap <b>Use this color</b> and paint something with your new color.</p>", mixer: true, tool: "paint", fact: "Adding white to a color makes it lighter, like pink from red. Artists call that a tint." }
      ],
      done: "You know the secret recipe for colors!"
    },
    {
      id: "wheel", title: "The color wheel", color: "#fff2c4", blurb: "Build a real artist's color wheel, one ring of colors at a time.",
      icon: ic(Array.from({ length: 6 }, (_, i) => `<path d="M36 36L${36 + Math.cos((i * 60 - 90) * Math.PI / 180) * 30} ${36 + Math.sin((i * 60 - 90) * Math.PI / 180) * 30}A30 30 0 0 1 ${36 + Math.cos(((i + 1) * 60 - 90) * Math.PI / 180) * 30} ${36 + Math.sin(((i + 1) * 60 - 90) * Math.PI / 180) * 30}Z" fill="${[C.red, C.orange, C.yellow, C.green, C.blue, C.purple][i]}" ${K}/>`).join("")),
      lines: wheel,
      steps: [
        { t: "<p>A <b>color wheel</b> shows how colors are related. Neighbors on the wheel get along; opposites make each other pop.</p><p>Fill the 3 wedges with a <b>● dot</b>: <b>red</b> at the top, then going around: <b>yellow</b>, then <b>blue</b>.</p>", tool: "fill", fill: "solid", color: C.red, colors: [C.red, C.yellow, C.blue] },
        { t: "<p>Halfway between each primary is a <b>▲ triangle</b>. Fill it with the color you'd get by mixing its two neighbors:</p><p>between red and yellow: <b>orange</b>. Between yellow and blue: <b>green</b>. Between blue and red: <b>purple</b>.</p>", tool: "fill", color: C.orange, colors: [C.orange, C.green, C.purple] },
        { t: "<p>The empty wedges are <b>tertiary colors</b>: a primary mixed with its secondary neighbor. Like <b>red-orange</b> and <b>yellow-green</b>.</p><p>Fill each one with the chip that sits between its neighbors.</p>", tool: "fill", color: C.ro, colors: [C.ro, C.yo, C.yg, C.bg, C.bp, C.rp] },
        { t: "<p>Look! One half of your wheel (red, orange, yellow) is <b>warm</b>, like fire and sunshine. The other half (green, blue, purple) is <b>cool</b>, like water and ice.</p><p>Color the middle circle with your <b>favorite</b> color.</p>", tool: "fill", fact: "Isaac Newton drew one of the first color wheels in 1704, after splitting sunlight into a rainbow with a prism." }
      ],
      done: "You made a real artist's color wheel!"
    },
    {
      id: "warmcool", title: "Warm and cool colors", color: "#ffd9c2", blurb: "Colors have feelings! Make a sunset that's hot on top and cool below.",
      icon: ic(`<rect x="6" y="6" width="60" height="30" fill="${C.orange}" ${K}/><rect x="6" y="36" width="60" height="30" fill="${C.blue}" ${K}/><path d="M22 36a14 14 0 0128 0z" fill="${C.yellow}" ${K}/>`),
      lines: p("M0 330H800", F) + p("M0 120Q400 160 800 120M0 220Q400 250 800 220", F) + p("M300 330A100 100 0 0 1 500 330Z") + p("M0 400Q200 380 400 400T800 400M0 470Q200 450 400 470T800 470M0 540Q200 520 400 540T800 540", F) +
        p("M560 380H680L660 410H580Z") + p("M620 380V290L680 370Z") + cloud(150, 180, .7),
      steps: [
        { t: "<p><b>Warm colors</b> are red, orange and yellow. They feel hot, happy and full of energy, like fire and sunshine.</p><p>Fill the <b>sun</b> and the <b>sky</b> bands with warm colors.</p>", tool: "fill", fill: "solid", color: C.yellow, colors: [C.yellow, C.yo, C.orange, C.ro, C.red, "#ff9cc9"] },
        { t: "<p><b>Cool colors</b> are blue, green and purple. They feel calm, quiet and peaceful, like water and shade.</p><p>Fill the <b>sea</b> waves with cool colors.</p>", tool: "fill", color: C.blue, colors: ["#a8e6ff", "#33c3ff", C.blue, C.bg, C.bp, C.purple] },
        { t: "<p>Did you notice? The warm sky seems to glow toward you, and the cool sea seems to sink away. Warm colors look <b>closer</b>, cool colors look <b>farther</b>.</p><p>Color the boat and cloud however you like!</p>", tool: "fill", fact: "Artists use warm colors for the most important thing in a picture so your eye goes there first." }
      ],
      done: "Your picture has feelings now!"
    },
    {
      id: "light", title: "Light and shadow", color: "#fff2c4", blurb: "Make a flat circle look like a real round ball.",
      icon: ic(`<circle cx="40" cy="38" r="22" fill="${C.orange}" ${K}/><path d="M40 16a22 22 0 010 44a14 22 0 000-44z" fill="#a8400e" opacity=".6"/><circle cx="32" cy="30" r="5" fill="#fff"/><circle cx="12" cy="12" r="7" fill="${C.yellow}" ${K}/>`),
      lines: sun(90, 90, 40) + p("M0 470H800", F) + p("M430 470C470 440 620 440 660 462C630 492 470 500 430 470Z") + c(400, 330, 150),
      steps: [
        { t: "<p>Light comes from the <b>sun</b> ☀️ in the corner. Everything it shines on gets a bright side and a shadow side.</p><p>First, <span class=\"do\">Fill</span> the whole ball with one color.</p>", tool: "fill", fill: "solid", color: C.orange, colors: [C.red, C.orange, C.yellow, C.green, C.blue, C.purple, "#ff4f8b"] },
        { t: "<p>The side of the ball facing <b>away</b> from the sun is in <b>shadow</b>.</p><p>Pick a <b>darker</b> chip of your color and use the <span class=\"do\">Brush</span> to paint along the dashed crescent.</p>", tool: "paint", colors: "shades", guide: p("M470 205C560 250 590 380 520 450C460 500 380 490 320 465C440 460 520 380 520 300C520 260 500 225 470 205Z") },
        { t: "<p>Real shadows are soft. Pick a <b>middle</b> chip (between your color and the dark one) and gently paint over the edge where light meets shadow. Blending makes it look round!</p>", tool: "water", colors: "shades", fact: "The soft line between light and shadow is called the \"core shadow\". It's the secret to making things look 3D." },
        { t: "<p>Shiny things have a <b>highlight</b>: the brightest spot, facing the sun. Dab <b>white</b> in the little dashed circle.</p>", tool: "paint", color: "#ffffff", colors: ["#ffffff", "shades"].filter(x => x !== "shades"), guide: e(340, 260, 30, 22, -30) },
        { t: "<p>The ball blocks the sunlight, so it drops a <b>cast shadow</b> on the ground, on the side away from the sun.</p><p>Fill the shadow shape with a dark, slightly blue gray.</p>", tool: "fill", color: "#5a5873", colors: ["#5a5873", "#3d3a55", "#7d7a96"], fact: "Shadows are never plain black. Artists often mix in a little blue or purple, because shadows reflect the blue sky." }
      ],
      done: "You turned a flat circle into a real 3D ball!"
    },
    {
      id: "values", title: "Tints and shades", color: "#efe6ff", blurb: "Make one color go from very light to very dark.",
      icon: ic([0, 1, 2, 3, 4].map(i => `<rect x="${4 + i * 13}" y="22" width="13" height="28" fill="${["#ffc4dc", "#ff8fbd", "#ff4f8b", "#b0285e", "#5e1535"][i]}" ${K}/>`).join("")),
      lines: [0, 1, 2, 3, 4, 5, 6].map(i => rc(85 + i * 92, 40, 80, 80, 8)).join("") + p("M400 560C250 470 180 390 200 300C220 220 320 200 400 260C480 200 580 220 600 300C620 390 550 470 400 560Z"),
      steps: [
        { t: "<p>Pick <b>one</b> color you love from the palette. Use <span class=\"do\">Fill</span> to fill the <b>middle box</b> with it.</p>", tool: "fill", fill: "solid", colors: [C.red, "#ff4f8b", C.orange, C.green, C.blue, C.purple] },
        { t: "<p>A <b>tint</b> is a color mixed with <b>white</b>. Tints are light and soft, like pastel colors.</p><p>Fill the 3 boxes on the <b>left</b> with the light chips, lightest on the far left.</p>", tool: "fill", colors: "scale" },
        { t: "<p>A <b>shade</b> is a color mixed with something <b>dark</b>. Fill the 3 boxes on the <b>right</b> with the dark chips, darkest on the far right.</p><p>You made a <b>value scale</b>!</p>", tool: "fill", colors: "scale", fact: "\"Value\" means how light or dark a color is. Artists squint at their pictures to see the values better. Try it!" },
        { t: "<p>Now the heart. Use the <span class=\"do\">Brush</span> with the light chips at the <b>top</b>, your color in the <b>middle</b> and the dark chips at the <b>bottom</b>. It will look puffy and round!</p>", tool: "paint", colors: "scale" }
      ],
      done: "You can make any color lighter or darker like a pro."
    },
    {
      id: "persp", title: "Perspective: the vanishing point", color: "#dff4ff", blurb: "Draw a road that goes far, far away.",
      icon: ic(`<rect x="4" y="4" width="64" height="64" fill="#dff4ff" ${K}/><path d="M4 36h64" ${K}/><path d="M14 68L36 36L58 68z" fill="#9aa0b4" ${K}/><path d="M36 44v6M36 56v8" stroke="#fff" stroke-width="3"/><circle cx="36" cy="36" r="3" fill="#7a4cff"/>`),
      lines: p("M0 260H800", F) + p("M120 600L400 260L680 600Z") + c(400, 260, 7, BK),
      steps: [
        { t: "<p>See the dot on the horizon line? It's the <b>vanishing point</b>. Things shrink as they get farther away, until they vanish into that dot.</p><p>That's why the road gets <b>narrower</b>. Fill the road gray and the grass green.</p>", tool: "fill", fill: "solid", color: "#8d8fa3", colors: ["#8d8fa3", "#2fb84a", "#8be36b"], fact: "Artists in Italy worked out this trick about 600 years ago. Before that, pictures looked flat!" },
        { t: "<p>Now plant trees along the road. Follow the dashed guides: <b>big trees near the bottom</b>, smaller and smaller as they get close to the dot.</p><p>Use the <span class=\"do\">Marker</span>.</p>", tool: "marker", color: "#0f7a5a", colors: ["#0f7a5a", "#2fb84a", "#7a4a26"], guide: p("M400 260L0 60M400 260L0 520M400 260L800 60M400 260L800 520") + rc(40, 93, 50, 385) + rc(185, 160, 30, 230) + rc(292, 210, 16, 115) + rc(710, 93, 50, 385) + rc(585, 160, 30, 230) + rc(492, 210, 16, 115) },
        { t: "<p>Add stripes down the middle of the road. Near you they're <b>long and wide</b>. Far away they're <b>tiny</b>. Follow the dashed line.</p>", tool: "marker", color: "#ffffff", colors: ["#ffffff", "#ffd400"], guide: p("M400 270V600") },
        { t: "<p>Last, color the sky. Near the horizon the sky is <b>lighter</b>, and higher up it's <b>deeper blue</b>. Try the <span class=\"do\">Fill</span> bucket's <b>Fade</b> style!</p>", tool: "fill", fill: "fade", color: "#33a3ff", colors: ["#33a3ff", "#1f5fd6", "#ff9a3c"] }
      ],
      done: "Your road really goes far away!"
    },
    {
      id: "depth", title: "Near and far", color: "#e2f8e8", blurb: "Make mountains look miles away with the magic of air.",
      icon: ic(`<rect x="4" y="4" width="64" height="64" fill="#e6f2ff" ${K}/><path d="M4 44L24 20l18 22 12-12 14 14v24H4z" fill="#b7c3e6" ${K}/><path d="M4 56q30-18 64 0v12H4z" fill="#2fb84a" ${K}/>`),
      lines: p("M-10 250L120 120L230 230L350 90L470 220L580 110L810 260V610H-10Z") + p("M-10 340L150 220L300 330L460 200L640 320L810 240V610H-10Z") + p("M-10 430Q200 330 420 420T810 400V610H-10Z") + p("M-10 520Q300 470 810 530V610H-10Z") + sun(680, 70, 30),
      steps: [
        { t: "<p>Far-away things look <b>paler, softer and bluer</b>. That's because there's lots of air between you and them, like a thin blue veil. Artists call it <b>atmospheric perspective</b>.</p><p>Fill the <b>farthest</b> mountains (the top row) with the palest color.</p>", tool: "fill", fill: "solid", color: "#c9d4f2", colors: ["#c9d4f2", "#d8def5", "#e3e8f9"] },
        { t: "<p>The <b>middle</b> mountains are a bit closer, so they're a bit darker and stronger.</p>", tool: "fill", color: "#8f9fd6", colors: ["#8f9fd6", "#7d8fcf", "#9aa9de"] },
        { t: "<p>The hills <b>closest</b> to you have the <b>brightest, strongest</b> colors and the darkest darks. Fill the two front hills.</p>", tool: "fill", color: "#2fb84a", colors: ["#2fb84a", "#0f7a5a", "#8be36b", "#c98a5e"] },
        { t: "<p>One more trick: things in front <b>overlap</b> (cover up) things behind. Draw a big tree or a house on the front hill so it covers part of the mountains!</p>", tool: "marker", colors: ["#0f7a5a", "#7a4a26", C.red, "#ffd400"], fact: "Look out a window on a misty day: the faraway trees really do look pale blue!" }
      ],
      done: "Your picture has real depth!"
    },
    {
      id: "sym", title: "Symmetry", color: "#ffe3f0", blurb: "Use mirror magic to make a butterfly where both sides match.",
      icon: ic(`<path d="M36 36C26 12 6 12 8 26c2 10 14 12 28 10zM36 36c10-24 30-24 28-10-2 10-14 12-28 10zM36 38c-10 4-24 12-18 20 6 6 14-6 18-20zM36 38c10 4 24 12 18 20-6 6-14-6-18-20z" fill="#ff9cc9" ${K}/><path d="M36 14v44" stroke="#7a4cff" stroke-width="2" stroke-dasharray="3 3"/>`),
      lines: e(400, 320, 20, 110) + c(400, 195, 28) + p("M390 170C380 130 360 110 330 100M410 170C420 130 440 110 470 100", F) + c(330, 100, 9) + c(470, 100, 9),
      steps: [
        { t: "<p><b>Symmetry</b> means both halves match, like in a mirror. Butterflies, faces, snowflakes and leaves are all symmetric!</p><p>Mirror magic is <b>on</b>. Use the <span class=\"do\">Marker</span> to draw one big wing on the <b>left</b> side. Watch the other side!</p>", tool: "marker", color: "#1a1428", sym: 2 },
        { t: "<p>Add a smaller bottom wing on the left, and some circles and shapes inside the wings. Every mark gets mirrored.</p>", tool: "marker", sym: 2 },
        { t: "<p>Decorate with the <span class=\"do\">Stamps</span> brush. Try hearts or dots!</p>", tool: "stamp", sym: 2, colors: ["#ff4f8b", "#7a4cff", "#ffd400", "#33c3ff"] },
        { t: "<p>Now color it in with the <span class=\"do\">Fill</span> bucket. To keep it symmetric, use the <b>same color</b> on the matching spot on each side.</p>", tool: "fill", fill: "solid", sym: 0 },
        { t: "<p>Bonus: <b>Snowflake</b> mirror makes 12 copies! Draw little lines near the middle of an empty spot and see what happens. ❄️</p>", tool: "marker", sym: 12, fact: "Real snowflakes always have 6 arms. No two are exactly alike!" }
      ],
      done: "You're a symmetry wizard!"
    },
    {
      id: "pattern", title: "Patterns and texture", color: "#fff2c4", blurb: "Stripes, dots and fuzzy, bumpy, smooth: make a pattern quilt.",
      icon: ic(`<rect x="6" y="6" width="30" height="30" fill="#ff9cc9" ${K}/><rect x="36" y="6" width="30" height="30" fill="#a8e6ff" ${K}/><rect x="6" y="36" width="30" height="30" fill="#fff07a" ${K}/><rect x="36" y="36" width="30" height="30" fill="#b8f0a8" ${K}/><circle cx="16" cy="16" r="3" fill="#fff"/><circle cx="26" cy="26" r="3" fill="#fff"/><path d="M40 10l22 22M40 22l10 10M52 10l10 10" stroke="#fff" stroke-width="3"/>`),
      lines: [0, 1, 2].map(r => [0, 1, 2, 3].map(q => rc(40 + q * 182, 30 + r * 182, 172, 172, 10)).join("")).join("") + heart(222, 300, 110) + star(586, 120, 70, 32) + c(586, 480, 60),
      steps: [
        { t: "<p>A <b>pattern</b> is something that <b>repeats</b>: stripes, dots, zigzags, checks.</p><p>Pick the <span class=\"do\">Fill</span> bucket, then choose a pattern (Dots, Stripes, Checks...) in the bar at the bottom. Fill some squares with it!</p>", tool: "fill", fill: "dots", colors: ["#ff4f8b", "#33c3ff", "#7a4cff", "#2fb84a", "#ff7a1a"] },
        { t: "<p>Tip: fill a square with a <b>Solid</b> color first, then fill it again with a pattern in another color. Two colors look amazing together!</p>", tool: "fill", fill: "solid" },
        { t: "<p><b>Texture</b> is how something would <b>feel</b> if you touched it. Rough? Fuzzy? Smooth?</p><p>Use the <span class=\"do\">Crayon</span> for <b>bumpy</b>, the <span class=\"do\">Spray</span> for <b>fuzzy</b>, and the <span class=\"do\">Marker</span> for <b>smooth</b> in different squares.</p>", tool: "crayon" },
        { t: "<p>Make your <b>own</b> pattern with the <span class=\"do\">Stamps</span> brush in the last empty squares: stamp in a row, then another row!</p>", tool: "stamp", fact: "Patterns are everywhere: zebra stripes, honeycombs, pineapple skin and the bricks on a house." }
      ],
      done: "What a beautiful pattern quilt!"
    },
    {
      id: "comp", title: "Colors that pop", color: "#dff4ff", blurb: "Opposite colors make each other shine. Try it on a fish!",
      icon: ic(`<rect x="4" y="4" width="64" height="64" fill="${C.blue}" ${K}/><path d="M14 36c8-14 28-16 36 0-8 16-28 14-36 0z" fill="${C.orange}" ${K}/><path d="M50 36l12-10v20z" fill="${C.orange}" ${K}/>`),
      lines: rc(20, 20, 760, 560, 16) + p("M200 300C260 180 470 160 560 300C470 440 260 420 200 300Z") + p("M555 300L680 200V400Z") + p("M330 210L380 140L430 200Z", "") + c(270, 280, 16, BK) + p("M330 230C350 280 350 330 330 380M400 220C420 280 420 330 400 390", F) + c(160, 120, 30) + c(110, 200, 18) + c(680, 480, 30) + star(640, 110, 40, 18) + star(120, 470, 34, 15),
      steps: [
        { t: "<p>Colors <b>across</b> from each other on the color wheel are called <b>complementary colors</b>: red & green, blue & orange, yellow & purple.</p><p>Next to each other, they make each other <b>pop</b>! Fill the fish <b>orange</b>.</p>", tool: "fill", fill: "solid", color: C.orange, colors: [C.orange, C.yo] },
        { t: "<p>Now fill the water (the big background) <b>blue</b>, orange's opposite. See how the fish glows?</p>", tool: "fill", color: C.blue, colors: [C.blue, "#33c3ff"] },
        { t: "<p>Try another pair: fill the stars <b>yellow</b> and the bubbles <b>purple</b>. Then use red & green for the fins!</p>", tool: "fill", color: C.yellow, colors: [C.yellow, C.purple, C.red, C.green], fact: "Holiday colors red and green are complementary. That's why Christmas decorations look so bright!" }
      ],
      done: "Your colors really pop!"
    },
    {
      id: "shapes", title: "Draw with shapes", color: "#e7ffe0", blurb: "Every drawing starts with simple shapes. Draw a kitty step by step.",
      icon: ic(`<circle cx="36" cy="30" r="16" fill="none" ${K}/><path d="M24 20l-2-12 10 8M48 20l2-12-10 8" fill="none" ${K}/><ellipse cx="36" cy="56" rx="14" ry="10" fill="none" ${K}/>`),
      lines: "", paper: "white",
      steps: [
        { t: "<p>Artists start with <b>simple shapes</b> and add details later. Let's draw a kitty!</p><p>With the <span class=\"do\">Marker</span>, trace the dashed <b>circle</b>. That's the head.</p>", tool: "marker", color: "#1a1428", guide: c(400, 220, 110) },
        { t: "<p>Two <b>triangles</b> on top make the ears.</p>", tool: "marker", guide: c(400, 220, 110) + p("M318 150L300 60L370 118ZM482 150L500 60L430 118Z") },
        { t: "<p>A big <b>oval</b> under the head makes the body.</p>", tool: "marker", guide: p("M318 150L300 60L370 118ZM482 150L500 60L430 118Z") + c(400, 220, 110) + e(400, 440, 130, 110) },
        { t: "<p>A long curvy line for the <b>tail</b>, and two small ovals for <b>paws</b>.</p>", tool: "marker", guide: e(400, 440, 130, 110) + p("M520 470C620 480 650 380 610 340") + e(350, 540, 40, 18) + e(450, 540, 40, 18) },
        { t: "<p>Now the face: two <b>circles</b> for eyes, a little <b>triangle</b> nose, and lines for whiskers. You drew a cat from shapes!</p><p>Color it in any way you like.</p>", tool: "marker", guide: c(360, 210, 16) + c(440, 210, 16) + p("M388 250h24l-12 14Z") + p("M300 250l-70-10M300 270l-70 10M500 250l70-10M500 270l70 10"), fact: "Try it with other animals: a bear is circles, a fish is an oval and a triangle, a bird is a teardrop!" }
      ],
      done: "You can draw anything with shapes now!"
    },
    {
      id: "lines", title: "Lines have feelings", color: "#ffe3f0", blurb: "Straight, wavy, zigzag, spiral: every line tells a feeling.",
      icon: ic(`<path d="M8 14h56" ${K} fill="none"/><path d="M8 30q7-8 14 0t14 0 14 0 14 0" ${K} fill="none"/><path d="M8 50l7-8 7 8 7-8 7 8 7-8 7 8 7-8" ${K} fill="none"/>`),
      lines: "", paper: "white",
      steps: [
        { t: "<p>Lines can show feelings! A <b>straight line</b> feels calm and strong, like the horizon at sea.</p><p>Trace the top dashed line with the <span class=\"do\">Marker</span>.</p>", tool: "marker", color: "#1a1428", guide: p("M80 90H720") },
        { t: "<p>A <b>wavy line</b> feels gentle and flowing, like water or wind. Trace it smooth and slow.</p>", tool: "marker", guide: p("M80 220Q120 170 160 220T240 220T320 220T400 220T480 220T560 220T640 220T720 220") },
        { t: "<p>A <b>zigzag line</b> feels excited and full of energy, like lightning! Trace it quickly.</p>", tool: "marker", color: "#ff4f8b", guide: p("M80 380L130 320L180 380L230 320L280 380L330 320L380 380L430 320L480 380L530 320L580 380L630 320L680 380L720 330") },
        { t: "<p>A <b>spiral</b> feels dizzy and magical. Trace it round and round!</p>", tool: "marker", color: "#7a4cff", guide: p("M400 500m0 0a10 10 0 0 1 20 0a20 20 0 0 1 -40 0a30 30 0 0 1 60 0a40 40 0 0 1 -80 0a50 50 0 0 1 100 0") },
        { t: "<p>Now try the <span class=\"do\">Fancy pen</span>. It makes lines thick and thin like real calligraphy. Write your name or draw a swirly line in the empty space!</p>", tool: "callig", color: "#1a1428", fact: "Some artists, like Wassily Kandinsky, painted only lines, shapes and colors to show music and feelings." }
      ],
      done: "Your lines are full of feelings!"
    }
  ];
  // the 'light' step-4 chip list: white only
  L[3].steps[3].colors = ["#ffffff", "#fff7d6"];
  window.ART_LESSONS = L;
})();
