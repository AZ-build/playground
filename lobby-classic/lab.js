/* =====================================================================
   THE FORGE (three.js) for the Playground hub
   A sci-fi matter forge prints a piece of each game through a portal
   onto a mag-rail track. index.html imports this file; if anything here
   fails, the menu still works (the stage just shows a fallback).
   ===================================================================== */
import * as T from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { makeConsole } from "./console.js?v=10";

export async function run(stage, PG) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  stage.prepend(renderer.domElement);

  const scene = new T.Scene();
  scene.background = new T.Color(0x040406);
  scene.fog = new T.Fog(0x040406, 18, 34);
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  const camera = new T.PerspectiveCamera(34, 1, .05, 60);
  const target = new T.Vector3();
  scene.add(camera);
  document.documentElement.classList.add("pg3d");   // full-screen 3D: the menu becomes the console desk

  /* ---------- helpers ---------- */
  const keep = m => { m.userData.keep = true; return m; };
  const std = o => keep(new T.MeshStandardMaterial(Object.assign({ envMapIntensity: .6 }, o)));
  const M = {
    steel: std({ color: 0x3a3f47, metalness: .9, roughness: .3 }),
    dark: std({ color: 0x16181d, metalness: .85, roughness: .35 }),
    gloss: std({ color: 0x0b0d11, metalness: .95, roughness: .14, envMapIntensity: 1 }),
    chrome: std({ color: 0xffffff, metalness: 1, roughness: .05, envMapIntensity: 1.4 }),
    gold: std({ color: 0xffc23a, metalness: 1, roughness: .22, emissive: 0x5a3500, emissiveIntensity: .6 }),
    marble: std({ color: 0xefe9dd, metalness: 0, roughness: .55 })
  };
  const glow = (c, i = 2.5) => new T.MeshStandardMaterial({ color: 0, emissive: new T.Color(c), emissiveIntensity: i, roughness: 1 });
  const basic = (c, o) => new T.MeshBasicMaterial(Object.assign({ color: c }, o));
  const additive = (c, o) => basic(c, Object.assign({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }, o));
  const mesh = (g, m, cast = true) => { const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
  const add = (g, o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); g.add(o); return o; };
  const G = () => new T.Group();
  function canvasTex(w, h, draw, repeat) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat); }
    return t;
  }
  const radial = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.35, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const dot = canvasTex(32, 32, (x) => { const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "#fff"); g.addColorStop(.4, "rgba(255,255,255,.8)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 32, 32); });
  // toon shading for the cartoon games (dodo, T-rex, unicorns), same look those games use
  const grad = new T.DataTexture(new Uint8Array([70, 150, 255]), 3, 1, T.RedFormat);
  grad.minFilter = grad.magFilter = T.NearestFilter; grad.needsUpdate = true;
  const toon = (c, o) => new T.MeshToonMaterial(Object.assign({ color: c, gradientMap: grad }, o));
  const inkMat = keep(basic(0x1a1020, { side: T.BackSide }));
  const ink = (m, k = 1.07) => { const o = new T.Mesh(m.geometry, inkMat); o.scale.setScalar(k); m.add(o); return m; };
  const hexRing = (r, tube) => { const g = new T.TorusGeometry(r, tube, 6, 6); g.rotateX(Math.PI / 2); g.rotateY(Math.PI / 2); return g; };
  const strut = (a, b, r, m) => { const d = b.clone().sub(a), o = mesh(new T.CylinderGeometry(r, r, d.length(), 8), m);
    o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return o; };
  function textSprite(txt, { size = 120, color = "#fff", stroke = "#1a1020", font = "'Chakra Petch', sans-serif", w = 256, h = 256, sc = .3, bg } = {}) {
    const t = canvasTex(w, h, (x) => {
      if (bg) bg(x, w, h);
      x.font = `700 ${size}px ${font}`; x.textAlign = "center"; x.textBaseline = "middle";
      if (stroke) { x.lineWidth = size * .14; x.strokeStyle = stroke; x.lineJoin = "round"; x.strokeText(txt, w / 2, h / 2 + size * .04); }
      x.fillStyle = color; x.fillText(txt, w / 2, h / 2 + size * .04); });
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
    s.scale.set(sc * w / h, sc, 1); return s;
  }

  /* ---------- lights ---------- */
  scene.add(new T.HemisphereLight(0x9fb4d0, 0x08080c, .5));
  const key = new T.SpotLight(0xe6eeff, 80, 30, .62, .55, 1.6);
  key.position.set(-2, 8.5, 5.5); key.target.position.set(.5, .6, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0003; key.shadow.normalBias = .02;
  scene.add(key, key.target);
  const rimC = new T.PointLight(0x3ef6ff, 5, 8, 2); rimC.position.set(1.3, 2.4, -1.6); scene.add(rimC);
  const rimM = new T.PointLight(0xff3fb4, 5, 10, 2); rimM.position.set(-4.5, 2.6, -1.2); scene.add(rimM);
  const itemLight = new T.PointLight(0x3ef6ff, 0, 4, 2); scene.add(itemLight);
  const portalLight = new T.PointLight(0x3ef6ff, 2, 4.5, 2); scene.add(portalLight);

  /* ---------- room: poured-concrete station wall, polished concrete floor, a viewport to space ---------- */
  const concImg = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = new URL("./assets/concrete.png", import.meta.url).href; });
  const hsh = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
  function concrete(x, w, h, tone, blot) {
    x.fillStyle = tone; x.fillRect(0, 0, w, h);
    if (concImg) { x.globalAlpha = .55; x.globalCompositeOperation = "overlay"; for (let i = 0; i < w; i += 256) for (let j = 0; j < h; j += 256) x.drawImage(concImg, i, j); x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; }
    for (let i = 0; i < blot; i++) { const r = 20 + hsh(i * 3.1) * 90, g = x.createRadialGradient(0, 0, 0, 0, 0, r); const v = hsh(i * 7.7) > .5 ? 255 : 0;
      g.addColorStop(0, `rgba(${v},${v},${v},.05)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.save(); x.translate(hsh(i) * w, hsh(i * 1.7) * h); x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2); x.restore(); }
    const id = x.getImageData(0, 0, w, h), d = id.data; for (let i = 0; i < d.length; i += 4) { const k = (Math.random() - .5) * 10; d[i] += k; d[i + 1] += k; d[i + 2] += k; } x.putImageData(id, 0, 0);
  }
  // wall: 4 x 2 poured panels per tile (1.6 x 1.9 m each), seams + form-tie holes, bump map for real relief
  const PW = 256, PH = 304, WT = [PW * 4, PH * 2];
  const wallDraw = (bump) => (x, w, h) => {
    if (bump) { x.fillStyle = "#808080"; x.fillRect(0, 0, w, h); } else { concrete(x, w, h, "#55585e", 60);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { x.fillStyle = `rgba(${hsh(i + j * 4) > .5 ? 255 : 0},${hsh(i + j * 4) > .5 ? 255 : 0},${hsh(i + j * 4) > .5 ? 255 : 0},${.03 + hsh(i * 9.7 + j) * .05})`; x.fillRect(i * PW, j * PH, PW, PH); } }
    for (let i = 0; i <= 4; i++) { x.fillStyle = bump ? "#000" : "rgba(0,0,0,.8)"; x.fillRect(i * PW - 3, 0, 6, h); }
    for (let j = 0; j <= 2; j++) { x.fillStyle = bump ? "#000" : "rgba(0,0,0,.8)"; x.fillRect(0, j * PH - 3, w, 6); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) for (const fx of [.25, .75]) for (const fy of [.28, .72]) {
      const hx = i * PW + PW * fx, hy = j * PH + PH * fy; x.fillStyle = bump ? "#101010" : "rgba(0,0,0,.75)"; x.beginPath(); x.arc(hx, hy, 6, 0, 7); x.fill();
      if (!bump) { x.strokeStyle = "rgba(255,255,255,.12)"; x.lineWidth = 1.5; x.beginPath(); x.arc(hx, hy + 1, 7, .15 * Math.PI, .85 * Math.PI); x.stroke(); } }
  };
  const wallMat = new T.MeshStandardMaterial({ map: canvasTex(...WT, wallDraw(false), [40 / 6.4, 14 / 3.8]), bumpMap: canvasTex(...WT, wallDraw(true), [40 / 6.4, 14 / 3.8]), bumpScale: 3, roughness: .88, metalness: 0, envMapIntensity: .25 });
  wallMat.bumpMap.colorSpace = T.NoColorSpace;
  const wall = mesh(new T.PlaneGeometry(40, 14), wallMat, false); wall.position.set(0, 7, -3.6); scene.add(wall);
  // polished concrete floor, saw-cut into 2 m slabs; low roughness so the neon and lights reflect in it
  const floorMat = new T.MeshStandardMaterial({ map: canvasTex(512, 512, (x, w, h) => { concrete(x, w, h, "#2c2e33", 40);
    x.fillStyle = "rgba(0,0,0,.85)"; x.fillRect(0, 0, w, 3); x.fillRect(0, 0, 3, h); x.fillStyle = "rgba(255,255,255,.05)"; x.fillRect(0, 3, w, 1); x.fillRect(3, 0, 1, h); }, [20, 20]),
    roughness: .26, metalness: .25, envMapIntensity: .5 });
  const floor = mesh(new T.PlaneGeometry(40, 40), floorMat, false); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  // wall/floor junction: a steel kick plate and the long cyan strip that runs along the whole wall (like Bounce Lab)
  add(scene, mesh(new T.BoxGeometry(40, .28, .08), M.dark, false), 0, .14, -3.56);
  const wallStripMat = glow(0x3ef6ff, 2.2);
  add(scene, mesh(new T.BoxGeometry(40, .025, .03), wallStripMat, false), 0, 1.55, -3.55);
  const washTex = canvasTex(16, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(.5, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  add(scene, new T.Mesh(new T.PlaneGeometry(40, .9), additive(0x3ef6ff, { map: washTex, opacity: .14 })), 0, 1.55, -3.58);
  // neon tube fixtures bolted to the wall, each washing light onto the concrete
  const tubes = [];
  for (const [c, x, y, len, vert] of [[0xff3fb4, -5.2, 3.3, 2.6, 0], [0x3ef6ff, 6.3, 3.0, 2.2, 1], [0xffaa33, -8.4, 2.6, 1.8, 1], [0x3ef6ff, 9.5, 4.2, 2.8, 0]]) {
    const g = add(scene, G(), x, y, -3.5); if (vert) g.rotation.z = Math.PI / 2;
    const m = glow(c, 2.6); add(g, mesh(new T.CapsuleGeometry(.028, len, 4, 10), m, false)).rotation.z = Math.PI / 2;
    for (const s2 of [-1, 1]) add(g, mesh(new T.BoxGeometry(.05, .1, .1), M.dark), s2 * len * .42, 0, -.03);
    const w = add(g, new T.Mesh(new T.PlaneGeometry(len + 1.4, 1.4), additive(c, { map: radial, opacity: .22 })), 0, 0, -.06);
    tubes.push({ m, w, base: 2.6 });
  }
  // space-station viewport: a deep steel-framed window looking out at stars and a slow planet
  const VW = 3.4, VH = 1.5, vp = add(scene, G(), -2.9, 3.35, -3.22);
  const spaceTex = canvasTex(1024, 512, (x, w, h) => { x.fillStyle = "#020309"; x.fillRect(0, 0, w, h);
    const n = x.createRadialGradient(w * .3, h * .4, 10, w * .3, h * .4, w * .45); n.addColorStop(0, "rgba(90,60,170,.55)"); n.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = n; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const b = Math.random(); x.fillStyle = `rgba(${200 + b * 55},${210 + b * 45},255,${.45 + b * .55})`; const s = b > .97 ? 3 : b > .8 ? 2 : 1.3; x.fillRect(Math.random() * w, Math.random() * h, s, s); } }, [1, 1]);
  spaceTex.wrapS = T.RepeatWrapping;
  const space = add(vp, new T.Mesh(new T.PlaneGeometry(VW, VH), basic(0xffffff, { map: spaceTex, toneMapped: false })), 0, 0, -.32);
  spaceTex.repeat.set(VW / VH / 2, 1);
  const planet = add(vp, new T.Mesh(new T.CircleGeometry(1.1, 64), basic(0xffffff, { transparent: true, toneMapped: false, map: canvasTex(512, 512, (x, w, h) => {
    x.beginPath(); x.arc(256, 256, 250, 0, 7); x.clip();
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#5fa8d8"); g.addColorStop(.45, "#2a4f8a"); g.addColorStop(1, "#05070f"); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(255,255,255,${.04 + Math.random() * .08})`; x.fillRect(0, 40 + i * 32 + Math.random() * 10, w, 6 + Math.random() * 10); }
    const sh = x.createRadialGradient(360, 360, 60, 330, 330, 330); sh.addColorStop(0, "rgba(0,0,0,0)"); sh.addColorStop(.6, "rgba(0,0,0,.6)"); sh.addColorStop(1, "rgba(0,0,0,.95)"); x.fillStyle = sh; x.fillRect(0, 0, w, h); }) })), .75, -.55, -.3);
  // the planet is clipped to the window opening
  renderer.localClippingEnabled = true;
  const vx = vp.position.x, vy = vp.position.y, clip = [new T.Plane(new T.Vector3(1, 0, 0), -(vx - VW / 2)), new T.Plane(new T.Vector3(-1, 0, 0), vx + VW / 2),
    new T.Plane(new T.Vector3(0, 1, 0), -(vy - VH / 2)), new T.Plane(new T.Vector3(0, -1, 0), vy + VH / 2)];
  planet.material.clippingPlanes = clip;
  for (const [w2, h2, d, xx, yy, zz] of [[VW + .24, .12, .4, 0, VH / 2 + .06, -.12], [VW + .24, .12, .4, 0, -VH / 2 - .06, -.12], [.12, VH, .4, -VW / 2 - .06, 0, -.12], [.12, VH, .4, VW / 2 + .06, 0, -.12]]) add(vp, mesh(new T.BoxGeometry(w2, h2, d), M.steel), xx, yy, zz);
  for (const [xx, yy, ww, hh] of [[0, -VH / 2 - .1, VW + .5, .06], [0, VH / 2 + .1, VW + .5, .06]]) add(vp, mesh(new T.BoxGeometry(ww, hh, .08), M.dark), xx, yy, .02);
  add(vp, mesh(new T.BoxGeometry(VW + .5, VH + .5, .3), M.dark, false), 0, 0, -.5);
  add(vp, mesh(new T.BoxGeometry(.05, VH, .05), M.dark), -VW / 6, 0, -.05); add(vp, mesh(new T.BoxGeometry(.05, VH, .05), M.dark), VW / 6, 0, -.05);
  add(vp, new T.Mesh(new T.PlaneGeometry(VW, VH), new T.MeshPhysicalMaterial({ color: 0x223344, transparent: true, opacity: .12, roughness: .05, metalness: .1, envMapIntensity: 1.5 })), 0, 0, -.06);
  add(vp, mesh(new T.BoxGeometry(VW + .2, .02, .03), glow(0x3ef6ff, 1.6), false), 0, -VH / 2 - .17, .07);
  const streak = add(vp, new T.Mesh(new T.PlaneGeometry(.5, .012), additive(0xffffff, { opacity: 0, clippingPlanes: clip })), 0, 0, -.31);
  // ceiling: dark structural beams receding toward the wall for depth
  for (let z = -3.2; z < 3; z += 1.5) add(scene, mesh(new T.BoxGeometry(40, .35, .22), M.dark, false), 0, 7.2, z);
  const wallWash = [];
  for (const x of [-5.5, -1, 3.6, 8]) { const sp = new T.SpotLight(0xd6e2ff, 28, 12, .45, .8, 1.4); sp.position.set(x, 6.8, -2.2); sp.target.position.set(x, 1.5, -3.6); scene.add(sp, sp.target); wallWash.push(sp); }

  /* ---------- layout ---------- */
  const DECK_Y = .85, TRACK_L = -4.9, PORTAL_X = 2.55, FORGE_X = 3.95, STOP_X = -.55, HOVER = .16;
  const TLEN = PORTAL_X + .3 - TRACK_L, TMID = (TRACK_L + PORTAL_X + .3) / 2, TW = 1.3;
  const accent = new T.Color(0x3ef6ff);           // follows the selected game
  const accentMats = [];                          // materials that take the accent colour
  const tint = (m) => { accentMats.push(m); return m; };

  /* ---------- mag-rail track ---------- */
  const track = G(); scene.add(track);
  add(track, mesh(new RoundedBoxGeometry(TLEN, .14, TW, 3, .05), M.gloss), TMID, DECK_Y - .07);
  add(track, mesh(new RoundedBoxGeometry(TLEN - .1, .06, TW - .5, 2, .02), M.dark, false), TMID, DECK_Y - .17);
  // a real rubber belt with cross ribs, running on rollers, with thin neon guide lines either side
  const chevTex = canvasTex(64, 256, (x, w, h) => { x.fillStyle = "#17181b"; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * .04})`; x.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
    x.fillStyle = "#26282d"; x.fillRect(0, 0, 18, h); x.fillStyle = "rgba(0,0,0,.6)"; x.fillRect(18, 0, 5, h); x.fillStyle = "rgba(255,255,255,.06)"; x.fillRect(0, 0, 2, h); }, [TLEN / .28, 1]);
  const lane = add(track, mesh(new T.PlaneGeometry(TLEN - .25, TW - .34), new T.MeshStandardMaterial({ map: chevTex, roughness: .78, metalness: .05 }), false), TMID, DECK_Y + .004);
  lane.rotation.x = -Math.PI / 2;
  const laneEdge = tint(glow(0x3ef6ff, 1.8));
  for (const z of [-1, 1]) add(track, mesh(new T.BoxGeometry(TLEN - .3, .008, .014), laneEdge, false), TMID, DECK_Y + .005, z * (TW / 2 - .16));
  for (const s of [-1, 1]) {
    const r = add(track, mesh(new T.CapsuleGeometry(.055, TLEN - .12, 6, 16), M.steel), TMID, DECK_Y + .05, s * (TW / 2 - .04)); r.rotation.z = Math.PI / 2;
    add(track, mesh(new T.BoxGeometry(TLEN - .2, .02, .02), tint(glow(0x3ef6ff, 2.4)), false), TMID, DECK_Y - .15, s * (TW / 2 - .01));
  }
  // chase lights along both rails
  const NODES = Math.floor((TLEN - .4) / .38), nodeX = [];
  const nodes = new T.InstancedMesh(new T.BoxGeometry(.07, .012, .03), basic(0xffffff, { toneMapped: false }), NODES * 2);
  const tmpM = new T.Matrix4(), tmpC = new T.Color();
  for (let i = 0; i < NODES; i++) { const x = TRACK_L + .3 + i * .38; nodeX.push(x);
    for (const s of [0, 1]) { tmpM.makeTranslation(x, DECK_Y + .108, (s ? 1 : -1) * (TW / 2 - .04)); nodes.setMatrixAt(i * 2 + s, tmpM); nodes.setColorAt(i * 2 + s, tmpC.set(0)); } }
  track.add(nodes);
  // hover pylons
  for (let x = TRACK_L + .9; x < PORTAL_X - .8; x += 2.3) {
    const p = add(track, mesh(new T.CylinderGeometry(.09, .17, DECK_Y - .24, 6), M.dark), x, (DECK_Y - .24) / 2);
    const foot = add(track, mesh(hexRing(.32, .012), tint(glow(0x3ef6ff, 1.6)), false), x, .012);
    add(track, new T.Mesh(new T.PlaneGeometry(.9, .9), tint(additive(0x3ef6ff, { map: radial, opacity: .18 }))), x, .006).rotation.x = -Math.PI / 2;
  }
  const underGlow = add(track, new T.Mesh(new T.PlaneGeometry(TLEN, 2.2), tint(additive(0x3ef6ff, { opacity: .12, map: canvasTex(16, 64, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(.5, "#fff"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, w, h); }) }))), TMID, .008);
  underGlow.rotation.x = -Math.PI / 2;
  // recycler gate at the far end: old items shrink into it
  const gate = G(); add(track, gate, TRACK_L + .25, DECK_Y + .7);
  const gateRing = add(gate, mesh(new T.TorusGeometry(.78, .07, 12, 6), M.dark)); gateRing.rotation.y = Math.PI / 2; gateRing.rotation.x = Math.PI / 6;
  const gateGlow = add(gate, mesh(new T.TorusGeometry(.7, .015, 6, 6), tint(glow(0x3ef6ff, 2)), false)); gateGlow.rotation.copy(gateRing.rotation);
  // display pad where the item stops
  const pad = G(); add(scene, pad, STOP_X, DECK_Y + .004);
  const padRing = add(pad, mesh(hexRing(.66, .016), tint(glow(0x3ef6ff, 2.2)), false));
  const padRing2 = add(pad, mesh(hexRing(.52, .006), tint(glow(0x3ef6ff, 1.4)), false));
  const padDisc = add(pad, new T.Mesh(new T.CircleGeometry(.66, 6), tint(additive(0x3ef6ff, { map: radial, opacity: .25 }))), 0, .002); padDisc.rotation.set(-Math.PI / 2, 0, Math.PI / 6);
  const scanRing = add(pad, new T.Mesh(hexRing(.62, .008), additive(0x3ef6ff, { opacity: 0 })));
  const beam = add(scene, new T.Mesh(new T.CylinderGeometry(.6, .64, 1.7, 6, 1, true), additive(0x3ef6ff, { opacity: 0, side: T.DoubleSide,
    map: canvasTex(4, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(255,255,255,.55)"); x.fillStyle = g; x.fillRect(0, 0, w, h); }) })),
    STOP_X, DECK_Y + .85);
  beam.rotation.y = Math.PI / 6;

  /* ---------- the forge ---------- */
  const stripMat = tint(glow(0x3ef6ff, 2.6));
  const forge = G(); forge.position.x = FORGE_X; scene.add(forge);
  const plinth = add(forge, mesh(new T.CylinderGeometry(1.75, 1.95, .3, 6), M.dark), 0, .15);
  add(forge, mesh(hexRing(1.86, .02), tint(glow(0x3ef6ff, 2.2)), false), 0, .2);
  add(forge, mesh(hexRing(1.7, .012), tint(glow(0x3ef6ff, 1.2)), false), 0, .305);
  const towerH = 3.0, tb = 1.22, tt = .92;
  const tower = add(forge, mesh(new T.CylinderGeometry(tt, tb, towerH, 6), M.gloss), 0, .3 + towerH / 2);
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3;
    forge.add(strut(new T.Vector3(Math.sin(a) * tb * 1.005, .32, Math.cos(a) * tb * 1.005), new T.Vector3(Math.sin(a) * tt * 1.005, .3 + towerH, Math.cos(a) * tt * 1.005), .018, stripMat)); }
  const bands = [];
  for (const [y, i] of [[.95, 1], [1.75, 1], [2.55, 1]]) { const r = tb + (tt - tb) * ((y - .3) / towerH);
    const m = tint(glow(0x3ef6ff, i)); bands.push(m); const b = add(forge, mesh(new T.TorusGeometry(r * 1.01, .012, 4, 6), m, false), 0, y); b.rotation.x = Math.PI / 2; b.rotation.z = Math.PI / 2; }
  // crown with a floating energy core
  add(forge, mesh(new T.CylinderGeometry(.62, tt, .22, 6), M.steel), 0, .3 + towerH + .11);
  const coreMat = tint(glow(0x3ef6ff, 2.4));
  const core = add(forge, mesh(new T.IcosahedronGeometry(.26, 2), coreMat, false), 0, 4.05);
  const coreShell = add(forge, new T.Mesh(new T.IcosahedronGeometry(.38, 1), tint(additive(0x3ef6ff, { wireframe: true, opacity: .35 }))), 0, 4.05);
  const halo = add(forge, new T.Sprite(new T.SpriteMaterial({ map: radial, color: 0x3ef6ff, transparent: true, opacity: .35, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })), 0, 4.05);
  accentMats.push(halo.material); halo.scale.setScalar(1.6);
  const crownRings = [];
  for (const [r, tilt] of [[.62, .5], [.78, -.35]]) { const g = add(forge, G(), 0, 4.05); g.rotation.x = Math.PI / 2 + tilt;
    add(g, mesh(new T.TorusGeometry(r, .03, 8, 64), M.steel)); add(g, mesh(new T.TorusGeometry(r, .036, 4, 64, .7), tint(glow(0x3ef6ff, 2.4)), false)); crownRings.push(g); }
  add(forge, new T.Mesh(new T.CylinderGeometry(.05, .12, .5, 12, 1, true), tint(additive(0x3ef6ff, { opacity: .5, side: T.DoubleSide }))), 0, 3.72);
  // the portal: a heavy "matter injector" hanging from the ceiling, with a mechanical iris that opens to drop the parts
  const PORTAL_Y = DECK_Y + 2.5, PR = .82, DROP_X = 1.75, HR = PR * 1.42;
  const portal = G(); portal.position.set(DROP_X, PORTAL_Y, 0); portal.rotation.x = .42; scene.add(portal);
  const hexHole = (rO, rI) => { const sh = new T.Shape(); for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; k ? sh.lineTo(Math.cos(a) * rO, Math.sin(a) * rO) : sh.moveTo(Math.cos(a) * rO, Math.sin(a) * rO); }
    const h = new T.Path(); h.absarc(0, 0, rI, 0, Math.PI * 2, true); sh.holes.push(h); return sh; };
  const plateGeo = (rO, rI, d) => { const g = new T.ExtrudeGeometry(hexHole(rO, rI), { depth: d, bevelEnabled: true, bevelSize: .018, bevelThickness: .018, bevelSegments: 2, curveSegments: 48 }); g.rotateX(-Math.PI / 2); return g; };
  const brushed = std({ color: 0x5b6069, metalness: .85, roughness: .32, map: canvasTex(256, 256, (x, w, h) => { x.fillStyle = "#9aa0a8"; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) { x.strokeStyle = `rgba(${Math.random() > .5 ? 255 : 0},${Math.random() > .5 ? 255 : 0},${Math.random() > .5 ? 255 : 0},.05)`; x.beginPath(); const r = Math.random() * 128; x.arc(128, 128, r, 0, 7); x.stroke(); } }) });
  add(portal, mesh(plateGeo(HR, PR, .07), brushed), 0, .05);                       // top plate
  add(portal, mesh(plateGeo(HR, PR * .97, .05), M.dark), 0, -.2);                 // bottom plate
  const wallBand = add(portal, mesh(new T.CylinderGeometry(HR * .985, HR * .985, .2, 6, 1, true), std({ color: 0xffffff, metalness: .4, roughness: .5, side: T.DoubleSide,
    map: canvasTex(512, 32, (x, w, h) => { x.fillStyle = "#2b2e35"; x.fillRect(0, 0, w, h); x.fillStyle = "#f5b700"; for (let i = 0; i < w; i += 26) { x.beginPath(); x.moveTo(i, h); x.lineTo(i + 12, h); x.lineTo(i + 12 + 14, 4); x.lineTo(i + 14, 4); x.fill(); }
      x.fillStyle = "#151515"; x.fillRect(0, 0, w, 4); x.fillRect(0, h - 3, w, 3); }) })), 0, -.06);
  wallBand.rotation.y = Math.PI / 6;
  wallBand.material.map.repeat.set(3, 1); wallBand.material.map.wrapS = T.RepeatWrapping;
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6;
    add(portal, mesh(new T.CylinderGeometry(.05, .05, .32, 12), M.steel), Math.cos(a) * HR, -.06, -Math.sin(a) * HR);                       // corner posts
    add(portal, mesh(new T.SphereGeometry(.035, 12, 8), tint(glow(0x3ef6ff, 2.4)), false), Math.cos(a) * HR, .13, -Math.sin(a) * HR); }   // corner lights
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; add(portal, mesh(new T.CylinderGeometry(.018, .018, .02, 6), M.chrome, false), Math.cos(a) * PR * 1.13, .14, Math.sin(a) * PR * 1.13); }
  const rimMat = tint(glow(0x3ef6ff, 3));
  add(portal, mesh(new T.TorusGeometry(PR * 1.01, .02, 8, 96), rimMat, false), 0, .135).rotation.x = Math.PI / 2;
  add(portal, mesh(new T.TorusGeometry(PR * .97, .014, 8, 96), rimMat, false), 0, -.22).rotation.x = Math.PI / 2;
  const label = add(portal, new T.Mesh(new T.PlaneGeometry(.75, .1), new T.MeshBasicMaterial({ transparent: true, map: canvasTex(512, 64, (x) => { x.font = "700 44px 'Chakra Petch', sans-serif"; x.fillStyle = "#d8e2ea"; x.fillText("MATTER INJECTOR 01", 6, 48); }) })), 0, .126, PR * 1.27);
  label.rotation.x = -Math.PI / 2;
  // iris: 10 overlapping steel blades that swing out from pivots hidden between the plates
  const iris = [], NB = 10, RP = PR * 1.2, BL_ = PR * 1.32;
  const bladeShape = new T.Shape(); bladeShape.moveTo(0, -.11); bladeShape.quadraticCurveTo(-BL_ * .55, -.16, -BL_, -.02); bladeShape.lineTo(-BL_ * .98, .1); bladeShape.quadraticCurveTo(-BL_ * .5, .3, 0, .13); bladeShape.lineTo(0, -.11);
  const bladeGeo = new T.ExtrudeGeometry(bladeShape, { depth: .012, bevelEnabled: false, curveSegments: 10 }); bladeGeo.rotateX(-Math.PI / 2);
  const bladeMat = std({ color: 0x3a3e46, metalness: .9, roughness: .26, envMapIntensity: 1.1 });
  for (let i = 0; i < NB; i++) { const a = i / NB * Math.PI * 2, p = add(portal, G(), Math.cos(a) * RP, -.06 + (i % 2) * .014, Math.sin(a) * RP);
    p.userData.a = a; add(p, mesh(bladeGeo, bladeMat, false)); iris.push(p); }
  let irisOpen = .15;
  function setIris(o) { iris.forEach(p => p.rotation.y = -p.userData.a + .62 - o * 1.1); }
  setIris(irisOpen);
  const segs = add(portal, G());   // (kept for the spin animation; the bolts ring)
  const swirl = (arms, seed) => canvasTex(512, 512, (x, w, h) => {
    const c = w / 2; x.translate(c, c);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, c); g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(.25, "rgba(255,255,255,.25)"); g.addColorStop(.85, "rgba(255,255,255,.08)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, c, 0, 7); x.fill();
    x.lineCap = "round";
    for (let a = 0; a < arms; a++) for (let k = 0; k < 60; k++) { const t = k / 60, r = 18 + t * (c - 26), th = a / arms * Math.PI * 2 + t * (3.2 + seed);
      x.strokeStyle = `rgba(255,255,255,${(1 - t) * .55})`; x.lineWidth = 2 + (1 - t) * 7; x.beginPath(); x.arc(0, 0, r, th, th + .22); x.stroke(); }
  });
  // the energy inside, seen through the iris
  const horizon = [], hzMats = [];
  for (const [arms, seed, op, y] of [[5, 0, .7, -.1], [3, 1.4, .5, -.13]]) { const m = tint(additive(0x3ef6ff, { map: swirl(arms, seed), opacity: op, side: T.DoubleSide }));
    m.userData.base = op; hzMats.push(m); const d = add(portal, new T.Mesh(new T.CircleGeometry(PR * .98, 64), m), 0, y); d.rotation.x = -Math.PI / 2; horizon.push(d); }
  add(portal, new T.Mesh(new T.CircleGeometry(PR * .98, 64), basic(0x020306)), 0, -.09).rotation.x = Math.PI / 2;
  add(portal, mesh(new T.CylinderGeometry(PR * 1.0, PR * 1.0, .3, 48, 1, true), std({ color: 0x15171b, metalness: .7, roughness: .4, side: T.BackSide }), false), 0, -.05);
  // hydraulic hangers up to the ceiling
  for (let k = 0; k < 6; k += 2) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; portal.updateMatrixWorld(true);
    const p0 = portal.localToWorld(new T.Vector3(Math.cos(a) * HR, .1, -Math.sin(a) * HR)), p1 = new T.Vector3(p0.x, 7.1, p0.z - .3), pm = p0.clone().lerp(p1, .45);
    scene.add(strut(p0, pm, .055, M.steel)); scene.add(strut(pm.clone().addScaledVector(p1.clone().sub(p0).normalize(), -.15), p1, .08, M.dark)); }

  // gantry boom from the forge tower to the portal, with matter pulses running along it
  const boomA = new T.Vector3(FORGE_X - .9, PORTAL_Y + .32, 0), boomB = new T.Vector3(DROP_X + HR - .1, PORTAL_Y + .32, 0), BL = boomA.x - boomB.x;
  add(scene, mesh(new RoundedBoxGeometry(BL, .2, .34, 2, .05), M.steel), (boomA.x + boomB.x) / 2, boomA.y);
  add(scene, mesh(new T.BoxGeometry(BL, .02, .02), stripMat, false), (boomA.x + boomB.x) / 2, boomA.y - .1, .17);
  for (let x = boomB.x + .5; x < boomA.x - .2; x += .55) { const d = add(scene, mesh(new T.BoxGeometry(.04, .3, .04), M.dark), x, boomA.y - .22, .12); d.rotation.z = .6; }
  const pipe = add(scene, mesh(new T.CylinderGeometry(.06, .06, BL, 12), M.dark), (boomA.x + boomB.x) / 2, boomA.y + .17, -.05); pipe.rotation.z = Math.PI / 2;
  add(scene, mesh(new T.CylinderGeometry(.08, .1, .45, 6), M.steel), boomB.x - .05, PORTAL_Y + .1);
  const pulses = []; for (let i = 0; i < 6; i++) { const p = add(scene, new T.Sprite(new T.SpriteMaterial({ map: dot, color: 0x3ef6ff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })), 0, boomA.y + .17, -.05);
    accentMats.push(p.material); p.scale.setScalar(.22); p.userData.o = i / 6; pulses.push(p); }
  const chute = add(scene, new T.Mesh(new T.CylinderGeometry(.42, .5, PORTAL_Y - DECK_Y, 6, 1, true), tint(additive(0x3ef6ff, { opacity: 0, side: T.DoubleSide,
    map: canvasTex(4, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(255,255,255,.7)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, w, h); }) }))),
    DROP_X, (PORTAL_Y + DECK_Y) / 2);
  portalLight.position.set(DROP_X, PORTAL_Y - .5, .3);
  // finish line just before the display spot
  const finMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .5, emissive: 0xffffff, emissiveIntensity: .25, map: canvasTex(64, 256, (x, w, h) => {
    for (let j = 0; j < 16; j++) for (let i = 0; i < 4; i++) { x.fillStyle = (i + j) % 2 ? "#111" : "#eee"; x.fillRect(i * 16, j * 16, 16, 16); } }) });
  finMat.emissiveMap = finMat.map;
  const finLine = add(scene, new T.Mesh(new T.PlaneGeometry(.16, TW - .22), finMat), STOP_X + .95, DECK_Y + .006); finLine.rotation.x = -Math.PI / 2; finLine.receiveShadow = true;

  /* ---------- two industrial robot arms on rails (one behind the track, one in front) ---------- */
  const L1 = 1.2, L2 = 1.1, HAND = .3;
  const paint = std({ color: 0x4a4f58, metalness: .7, roughness: .28, envMapIntensity: .9 });
  const graphite = std({ color: 0x2b2e35, metalness: .6, roughness: .38 });
  const rubber = std({ color: 0x0e0f12, metalness: 0, roughness: .75 });
  const orange = std({ color: 0xff7a1a, metalness: .2, roughness: .45 });
  const hazard = canvasTex(256, 32, (x, w, h) => { x.fillStyle = "#f5b700"; x.fillRect(0, 0, w, h); x.fillStyle = "#151515";
    for (let i = -h; i < w; i += 28) { x.beginPath(); x.moveTo(i, h); x.lineTo(i + 14, h); x.lineTo(i + 14 + h, 0); x.lineTo(i + h, 0); x.fill(); } });
  function linkGeo(len, h0, h1, depth) {
    const sh = new T.Shape(); sh.absarc(0, 0, h0 / 2, Math.PI / 2, Math.PI * 1.5); sh.lineTo(len, -h1 / 2); sh.absarc(len, 0, h1 / 2, -Math.PI / 2, Math.PI / 2); sh.lineTo(0, h0 / 2);
    const g = new T.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 3, curveSegments: 16 }); g.translate(0, 0, -depth / 2); return g; }
  const decal = (txt) => new T.MeshBasicMaterial({ transparent: true, map: canvasTex(256, 64, (x) => { x.font = "700 44px 'Chakra Petch', sans-serif"; x.fillStyle = "#c9d2dc"; x.fillText(txt, 8, 48);
    x.fillStyle = "#ff7a1a"; x.fillRect(200, 18, 46, 30); }) });
  for (const z of [-1.08, 1.12]) {   // floor rails the arms slide on
    for (const dz of [-.16, .16]) add(scene, mesh(new T.BoxGeometry(6.6, .06, .06), M.steel), -.6, .06, z + dz);
    add(scene, mesh(new T.BoxGeometry(6.6, .03, .44), graphite), -.6, .015, z);
    add(scene, mesh(new T.BoxGeometry(6.6, .008, .015), tint(glow(0x3ef6ff, 1.4)), false), -.6, .035, z + (z > 0 ? .23 : -.23));
  }
  function makeArm(side, z, name) {
    const root = add(scene, G(), STOP_X + side * 1.2, 0, z);
    const car = add(root, mesh(new RoundedBoxGeometry(.62, .14, .5, 2, .03), graphite), 0, .13);
    for (const s2 of [-1, 1]) add(car, mesh(new T.BoxGeometry(.62, .05, .012), basic(0xffffff, { map: hazard })), 0, 0, s2 * .252);
    add(root, mesh(new T.CylinderGeometry(.2, .24, DECK_Y - .5, 24), graphite), 0, .2 + (DECK_Y - .5) / 2);
    add(root, mesh(new T.CylinderGeometry(.25, .25, .06, 24), M.steel), 0, DECK_Y - .3);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(root, mesh(new T.CylinderGeometry(.016, .016, .03, 8), M.chrome, false), Math.cos(a) * .21, DECK_Y - .26, Math.sin(a) * .21); }
    const yaw = add(root, G(), 0, DECK_Y - .27);
    add(yaw, mesh(new T.CylinderGeometry(.21, .25, .3, 32), paint), 0, .15);
    add(yaw, mesh(new T.TorusGeometry(.23, .012, 6, 40), tint(glow(0x3ef6ff, 2)), false), 0, .06).rotation.x = Math.PI / 2;
    add(yaw, mesh(new RoundedBoxGeometry(.2, .22, .26, 2, .05), paint), -.2, .26);
    add(yaw, mesh(new T.CylinderGeometry(.08, .08, .18, 20), graphite), -.24, .22, 0).rotation.x = Math.PI / 2;
    const sh = add(yaw, G(), 0, .42);
    for (const s2 of [-1, 1]) { add(sh, mesh(new T.CylinderGeometry(.17, .17, .06, 32), graphite), 0, 0, s2 * .14).rotation.x = Math.PI / 2;
      add(sh, mesh(new T.CylinderGeometry(.1, .1, .03, 24), M.steel), 0, 0, s2 * .185).rotation.x = Math.PI / 2; }
    add(sh, mesh(new T.CylinderGeometry(.09, .09, .2, 20), graphite), 0, 0, .27).rotation.x = Math.PI / 2;
    add(sh, mesh(new T.CylinderGeometry(.095, .095, .03, 20), orange), 0, 0, .37).rotation.x = Math.PI / 2;
    add(sh, mesh(linkGeo(L1, .3, .19, .2), paint));
    for (const s2 of [-1, 1]) { const d = add(sh, new T.Mesh(new T.PlaneGeometry(.5, .125), decal(name)), L1 * .45, .02, s2 * .124); if (s2 < 0) d.rotation.y = Math.PI; }
    add(sh, mesh(new T.BoxGeometry(L1 * .5, .014, .012), stripMat, false), L1 * .45, -.08, .124);
    add(sh, mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-.12, .12, -.08), new T.Vector3(.2, .2, -.13), new T.Vector3(L1 * .55, .17, -.13), new T.Vector3(L1 - .1, .14, -.12)]), 24, .022, 6), rubber));
    const el = add(sh, G(), L1);
    add(el, mesh(new T.CylinderGeometry(.12, .12, .26, 28), graphite)).rotation.x = Math.PI / 2;
    add(el, mesh(new T.CylinderGeometry(.07, .07, .02, 20), M.steel), 0, 0, .14).rotation.x = Math.PI / 2;
    add(el, mesh(new RoundedBoxGeometry(.26, .17, .17, 2, .04), paint), -.18, 0);
    add(el, mesh(new T.CylinderGeometry(.07, .07, .14, 20), orange), -.33, 0).rotation.z = Math.PI / 2;
    add(el, mesh(linkGeo(L2, .19, .12, .15), paint));
    add(el, mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(.05, .11, -.08), new T.Vector3(L2 * .5, .1, -.1), new T.Vector3(L2 - .08, .08, -.08)]), 20, .016, 6), rubber));
    const wr = add(el, G(), L2);
    add(wr, mesh(new T.SphereGeometry(.075, 20, 14), graphite));
    add(wr, mesh(new T.CylinderGeometry(.065, .07, .1, 24), paint), .07).rotation.z = Math.PI / 2;
    add(wr, mesh(new T.CylinderGeometry(.07, .07, .02, 24), M.chrome), .13).rotation.z = Math.PI / 2;
    add(wr, mesh(new T.TorusGeometry(.07, .008, 6, 32), stripMat, false), .125).rotation.y = Math.PI / 2;
    add(wr, mesh(new RoundedBoxGeometry(.08, .1, .24, 2, .02), graphite), .18);
    const fingers = [];
    for (const z2 of [-1, 1]) { const f = add(wr, G(), .2, 0, z2 * .08);
      add(f, mesh(new RoundedBoxGeometry(.13, .05, .028, 2, .01), M.steel), .06);
      add(f, mesh(new T.BoxGeometry(.06, .052, .012), rubber), .1, 0, -z2 * .018); fingers.push(f); }
    // counterbalance piston between turret and upper arm
    const barrel = add(scene, mesh(new T.CylinderGeometry(.045, .045, 1, 16), graphite)), rod = add(scene, mesh(new T.CylinderGeometry(.022, .022, 1, 12), M.chrome));
    const arm = { side, z, root, yaw, sh, el, wr, fingers, barrel, rod, grip: 0, ha: -Math.PI / 2, roll: 0, look: null, cur: new T.Vector3(), job: null, park: STOP_X + side * 1.2, off: side * .5 };
    arm.cur.set(arm.park, DECK_Y + 1.4, z * .5); return arm;
  }
  const arms = [makeArm(-1, -1.08, "R-01"), makeArm(1, 1.12, "R-02")];
  arms[0].park = DROP_X - .9; arms[1].park = DROP_X + .4;   // both wait at the start, by the portal   // the near arm waits off to the side so it never hides the finished piece
  const _v = new T.Vector3(), _w = new T.Vector3(), _a = new T.Vector3(), _b = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
  function place(m, a, b) { _v.subVectors(b, a); const l = _v.length(); m.position.copy(a).addScaledVector(_v, .5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(Y, _v.normalize()); }
  function solve(arm, tip, ha = -Math.PI / 2, roll = 0) {   // two-bone IK; ha = hand pitch (-90deg = pointing down)
    arm.root.updateMatrixWorld(true); const sw = arm.sh.getWorldPosition(_w);
    let hx = tip.x - sw.x, hz = tip.z - sw.z; const hl = Math.hypot(hx, hz) || 1; hx /= hl; hz /= hl;
    const wx = tip.x - hx * Math.cos(ha) * HAND, wy = tip.y - Math.sin(ha) * HAND, wz = tip.z - hz * Math.cos(ha) * HAND, dx = wx - sw.x, dz = wz - sw.z, r = Math.hypot(dx, dz), h = wy - sw.y;
    arm.yaw.rotation.y = Math.atan2(-dz, dx);
    const D = Math.min(L1 + L2 - .002, Math.max(.2, Math.hypot(r, h)));
    const elbow = Math.acos(T.MathUtils.clamp((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1));
    const a1 = Math.atan2(h, r) + Math.acos(T.MathUtils.clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1));
    const bend = Math.PI - elbow;
    arm.sh.rotation.z = a1; arm.el.rotation.z = -bend; arm.wr.rotation.z = ha - (a1 - bend); arm.wr.rotation.x = roll;
    arm.fingers.forEach((f, i) => f.position.z = (i ? 1 : -1) * (.085 - arm.grip * .04));
    arm.root.updateMatrixWorld(true);
    arm.yaw.localToWorld(_a.set(-.3, .3, 0)); arm.sh.localToWorld(_b.set(.5, .1, 0));
    _v.subVectors(_b, _a); const l = _v.length(), d = _v.clone().normalize();
    place(arm.barrel, _a, _w.copy(_a).addScaledVector(d, l * .55)); place(arm.rod, _w.copy(_a).addScaledVector(d, l * .5), _b);
  }
  function drive(arm, dt) {   // the carriage slides along its rail to keep the arm in reach
    const want = arm.job && arm.job.fight && arm.fightX !== undefined ? arm.fightX : arm.job ? T.MathUtils.clamp(arm.cur.x + arm.off * .6, -3.6, 2.4) : arm.park;
    const dx = want - arm.root.position.x, v = 10 * dt; arm.root.position.x += Math.max(-v, Math.min(v, dx * Math.min(1, dt * 12)));
  }
  arms.forEach(a => solve(a, a.cur));
  // floating hologram status screen
  const scrC = document.createElement("canvas"); scrC.width = 1024; scrC.height = 512;
  const scrTex = new T.CanvasTexture(scrC); scrTex.colorSpace = T.SRGBColorSpace; scrTex.anisotropy = 8;
  const screen = add(forge, new T.Mesh(new T.PlaneGeometry(1.8, .9), basic(0xffffff, { map: scrTex, transparent: true, depthWrite: false, toneMapped: false })), .15, 2.55, 1.45);
  screen.rotation.y = -.18;
  const emitter = add(forge, mesh(new T.CylinderGeometry(.12, .16, .08, 6), M.steel), .15, .34, 1.45);
  const emitGlow = add(emitter, mesh(new T.CylinderGeometry(.07, .07, .02, 6), stripMat, false), 0, .05);
  const projBeam = add(forge, new T.Mesh(new T.CylinderGeometry(.9, .05, 1.75, 4, 1, true), tint(additive(0x3ef6ff, { opacity: .05, side: T.DoubleSide }))), .15, 1.27, 1.45);
  projBeam.rotation.y = Math.PI / 4 - .18; projBeam.scale.z = .06;
  function drawScreen(title, p, color, line) {
    const x = scrC.getContext("2d"), w = 1024, h = 512;
    x.clearRect(0, 0, w, h);
    x.fillStyle = "rgba(6,22,30,.62)"; x.beginPath(); x.roundRect(8, 8, w - 16, h - 16, 26); x.fill();
    x.strokeStyle = color; x.lineWidth = 4; x.globalAlpha = .9;
    for (const [cx, cy, dx, dy] of [[14, 14, 1, 1], [w - 14, 14, -1, 1], [14, h - 14, 1, -1], [w - 14, h - 14, -1, -1]]) {
      x.beginPath(); x.moveTo(cx, cy + dy * 60); x.lineTo(cx, cy); x.lineTo(cx + dx * 60, cy); x.stroke(); }
    x.globalAlpha = 1;
    for (let y = 20; y < h - 20; y += 6) { x.fillStyle = "rgba(255,255,255,.025)"; x.fillRect(20, y, w - 40, 2); }
    x.fillStyle = "#7fb5c2"; x.font = "600 40px 'Chakra Petch', monospace"; x.fillText("FORGE-01  //  " + (line || "READY"), 52, 92);
    x.fillStyle = "#e6f6ff"; x.font = "700 104px 'Chakra Petch', sans-serif";
    let t = title.toUpperCase(); while (x.measureText(t).width > 920 && t.length > 3) t = t.slice(0, -1);
    x.fillText(t, 50, 226);
    const n = 24, bw = (920 - (n - 1) * 8) / n;
    for (let i = 0; i < n; i++) { x.fillStyle = i / n < p ? color : "rgba(255,255,255,.08)"; x.fillRect(52 + i * (bw + 8), 300, bw, 46); }
    x.fillStyle = "#7fb5c2"; x.font = "600 36px 'Chakra Petch', monospace";
    x.fillText(Math.round(p * 100) + "%", 52, 420);
    x.textAlign = "right"; x.fillText(p >= 1 ? "MATTER STABLE" : p > 0 ? "PRINTING MATTER" : "STANDBY", w - 52, 420); x.textAlign = "left";
    scrTex.needsUpdate = true;
  }
  drawScreen("Booting", 0, "#3ef6ff", "ONLINE");

  /* ---------- sparks ---------- */
  const sparks = [];
  for (let i = 0; i < 48; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: dot, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
    s.userData.life = 0; s.scale.setScalar(.06); scene.add(s); sparks.push(s); }
  function emit(n, x, y, z, spread, color, speed = 2) { let k = 0;
    for (const s of sparks) { if (s.userData.life > 0 || k >= n) continue; k++;
      const a = Math.random() * Math.PI * 2, r = spread * Math.sqrt(Math.random());
      s.position.set(x, y + Math.sin(a) * r, z + Math.cos(a) * r);
      s.userData = { life: 1, vx: -(.4 + Math.random()) * speed, vy: (Math.random() - .3) * speed * .6, vz: (Math.random() - .5) * speed * .6 };
      s.material.color.copy(color); } }

  /* ---------- the game pieces ---------- */
  const models = {};
  const loader = new T.ObjectLoader();
  const toonify = (root) => root.traverse(o => {
    if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; o.geometry.userData.keep = true;
    const conv = m => m.name === "toon" || m.name === "basic" ? keep(toon(m.color, { map: m.map || null })) : keep(m);
    o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material); });
  const loads = ["dodo", "rex", "zunex"].map(n => loader.loadAsync(new URL(`./assets/${n}.json`, import.meta.url).href)
    .then(o => { toonify(o); models[n] = o; }).catch(e => console.warn("model", n, e)));
  function fit(o, maxH, maxW) {
    const w = G(); w.add(o); const b = new T.Box3().setFromObject(o), s = b.getSize(new T.Vector3());
    const k = Math.min(maxH / s.y, maxW / Math.max(s.x, s.z)); o.scale.multiplyScalar(k);
    b.setFromObject(o); const c = b.getCenter(new T.Vector3()); o.position.x -= c.x; o.position.z -= c.z; o.position.y -= b.min.y; return w;
  }
  // a floating chunk of ground (dodo island, T-rex jungle)
  function island(top, dirt, r = .55) { const g = G();
    add(g, mesh(new T.CylinderGeometry(r, r * .92, .12, 9), toon(top)), 0, .4);
    const d = add(g, mesh(new T.ConeGeometry(r * .92, .38, 9), toon(dirt)), 0, .17); d.rotation.x = Math.PI;
    for (let i = 0; i < 7; i++) { const a = i * 2.4, t = add(g, mesh(new T.ConeGeometry(.035, .1, 4), toon(top)), Math.cos(a) * r * .8, .5, Math.sin(a) * r * .8); t.rotation.z = Math.sin(a) * .3; }
    g.userData.top = .46; return g; }
  function egg(s = 1) { const pts = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI; pts.push(new T.Vector2(Math.max(Math.sin(a) * (.1 - .02 * Math.cos(a)), .001), -Math.cos(a) * .14 + .14)); }
    const m = mesh(new T.LatheGeometry(pts, 32), toon(0xf3ead6, { map: canvasTex(128, 64, (x, w, h) => { x.fillStyle = "#f3ead6"; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(130,95,60,${.3 + Math.random() * .4})`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 2.5, 0, 7); x.fill(); } }) }));
    m.scale.setScalar(s); return m; }
  function unicorn(coat = 0xffb9dc, mane = [0xff7fbf, 0xffd36e, 0xffa98a, 0xc9a7ff]) { const g = G(), c = toon(coat), light = toon(0xfff0f7);
    const body = add(g, ink(mesh(new T.CapsuleGeometry(.16, .28, 8, 16), c)), 0, .44); body.rotation.z = Math.PI / 2;
    for (const [x, z] of [[.15, .08], [.15, -.08], [-.15, .08], [-.15, -.08]]) {
      add(g, ink(mesh(new T.CylinderGeometry(.048, .042, .3, 12), c)), x, .2, z); add(g, ink(mesh(new T.CylinderGeometry(.05, .05, .05, 12), toon(0xb68cff))), x, .03, z); }
    const neck = add(g, ink(mesh(new T.CylinderGeometry(.08, .1, .26, 12), c)), .2, .62); neck.rotation.z = -.55;
    const head = add(g, ink(mesh(new T.SphereGeometry(.13, 24, 16), c)), .31, .78); head.scale.set(1.2, 1, .95);
    add(g, ink(mesh(new T.SphereGeometry(.075, 16, 12), light)), .43, .74);
    const horn = add(g, ink(mesh(new T.ConeGeometry(.035, .2, 12), M.gold)), .34, .96); horn.rotation.z = -.35;
    for (const z of [-.06, .06]) { const e = add(g, mesh(new T.ConeGeometry(.03, .08, 8), c), .26, .92, z); e.rotation.z = .3;
      add(g, mesh(new T.SphereGeometry(.022, 10, 8), basic(0x1b1030)), .38, .8, z * 1.45); }
    for (let i = 0; i < 7; i++) { const t = i / 6; add(g, ink(mesh(new T.SphereGeometry(.06 - t * .01, 12, 10), toon(mane[i % mane.length]))), .25 - t * .2, .9 - t * .34, -.03); }
    for (let i = 0; i < 5; i++) { const t = i / 4; add(g, ink(mesh(new T.SphereGeometry(.06 - t * .012, 12, 10), toon(mane[(i + 1) % mane.length]))), -.32 - t * .08, .52 - t * .26, 0); }
    return g; }
  function sunDisc(top, bot, r) { return new T.Mesh(new T.CircleGeometry(r, 48), basic(0xffffff, { transparent: true, toneMapped: false, map: canvasTex(256, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = "destination-out"; for (let i = 0; i < 6; i++) x.fillRect(0, 140 + i * 20, w, 3 + i * 2.2); }) })); }

  const builders = {
    orbit() { const g = G(), c = add(g, G(), 0, .66);
      add(g, mesh(new T.CylinderGeometry(.32, .36, .05, 48), M.gloss), 0, .03);
      add(g, mesh(new T.TorusGeometry(.34, .008, 6, 64), glow(0x4aa8ff, 2.4), false), 0, .06).rotation.x = Math.PI / 2;
      add(c, mesh(new T.SphereGeometry(.2, 48, 32), new T.MeshStandardMaterial({ color: 0, emissive: 0xffd27a, emissiveIntensity: 2 }), false));
      const corona = add(c, new T.Sprite(new T.SpriteMaterial({ map: radial, color: 0xffaa33, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }))); corona.scale.setScalar(.9);
      const tilt = add(c, G()); tilt.rotation.set(1.2, 0, .25);
      const pl = [];
      for (const [r, col, sz, sp] of [[.34, 0x35d08a, .045, 2.1], [.48, 0x3d8bff, .065, 1.3], [.62, 0xb26bff, .055, .8]]) {
        add(tilt, mesh(new T.TorusGeometry(r, .005, 6, 96), glow(0x4aa8ff, 2), false)).rotation.x = Math.PI / 2;
        const p = add(tilt, mesh(new T.SphereGeometry(sz, 20, 14), std({ color: col, roughness: .45, emissive: col, emissiveIntensity: .35 })));
        p.userData = { r, sp, o: Math.random() * 6 }; pl.push(p); }
      g.userData.tick = t => pl.forEach(p => { const a = t * p.userData.sp + p.userData.o; p.position.set(Math.cos(a) * p.userData.r, 0, Math.sin(a) * p.userData.r); });
      return g; },
    dodo() { const g = island(0x6fcf4a, 0x8a5a33);
      if (models.dodo) { const d = add(g, fit(models.dodo.clone(), .78, .7), -.05, g.userData.top); d.rotation.y = -.5; d.userData.gag = "pat"; }
      else add(g, egg(2.4), 0, g.userData.top);
      add(g, egg(.85), .3, g.userData.top, .18).rotation.z = .2;
      g.userData.tick = t => { g.children.at(-1).rotation.z = .2 + (Math.sin(t * 1.3) > .7 ? Math.sin(t * 16) * .12 : 0); };
      return g; },
    speech() { const g = island(0x7cc95a, 0x9a6a3a, .58);
      for (const [x, z, h] of [[-.35, -.25, .5], [.38, -.2, .38]]) { add(g, mesh(new T.CylinderGeometry(.025, .035, h, 6), toon(0x8a5a33)), x, .46 + h / 2, z);
        for (let i = 0; i < 5; i++) { const l = add(g, mesh(new T.ConeGeometry(.06, .26, 4), toon(0x3fae4a)), x, .46 + h, z); l.rotation.set(Math.PI / 2 - .5, i * 1.25, 0); l.position.add(new T.Vector3(Math.sin(i * 1.25) * .1, 0, Math.cos(i * 1.25) * .1)); } }
      if (models.rex) { const r = add(g, fit(models.rex.clone(), .78, .95), 0, g.userData.top); r.rotation.y = -.6; r.userData.gag = "bite"; }
      const b = add(g, textSprite("RAWR!", { size: 82, color: "#ff8a3d", stroke: null, w: 320, h: 200, sc: .36, bg: (x, w, h) => {
        x.fillStyle = "#fff"; x.strokeStyle = "#2a1a3a"; x.lineWidth = 8; x.beginPath(); x.roundRect(10, 10, w - 20, h - 60, 40); x.moveTo(70, h - 52); x.lineTo(60, h - 10); x.lineTo(120, h - 52); x.fill(); x.stroke(); } }), .42, 1.25);
      g.userData.tick = t => { b.position.y = 1.25 + Math.sin(t * 2.4) * .03; };
      return g; },
    zunex() { const g = G();
      add(g, mesh(new T.CylinderGeometry(.55, .58, .08, 6), M.gloss), 0, .04);
      add(g, mesh(hexRing(.56, .01), glow(0x8bff5a, 2.4), false), 0, .085);
      const waves = []; for (let i = 0; i < 2; i++) waves.push(add(g, new T.Mesh(hexRing(.3, .006), additive(0x8bff5a)), 0, .09));
      if (models.zunex) add(g, fit(models.zunex.clone(), .8, 1.15), 0, .09).rotation.y = -.5;
      g.userData.tick = t => waves.forEach((w, i) => { const k = (t * .55 + i / 2) % 1; w.scale.setScalar(1 + k * 1.2); w.material.opacity = (1 - k) * .9; });
      return g; },
    speeder() { const g = G();
      const road = canvasTex(256, 256, (x, w, h) => { x.fillStyle = "#14062a"; x.fillRect(0, 0, w, h); x.strokeStyle = "#ff3fd0"; x.lineWidth = 3;
        for (let i = 0; i <= w; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } }, [2, 2]);
      const tile = add(g, mesh(new RoundedBoxGeometry(1.05, .06, 1.05, 2, .02), new T.MeshStandardMaterial({ color: 0x14062a, emissive: 0xffffff, emissiveMap: road, emissiveIntensity: 1.1, roughness: .4 })), 0, .03);
      for (const s of [-1, 1]) add(g, mesh(new T.BoxGeometry(.02, .02, 1.05), glow(0x3ef6ff, 2.6), false), s * .3, .07);
      add(g, sunDisc("#ffe14a", "#ff3fa0", .42), 0, .5, -.53);
      const craft = add(g, G(), 0, .3), hull = std({ color: 0x6a3bd0, metalness: .6, roughness: .3, emissive: 0x2a0a50, emissiveIntensity: .4 });
      add(craft, mesh(new RoundedBoxGeometry(.16, .08, .5, 2, .03), hull));
      const nose = add(craft, mesh(new T.ConeGeometry(.08, .22, 4), hull), 0, 0, -.35); nose.rotation.x = -Math.PI / 2; nose.rotation.y = Math.PI / 4;
      for (const s of [-1, 1]) { const pod = add(craft, mesh(new RoundedBoxGeometry(.09, .07, .42, 2, .02), hull), s * .2, -.01, .02);
        add(craft, mesh(new T.BoxGeometry(.14, .02, .2), hull), s * .11, 0, .08);
        add(pod, mesh(new T.CircleGeometry(.03, 16), glow(0xff4fd8, 4), false), 0, 0, .212);
        add(pod, mesh(new T.BoxGeometry(.012, .012, .36), glow(0x3ef6ff, 3), false), s * .046, .02, 0); }
      add(craft, mesh(new T.SphereGeometry(.06, 20, 14), new T.MeshPhysicalMaterial({ color: 0x0b2a3a, metalness: .3, roughness: .05, clearcoat: 1, emissive: 0x3ef6ff, emissiveIntensity: .35 })), 0, .05, -.05).scale.set(1, .7, 1.7);
      add(craft, mesh(new T.CircleGeometry(.05, 16), glow(0xff4fd8, 4), false), 0, 0, .252);
      g.userData.tick = t => { road.offset.y = (t * .9) % 1; craft.position.y = .3 + Math.sin(t * 3.5) * .025; craft.rotation.z = Math.sin(t * 1.4) * .12; craft.position.x = Math.sin(t * 1.4) * .1; };
      return g; },
    blade() { const g = G();
      add(g, mesh(new RoundedBoxGeometry(1, .06, 1, 2, .02), M.dark), 0, .03);
      for (const s of [-1, 1]) add(g, mesh(new T.BoxGeometry(1, .01, .025), glow(0x36e8ff, 1.6), false), 0, .065, s * .38);
      const hilt = add(g, G(), .12, .32); hilt.rotation.z = .45;
      add(hilt, mesh(new T.CylinderGeometry(.04, .045, .3, 20), M.steel));
      for (let i = 0; i < 4; i++) add(hilt, mesh(new T.TorusGeometry(.046, .007, 6, 20), M.dark), 0, -.1 + i * .055).rotation.x = Math.PI / 2;
      add(hilt, mesh(new T.CylinderGeometry(.055, .045, .05, 20), M.dark), 0, .17);
      add(hilt, mesh(new T.CylinderGeometry(.016, .016, .9, 12), glow(0xffffff, 2.2), false), 0, .64);
      const halo2 = add(hilt, new T.Mesh(new T.CylinderGeometry(.04, .04, .92, 16), additive(0x36e8ff, { opacity: .5 })), 0, .64);
      const bolts = []; for (let i = 0; i < 3; i++) { const b = add(g, G());
        add(b, mesh(new T.CapsuleGeometry(.018, .14, 4, 8), glow(0xff3344, 3.5), false)).rotation.z = Math.PI / 2;
        add(b, new T.Mesh(new T.BoxGeometry(1.2, .004, .004), additive(0xff3344, { opacity: .3 })), .6);
        b.userData.o = i / 3; b.userData.y = .45 + i * .22; bolts.push(b); }
      g.userData.tick = t => { halo2.scale.x = halo2.scale.z = 1 + Math.sin(t * 40) * .1; hilt.rotation.z = .45 + Math.sin(t * 1.6) * .12;
        bolts.forEach(b => { const k = (t * .7 + b.userData.o) % 1; b.position.set(-.62 + k * .7, b.userData.y, -.05); b.children[0].visible = k < .95; b.children[1].material.opacity = .3 * (1 - k); }); };
      return g; },
    puck() { const g = G();
      const rinkT = (em) => canvasTex(512, 600, (x, w, h) => { x.fillStyle = em ? "#000" : "#0b0d16"; x.fillRect(0, 0, w, h); if (!em) return;
        x.lineWidth = 7; const r = 90;
        x.strokeStyle = "#ff3fb4"; x.beginPath(); x.moveTo(14, h / 2); x.lineTo(14, r); x.arcTo(14, 14, r, 14, r); x.lineTo(w - r, 14); x.arcTo(w - 14, 14, w - 14, r, r); x.lineTo(w - 14, h / 2); x.stroke();
        x.beginPath(); x.arc(w / 2, 14, 80, 0, Math.PI); x.stroke();
        x.strokeStyle = "#3ef6ff"; x.beginPath(); x.moveTo(14, h / 2); x.lineTo(14, h - r); x.arcTo(14, h - 14, r, h - 14, r); x.lineTo(w - r, h - 14); x.arcTo(w - 14, h - 14, w - 14, h - r, r); x.lineTo(w - 14, h / 2); x.stroke();
        x.beginPath(); x.arc(w / 2, h - 14, 80, Math.PI, 0); x.stroke();
        x.lineWidth = 4; x.strokeStyle = "#6a5bd0"; x.beginPath(); x.moveTo(14, h / 2); x.lineTo(w - 14, h / 2); x.stroke(); x.beginPath(); x.arc(w / 2, h / 2, 56, 0, 7); x.stroke();
        x.strokeStyle = "rgba(255,255,255,.18)"; for (const [cx, cy] of [[130, 160], [382, 160], [130, 440], [382, 440]]) { x.beginPath(); x.arc(cx, cy, 50, 0, 7); x.stroke(); } });
      add(g, mesh(new RoundedBoxGeometry(1.0, .08, 1.18, 3, .03), [M.dark, M.dark, new T.MeshStandardMaterial({ color: 0xffffff, map: rinkT(false), emissiveMap: rinkT(true), emissive: 0xffffff, emissiveIntensity: 2.6, roughness: .25, metalness: .2 }), M.dark, M.dark, M.dark]), 0, .04);
      const puck = add(g, G());
      add(puck, mesh(new T.CylinderGeometry(.06, .06, .035, 24), std({ color: 0x0a0a0c, roughness: .4 })));
      add(puck, mesh(new T.TorusGeometry(.045, .005, 6, 24), basic(0xffffff), false), 0, .019).rotation.x = Math.PI / 2;
      const skater = (c) => { const s = add(g, G()); add(s, mesh(new T.CylinderGeometry(.1, .1, .05, 32), std({ color: 0x0d1018, roughness: .3, metalness: .6 })));
        add(s, mesh(new T.TorusGeometry(.085, .012, 8, 40), glow(c, 3), false), 0, .027).rotation.x = Math.PI / 2;
        add(s, mesh(new T.CylinderGeometry(.035, .035, .03, 16), std({ color: 0x1a1a22, roughness: .3 })), 0, .04); return s; };
      const me = skater(0x3ef6ff), bot = skater(0xff3fb4);
      g.userData.tick = t => { const px = Math.sin(t * 1.7) * .32, pz = Math.sin(t * 1.1) * .4;
        puck.position.set(px, .1, pz); me.position.set(px * .7 - .05, .105, .26 + pz * .3); bot.position.set(-px * .6 + .05, .105, -.3 + pz * .25); };
      return g; },
    bouncer() { const g = G();
      const plat = (y, flip) => { const p = add(g, G(), 0, y);
        add(p, mesh(new T.CylinderGeometry(.42, .42, .05, 48), M.gloss));
        add(p, mesh(new T.TorusGeometry(.42, .018, 8, 64), glow(0x5ef2ff, 3), false)).rotation.x = Math.PI / 2;
        add(p, mesh(new T.TorusGeometry(.26, .008, 6, 48), glow(0x5ef2ff, 2), false), 0, flip ? -.027 : .027).rotation.x = Math.PI / 2; return p; };
      plat(.06); plat(1.22, true);
      const orb = add(g, mesh(new T.SphereGeometry(.13, 48, 32), M.chrome));
      const coins = []; for (const [x, y, z] of [[.36, .5, .14], [.3, .8, -.12], [-.34, .95, .1]]) {
        const c = add(g, mesh(new T.OctahedronGeometry(.06, 0), M.gold), x, y, z); c.scale.y = 1.5; coins.push(c); }
      const saw = add(g, G(), -.36, .5, .05);
      add(saw, mesh(new T.CylinderGeometry(.11, .11, .015, 12), std({ color: 0x2a0a14, metalness: .9, roughness: .3 }))).rotation.x = Math.PI / 2;
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, tth = add(saw, mesh(new T.ConeGeometry(.03, .06, 3), glow(0xff3f6c, 2.2), false), Math.cos(a) * .12, Math.sin(a) * .12); tth.rotation.z = a - Math.PI / 2; }
      g.userData.tick = t => { const k = Math.abs(Math.sin(t * 2.6)); orb.position.y = .22 + k * .84; orb.position.x = Math.sin(t * .9) * .08;
        coins.forEach((c, i) => c.rotation.y = t * 2 + i); saw.rotation.z = -t * 6; };
      return g; },
    smashball() { const g = G();
      const arena = (em) => canvasTex(600, 440, (x, w, h) => { x.fillStyle = em ? "#000" : "#0d0b12"; x.fillRect(0, 0, w, h); if (!em) return;
        x.strokeStyle = "#ff9a3c"; x.lineWidth = 6; x.strokeRect(14, 14, w - 28, h - 28);
        x.beginPath(); x.moveTo(w / 2, 14); x.lineTo(w / 2, h - 14); x.stroke(); x.beginPath(); x.arc(w / 2, h / 2, 70, 0, 7); x.stroke();
        x.strokeStyle = "#ff3fb4"; x.strokeRect(w - 100, h / 2 - 90, 86, 180); x.strokeStyle = "#3ef6ff"; x.strokeRect(14, h / 2 - 90, 86, 180); });
      add(g, mesh(new RoundedBoxGeometry(1.2, .07, .88, 3, .025), [M.dark, M.dark, new T.MeshStandardMaterial({ color: 0xffffff, map: arena(false), emissiveMap: arena(true), emissive: 0xffffff, emissiveIntensity: 1.5, roughness: .3, metalness: .2 }), M.dark, M.dark, M.dark]), 0, .035);
      const goal = (x, c) => { const m = glow(c, 3), s = Math.sign(x);
        for (const z of [-.22, .22]) add(g, mesh(new T.CylinderGeometry(.012, .012, .26, 8), m, false), x, .2, z);
        add(g, mesh(new T.CylinderGeometry(.012, .012, .44, 8), m, false), x, .33, 0).rotation.x = Math.PI / 2;
        add(g, new T.Mesh(new T.PlaneGeometry(.44, .26), additive(c, { opacity: .14, side: T.DoubleSide })), x + s * .06, .2, 0).rotation.y = Math.PI / 2; };
      goal(.56, 0xff3fb4); goal(-.56, 0x3ef6ff);
      const ballTex = canvasTex(256, 128, (x, w, h) => { x.fillStyle = "#ff8a2a"; x.fillRect(0, 0, w, h); x.strokeStyle = "#5a1d00"; x.lineWidth = 6;
        for (let i = 0; i < w; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke(); });
      const ball = add(g, mesh(new T.SphereGeometry(.15, 40, 28), std({ map: ballTex, roughness: .4, metalness: .1, emissive: 0xff6a00, emissiveIntensity: .25 })));
      const striker = add(g, G());
      add(striker, mesh(new T.CapsuleGeometry(.065, .14, 6, 16), std({ color: 0x0e1a22, metalness: .5, roughness: .3 })), 0, .14);
      add(striker, mesh(new T.SphereGeometry(.05, 16, 12), glow(0x3ef6ff, 2.4), false), .03, .25);
      add(striker, mesh(new T.TorusGeometry(.09, .01, 6, 32), glow(0x3ef6ff, 2.6), false), 0, .01).rotation.x = Math.PI / 2;
      g.userData.tick = t => { const k = Math.sin(t * 1.3); ball.position.set(k * .3, .15 + Math.abs(Math.sin(t * 2.6)) * .18, Math.sin(t * .8) * .12); ball.rotation.z = -t * 3;
        striker.position.set(k * .3 - .26, .07, Math.sin(t * .8 - .4) * .12); };
      return g; },
    ascent() { const g = G();
      add(g, mesh(new RoundedBoxGeometry(.9, .05, .5, 2, .02), M.gloss), 0, .025);
      for (const s of [-1, 1]) add(g, mesh(new T.BoxGeometry(.012, 1.25, .012), glow(0x3ef6ff, 1.6), false), s * .45, .66, -.2);
      const padG = add(g, G(), 0, .55);
      add(padG, mesh(new T.TorusGeometry(.5, .025, 10, 48, Math.PI * .42), glow(0x5ef2ff, 3), false)).rotation.z = Math.PI * 1.29;
      add(padG, mesh(new T.TorusGeometry(.5, .05, 10, 48, Math.PI * .42), additive(0x5ef2ff, { opacity: .25 }))).rotation.z = Math.PI * 1.29;
      const orbs = []; for (let i = 0; i < 2; i++) orbs.push(add(g, mesh(new T.SphereGeometry(.065, 24, 16), glow(0xffffff, 1.6), false)));
      const gems = []; for (let i = 0; i < 4; i++) { const c = add(g, mesh(new T.OctahedronGeometry(.05, 0), M.gold)); c.scale.y = 1.5; c.userData.o = i / 4; c.userData.x = [-.28, .22, -.1, .3][i]; gems.push(c); }
      const bar = add(g, mesh(new RoundedBoxGeometry(.3, .05, .05, 2, .02), glow(0xff4fd8, 2.6), false));
      g.userData.tick = t => { padG.position.x = Math.sin(t * 1.2) * .1;
        orbs.forEach((o, i) => { const k = ((t * .8 + i * .5) % 1); o.position.set(padG.position.x + (i ? .1 : -.12), .1 + 1.1 * 4 * k * (1 - k), 0); });
        gems.forEach(c => { const k = (t * .18 + c.userData.o) % 1; c.position.set(c.userData.x, 1.3 - k * 1.1, .08); c.rotation.y = t * 2; c.visible = k < .92; });
        const kb = (t * .3) % 1; bar.position.set(.15, 1.3 - kb * 1.0, -.05); bar.visible = kb < .9; };
      return g; },
    summit() { const g = G();
      const rockG = new T.ConeGeometry(.46, .75, 8, 4); const p = rockG.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > .37 || y < -.37) continue; const n = .82 + Math.random() * .3; p.setXYZ(i, p.getX(i) * n, y + (Math.random() - .5) * .05, p.getZ(i) * n); }
      rockG.computeVertexNormals();
      add(g, mesh(rockG, std({ color: 0x7d6a58, roughness: .95, flatShading: true })), 0, .375);
      add(g, sunDisc("#ffd27a", "#ff5226", .5), 0, .62, -.4);
      const temple = add(g, G(), 0, .7); temple.scale.setScalar(1.15);
      add(temple, mesh(new T.BoxGeometry(.22, .03, .16), M.marble), 0, .015);
      for (const x of [-.08, -.027, .027, .08]) for (const z of [-.05, .05]) add(temple, mesh(new T.CylinderGeometry(.01, .011, .12, 8), M.marble), x, .09, z);
      add(temple, mesh(new T.BoxGeometry(.24, .025, .18), M.marble), 0, .16);
      const roof = add(temple, mesh(new T.CylinderGeometry(.07, .07, .2, 3), M.marble), 0, .2); roof.rotation.set(Math.PI / 2, 0, Math.PI / 2); roof.scale.set(1.7, 1, .5);
      const boulder = add(g, mesh(new T.IcosahedronGeometry(.11, 1), std({ color: 0xcfc8bb, roughness: .7, flatShading: true })));
      add(g, mesh(new T.CylinderGeometry(.045, .045, .012, 20), M.gold), .38, .02, .3).rotation.x = .2;
      const boltPts = []; for (let i = 0; i <= 6; i++) boltPts.push(new T.Vector3((i % 2 ? .05 : -.05) + i * .01, 1.5 - i * .12, -.05));
      const bolt = add(g, new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(boltPts, false, "catmullrom", 0), 24, .012, 5), glow(0xbfe8ff, 4), false), -.18);
      g.userData.tick = t => { const k = (t * .25) % 1, a = -1.2 + k * .9;
        boulder.position.set(Math.cos(a) * (.36 - k * .24), .12 + k * .5, Math.sin(a) * (.36 - k * .24) + .14); boulder.rotation.z = -t * 2;
        bolt.visible = (t % 3.2) < .12 || ((t % 3.2) > .2 && (t % 3.2) < .26); };
      return g; },
    letters() { const g = G();
      const cloud = add(g, G(), 0, .1);
      for (const [x, y, s] of [[-.2, 0, .14], [0, .04, .18], [.2, 0, .13], [.06, -.03, .13]]) add(cloud, mesh(new T.SphereGeometry(s, 20, 14), toon(0xffffff)), x, y);
      const bubs = [];
      for (const [col, txt, x, y, r] of [[0xff6fae, "A", -.24, .62, .2], [0x34d1d6, "8", .2, .48, .22], [0xff9442, "b", .05, .98, .17]]) {
        const b = add(g, G(), x, y);
        add(b, mesh(new T.SphereGeometry(r, 40, 28), new T.MeshPhysicalMaterial({ color: col, roughness: .18, clearcoat: 1, clearcoatRoughness: .1, sheen: .5 })));
        add(b, mesh(new T.SphereGeometry(r * .22, 12, 8), basic(0xffffff, { transparent: true, opacity: .8 })), -r * .4, r * .45, r * .7);
        add(b, textSprite(txt, { size: 170, sc: r * 1.3, stroke: "#4a1838" }), 0, 0, r * 1.05);
        b.userData = { y, o: Math.random() * 6 }; bubs.push(b); }
      g.userData.tick = t => bubs.forEach(b => { b.position.y = b.userData.y + Math.sin(t * 1.6 + b.userData.o) * .04; });
      return g; },
    unicorn() { const g = G();
      for (const [x, z, s] of [[0, 0, .3], [-.25, .05, .22], [.24, -.04, .24], [.05, .2, .2]]) add(g, mesh(new T.SphereGeometry(s, 20, 14), toon(0xf6eaff)), x, .1, z).scale.y = .55;
      const u = add(g, unicorn(), 0, .2); u.rotation.y = -.5;
      const nums = [];
      for (const [txt, col, o] of [["1", "#ff7fbf", 0], ["+", "#c58bff", 1.6], ["2", "#ffd36e", 3.2], ["=", "#7fd8ff", 4.8]]) nums.push(add(g, textSprite(txt, { size: 160, color: col, sc: .22, stroke: "#3a1d5a" })));
      nums.forEach((n, i) => n.userData.o = i / nums.length * Math.PI * 2);
      g.userData.tick = t => nums.forEach(n => { const a = t * .7 + n.userData.o; n.position.set(Math.cos(a) * .52, 1.05 + Math.sin(a * 2) * .05, Math.sin(a) * .3); });
      return g; },
    book() { const g = G(), bk = add(g, G(), 0, .12);
      const page = toon(0xfbf3e3), cov = toon(0xc2407e);
      for (const s of [-1, 1]) { const half = add(bk, G()); add(half, ink(mesh(new T.BoxGeometry(.46, .03, .6), cov)), s * .23);
        add(half, mesh(new T.BoxGeometry(.43, .06, .56), page), s * .22, .04); half.rotation.z = s * -.12; }
      const u = add(g, unicorn(0xfff4fb, [0xff9ccf, 0x9ce8ff, 0xffe08a, 0xd7b8ff]), 0, .19); u.scale.setScalar(.72); u.rotation.y = -.5;
      const sp = []; for (let i = 0; i < 10; i++) { const s = add(g, mesh(new T.OctahedronGeometry(.025, 0), glow([0xff9ccf, 0xffd23f, 0x9ce8ff][i % 3], 3), false)); s.userData.o = Math.random() * 10; sp.push(s); }
      g.userData.tick = t => sp.forEach((s, i) => { const k = (t * .4 + s.userData.o) % 1; s.position.set(Math.sin(i * 2.1 + t) * .4, .25 + k * 1, Math.cos(i * 1.7 + t) * .25); s.scale.setScalar(Math.max(.01, Math.sin(k * Math.PI))); s.rotation.y = t * 3; });
      return g; },
    traffic(c) { const g = G();
      // a little road crossing with a working traffic light and two cars
      const asph = std({ color: 0x2b2e34, roughness: .85 }), walk = std({ color: 0xbdb8ad, roughness: .9 }), grass = std({ color: 0x6aa043, roughness: 1 });
      add(g, mesh(new T.BoxGeometry(1.2, .06, 1.2), grass), 0, .03);
      add(g, mesh(new T.BoxGeometry(1.2, .07, .44), asph), 0, .05); add(g, mesh(new T.BoxGeometry(.44, .071, 1.2), asph), 0, .05);
      for (const [x, z] of [[-.41, -.41], [.41, -.41], [.41, .41], [-.41, .41]]) add(g, mesh(new T.BoxGeometry(.36, .1, .36), walk), x, .06, z);
      const dash = basic(0xe8c75a);
      for (const k of [-.48, .48]) { add(g, mesh(new T.BoxGeometry(.16, .005, .02), dash, false), k, .088, 0); add(g, mesh(new T.BoxGeometry(.02, .005, .16), dash, false), 0, .088, k); }
      const pole = add(g, G(), .3, .1, .3);
      add(pole, mesh(new T.CylinderGeometry(.015, .015, .5, 8), std({ color: 0x3a3f46, metalness: .5, roughness: .4 })), 0, .25);
      add(pole, mesh(new T.BoxGeometry(.09, .24, .08), std({ color: 0x1d2024, roughness: .5 })), 0, .56);
      const lamps = [0xff3b30, 0xffc400, 0x3dff8b].map((col, i) => add(pole, mesh(new T.SphereGeometry(.024, 10, 8), glow(col, .2), false), 0, .63 - i * .07, .045));
      const car = (col) => { const k = add(g, G()); add(k, mesh(new T.BoxGeometry(.13, .06, .26), std({ color: col, roughness: .35, metalness: .3 })), 0, .13);
        add(k, mesh(new T.BoxGeometry(.11, .05, .13), std({ color: 0x223040, roughness: .2, metalness: .5 })), 0, .18, -.02); return k; };
      const a = car(new T.Color(c).getHex()), b = car(0xe9e6df); b.rotation.y = Math.PI / 2;
      g.userData.tick = t => { const ph = Math.floor(t / 2.2) % 3;
        lamps.forEach((l, i) => l.material.emissiveIntensity = (i === 2 - ph) ? 3 : .15);
        a.position.set(-.1, 0, ((t * .35) % 1.3) - .65); b.position.set(((t * .28 + .5) % 1.3) - .65, 0, .1); };
      return g; },
    spark(c) { const g = G(), s = add(g, mesh(new T.IcosahedronGeometry(.28, 0), std({ color: 0x111111, emissive: new T.Color(c), emissiveIntensity: 1.6, flatShading: true, metalness: .6, roughness: .3 })), 0, .55);
      g.userData.tick = t => s.rotation.set(t, t * 1.3, 0); return g; }
  };
  builders.bounce = builders.bouncer;

  function labelSprite(text, color) {
    const t = canvasTex(2048, 300, (x, w, h) => { x.font = "400 170px 'Tilt Neon', 'Chakra Petch', sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
      let s = text; while (x.measureText(s).width > 1900 && s.length > 3) s = s.slice(0, -1);
      x.shadowColor = color; x.shadowBlur = 28; x.fillStyle = color; x.fillText(s, w / 2, h / 2);
      x.shadowBlur = 6; x.fillText(s, w / 2, h / 2); x.shadowBlur = 0; x.fillStyle = "#fff"; x.fillText(s, w / 2, h / 2); });
    const sp = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
    sp.scale.set(2.5, .366, 1); return sp;
  }
  function dispose(root) { root.traverse(o => {
    if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose();
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) if (!m.userData.keep) { m.map && m.map !== radial && m.map !== dot && m.map.dispose(); m.emissiveMap && m.emissiveMap.dispose(); m.dispose(); } }); }

  /* ---------- item lifecycle: charge -> parts drop in a pile -> arms assemble -> show (+ a gag) ---------- */
  const items = [];
  let fs = { busy: false }, trackSpeed = 0, flash = 0, chuteGlow = 0;
  const prodTime = reduce ? .05 : .5;
  const wantColor = new T.Color(0x3ef6ff);
  const bounceOut = t => { const n = 7.5625, d = 2.75; t = Math.min(1, t);
    return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + .75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + .9375 : n * (t -= 2.625 / d) * t + .984375; };
  const easeIO = t => { t = Math.min(1, Math.max(0, t)); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  function release(it) { for (const a of arms) if (a.job && a.job.it === it) { a.job = null; a.grip = 0; } }
  function produce(g) {
    for (const it of items) if (it.state === "build" || it.state === "show") { release(it); it.state = "leave"; it.t = 0; }
    stopFight(); arms.forEach(a => { a.look = null; if (a.job && a.job.look) a.job = null; });
    fs = { t: 0, busy: true, g, color: g.color }; wantColor.set(g.color); PG.sfx.whir();
  }
  const rq = () => new T.Quaternion().setFromEuler(new T.Euler(Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3));
  function plan(it, obj) {
    obj.userData.tick && obj.userData.tick(time);
    const chunks = [];
    for (const c of obj.children) {
      const bb = new T.Box3().setFromObject(c); if (bb.isEmpty()) continue;
      const size = bb.getSize(new T.Vector3()), ctr = bb.getCenter(new T.Vector3());
      const fq = c.quaternion.clone(), oc = ctr.clone().sub(c.position).applyQuaternion(fq.clone().invert());
      let gag = null; c.traverse(o => { if (o.userData.gag) gag = o.userData.gag; });
      chunks.push({ c, fp: c.position.clone(), fq, fs: c.scale.clone(), oc, size, dim: Math.max(size.x, size.y, size.z), gag, bottom: bb.min.y });
    }
    // where each part lands in the pile
    const dropY = (PORTAL_Y - .25 - DECK_Y - HOVER) / S;
    chunks.forEach((k, i) => {
      const a = k.gag ? .5 : Math.random() * 6.3, r = k.gag ? .62 : .12 + Math.random() * .42, flat = Math.min(k.size.x, k.size.y, k.size.z);
      k.rq = k.c.isSprite ? k.fq.clone() : (k.dim > .5 ? new T.Quaternion().setFromEuler(new T.Euler((Math.random() - .5) * .9, Math.random() * 6.3, (Math.random() - .5) * .9)).multiply(k.fq) : rq());
      const rc = new T.Vector3(Math.cos(a) * r, Math.max(.03, flat * .5) - .04, Math.sin(a) * r * .8);
      k.rp = rc.sub(k.oc.clone().applyQuaternion(k.rq));
      if (k.c.isSprite) k.rp.y = Math.max(.12, k.rp.y);
      k.sp = new T.Vector3((Math.random() - .5) * .3, dropY, (Math.random() - .5) * .3); k.sq = rq();
      k.d0 = i * .055 + Math.random() * .05; k.landed = false;
    });
    const end = Math.max(...chunks.map(k => k.d0)) + .55;
    // the big parts are carried by the arms (bottom first), little ones snap in by magnet
    let big = chunks.filter(k => !k.c.isSprite && k.dim >= .26).sort((x, y) => y.dim - x.dim).slice(0, 4);
    for (const k of chunks) if (k.gag && !big.includes(k)) big.push(k);
    big.sort((x, y) => (x.gag ? 1 : 0) - (y.gag ? 1 : 0) || x.bottom - y.bottom);
    const free = [end, end];
    big.forEach((k, j) => { const ai = k.gag === "pat" ? 0 : k.gag === "bite" ? 1 : j % 2; const st = Math.max(free[ai], end + j * .18);
      k.arm = ai; k.t0 = st; k.t1 = st + .2; k.t2 = st + .52 + (k.gag === "pat" ? .25 : 0); free[ai] = k.t2 + .04; });
    let last = Math.max(end, ...big.map(k => k.t2)) + .02;
    chunks.filter(k => !big.includes(k)).forEach((k, i) => { k.m0 = last + i * .025; k.m1 = k.m0 + .22; });
    it.chunks = chunks; it.big = big; it.mv0 = end - .2;
    it.buildEnd = Math.max(last, ...chunks.map(k => k.m1 || 0), it.mv0 + 1.4) + .05;
    it.gagType = (chunks.find(k => k.gag && big.includes(k)) || {}).gag || "five";
  }
  function pose(k, p, q) { k.c.position.copy(p); k.c.quaternion.copy(q); }
  const _p = new T.Vector3(), _q = new T.Quaternion();
  function chunkWorld(it, k, out) { return it.obj.localToWorld(out.copy(k.oc).applyQuaternion(k.c.quaternion).add(k.c.position)); }
  function finish(it) { for (const k of it.chunks) { k.c.visible = true; pose(k, k.fp, k.fq); k.c.scale.copy(k.fs); } release(it); }
  function spawn(g) {
    let obj; try { obj = (builders[g.icon] || builders.spark)(g.color); } catch (e) { console.warn(e); obj = builders.spark(g.color); }
    obj.traverse(o => { if (o.isMesh && o.castShadow !== false) o.castShadow = true; });
    const holder = G(); holder.add(obj);
    const hov = add(holder, new T.Mesh(new T.CircleGeometry(.55, 32), additive(g.color, { map: radial, opacity: .35 })), 0, -HOVER + .01); hov.rotation.x = -Math.PI / 2;
    holder.position.set(DROP_X, DECK_Y + HOVER, 0);
    const lab = labelSprite(g.title, g.color); lab.visible = false; holder.add(lab);  // the title lives on the menu + hologram now holder.scale.setScalar(S);
    scene.add(holder);
    const it = { holder, obj, lab, hov, g, state: "build", t: 0, color: new T.Color(g.color), base: -.35 + (Math.random() - .5) * .2, spin: 0, vel: 0, poke: -1, gagT: -1 };
    obj.rotation.y = it.base;
    plan(it, obj); holder.updateMatrixWorld(true);
    if (reduce) { finish(it); it.state = "show"; } else it.chunks.forEach(k => k.c.visible = false);
    items.push(it);
    flash = 1; chuteGlow = 1; emit(20, DROP_X, PORTAL_Y - .3, 0, PR * .7, new T.Color(g.color), .8);
  }
  function stepBuild(it, dt) {
    const t = it.t, mv = easeIO((t - it.mv0) / (it.buildEnd - it.mv0));
    it.holder.position.x = DROP_X + (STOP_X - DROP_X) * mv; it.holder.updateMatrixWorld(true);
    for (const k of it.chunks) {
      if (t < k.d0) { k.c.visible = false; continue; }
      k.c.visible = true;
      const dt0 = (t - k.d0) / .5;
      if (dt0 < 1) { const e = bounceOut(dt0), eh = easeIO(dt0 * 1.3);
        _p.set(k.sp.x + (k.rp.x - k.sp.x) * eh, k.sp.y + (k.rp.y - k.sp.y) * e, k.sp.z + (k.rp.z - k.sp.z) * eh); _q.slerpQuaternions(k.sq, k.rq, Math.min(1, dt0 * 1.4)); pose(k, _p, _q); continue; }
      if (!k.landed) { k.landed = true; if (k.dim > .25) { PG.sfx.clunk(); chunkWorld(it, k, _v); emit(5, _v.x, DECK_Y + .1, _v.z, .2, it.color, -.6); } }
      if (k.t0 !== undefined) {
        if (t < k.t1) { pose(k, k.rp, k.rq); continue; }
        const e = easeIO((t - k.t1) / (k.t2 - k.t1));
        _p.lerpVectors(k.rp, k.fp, e); _p.y += Math.sin(e * Math.PI) * (k.gag === "pat" ? .6 : .35);
        _q.slerpQuaternions(k.rq, k.fq, Math.min(1, e * 1.2));
        if (k.gag === "pat" && e > .2 && e < .8) _q.multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0, Math.sin(t * 40) * .25)));
        pose(k, _p, _q); if (e >= 1 && !k.done) { k.done = true; PG.sfx.tick(); }
        continue; }
      if (k.m0 !== undefined) { if (t < k.m0) { pose(k, k.rp, k.rq); continue; }
        const e = easeIO((t - k.m0) / .22); _p.lerpVectors(k.rp, k.fp, e); _p.y += Math.sin(e * Math.PI) * .15; _q.slerpQuaternions(k.rq, k.fq, e); pose(k, _p, _q);
        if (e >= 1 && !k.done) { k.done = true; chunkWorld(it, k, _v); emit(3, _v.x, _v.y, _v.z, .05, it.color, -.5); } }
    }
    // arms follow their part (and roll over to the pile early so they're ready)
    arms.forEach((a, i) => { if (it.big.some(k => k.arm === i && t < k.t0 - .02) && (!a.job || a.job.ready)) {
      a.job = { it, ready: true }; a.cur.lerp(_v.set(it.holder.position.x + a.side * .35, DECK_Y + 1.35, a.z * .4), 1 - Math.pow(.02, dt)); } });
    for (const k of it.big) { const a = arms[k.arm]; if (t < k.t0 - .02 || t > k.t2 + .02) continue;
      chunkWorld(it, k, _w); _w.y += Math.min(k.size.y, .5) * .5 * S;
      if (!a.job || a.job.k !== k) a.job = { it, k, from: a.cur.clone() };
      if (t < k.t1) { const e = easeIO((t - k.t0) / (k.t1 - k.t0)); a.cur.lerpVectors(a.job.from, _w, e); a.cur.y += Math.sin(e * Math.PI) * .25; a.grip = 0; }
      else { a.cur.copy(_w); a.grip = t < k.t2 - .03 ? 1 : 0; if (t >= k.t2) a.job = null; } }
    if (t >= it.buildEnd) { finish(it); it.state = "show"; it.t = 0; it.gagT = 0; PG.sfx.ding(); flashPad = 1; drawScreen(it.g.title, 1, it.g.color, "ASSEMBLED"); }
  }
  // little shows the arms put on once the piece is built
  function stepGag(it, dt) {
    if (it.gagT < 0) return; it.gagT += dt; const t = it.gagT, top = new T.Box3().setFromObject(it.obj).max.y;
    const want = [null, null];
    if (it.gagType === "pat" || it.gagType === "bite") {
      const k = it.chunks.find(c => c.gag === it.gagType); const hb = new T.Box3().setFromObject(k.c), hc = hb.getCenter(new T.Vector3());
      if (it.gagType === "pat") {
        const head = new T.Vector3(hc.x + .05, hb.max.y + .02, hc.z);
        if (t < .3) want[0] = head.clone().add(new T.Vector3(0, .25 * (1 - t / .3) + .08, 0));
        else if (t < 1.5) { const ph = (t - .3) * 3.2, c = Math.max(0, Math.sin(ph * Math.PI)); want[0] = head.clone().add(new T.Vector3(0, .08 - c * .1, 0));
          k.c.scale.copy(k.fs).multiply(_v.set(1 + c * .08, 1 - c * .14, 1 + c * .08));
          if (Math.floor(ph) !== Math.floor(ph - dt * 3.2) && Math.floor(ph) < 4) PG.sfx.boop(); }
        else { k.c.scale.copy(k.fs); if (t > 2.2) it.gagT = -1; }
      } else {
        const mouth = new T.Vector3(hb.max.x + .05, hb.max.y - .05, hc.z + .1);
        if (t < .45) want[1] = mouth.clone().add(new T.Vector3(.35 - t * .5, .2, 0));
        else if (t < .62) { want[1] = mouth.clone().add(new T.Vector3(.12, .2, 0)); const e = (t - .45) / .17;
          k.c.position.copy(k.fp).add(_v.set(.12 * Math.sin(e * Math.PI), .08 * Math.sin(e * Math.PI), 0)); k.c.rotation.z = Math.sin(e * Math.PI) * .25;
          if (!it.snapped) { it.snapped = true; PG.sfx.snap(); } }
        else if (t < 1.3) { const e = (t - .62) / .68; want[1] = mouth.clone().add(new T.Vector3(.5 + e * .3, .5 + e * .3, -.2 * e)); want[1].x += Math.sin(t * 60) * .04 * (1 - e);
          k.c.position.copy(k.fp); k.c.quaternion.copy(k.fq); }
        else if (t > 2) it.gagT = -1;
      }
    } else {
      const meet = new T.Vector3(STOP_X, top + .45, .1);
      if (t < .32) { const e = easeIO(t / .32); want[0] = meet.clone().add(new T.Vector3(-.45 + e * .3, 0, 0)); want[1] = meet.clone().add(new T.Vector3(.45 - e * .3, 0, 0)); }
      else if (t < .42) { const e = (t - .32) / .1; want[0] = meet.clone().add(new T.Vector3(-.15 + e * .1, 0, 0)); want[1] = meet.clone().add(new T.Vector3(.15 - e * .1, 0, 0));
        if (!it.clinked) { it.clinked = true; setTimeout(() => PG.sfx.tick(), 60); emit(12, STOP_X, meet.y, .1, .05, it.color, -1.5); } }
      else if (t < .7) { want[0] = meet.clone().add(new T.Vector3(-.3, .15, 0)); want[1] = meet.clone().add(new T.Vector3(.3, .15, 0)); }
      else if (t > 1.2) it.gagT = -1;
    }
    want.forEach((w, i) => { if (w) { arms[i].cur.lerp(w, 1 - Math.pow(.0005, dt)); arms[i].job = { it, gag: true }; } else if (arms[i].job && arms[i].job.gag) arms[i].job = null; });
    if (it.gagT < 0) arms.forEach(a => { if (a.job && a.job.gag) a.job = null; });
  }
  addEventListener("pg:select", e => produce(e.detail.g));
  const burst = add(scene, new T.Mesh(new T.RingGeometry(.5, .6, 6), additive(0xffffff, { opacity: 0, side: T.DoubleSide })), STOP_X, DECK_Y + .03);
  burst.rotation.set(-Math.PI / 2, 0, Math.PI / 6);
  let launchT = -1; const launchColor = new T.Color();
  addEventListener("pg:play", () => {
    for (const it of items) if (it.state === "show" || it.state === "build") { if (it.state === "build") finish(it); it.gagT = -1; it.state = "launch"; it.t = 0; launchColor.copy(it.color); }
    launchT = 0; drawScreen("Launching", 1, "#ffffff", "LAUNCH");
  });

  /* ---------- camera + post (MSAA + light bloom keeps it crisp) ---------- */
  const rt = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new T.Vector2(256, 256), .28, .05, .92);
  composer.addPass(bloom); composer.addPass(new OutputPass());
  let narrow = false, S = 1.3;
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    // full retina sharpness on phones (dpr 3), capped by pixel count on big screens
    const pr = Math.max(1, Math.min(devicePixelRatio || 1, 3, Math.sqrt(4.2e6 / (w * h))));
    renderer.setPixelRatio(pr); composer.setPixelRatio(pr);
    renderer.setSize(w, h, false); composer.setSize(w, h);
    camera.aspect = w / h; narrow = camera.aspect < 1.25;
    // the room fills the top of the screen; the console desk (console.js) fills the bottom
    const hTop = h * (narrow ? .5 : .6);
    const halfW = narrow ? 2.75 : 6.4, halfH = narrow ? 2.25 : 2.6;
    target.set(narrow ? .45 : .5, narrow ? 1.95 : 2.0, 0);
    S = narrow ? 1.15 : 1.35; pad.scale.setScalar(S); if (launchT < 0) beam.scale.set(S, 1, S);
    const vt = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.min(20, Math.max(halfH / (vt * hTop / h), halfW / (vt * camera.aspect)));
    const dir = new T.Vector3(-.2, .4, 1).normalize();   // from up in the control room, looking down through the glass
    camera.position.copy(target).addScaledVector(dir, dist);
    camera.lookAt(target); camera.setViewOffset(w, h, 0, (h - hTop) / 2, w, h); camera.updateProjectionMatrix();
    con && con.layout(w, h, hTop);
  }
  const con = makeConsole({ scene, camera, el: renderer.domElement, PG });
  new ResizeObserver(resize).observe(stage); resize();

  /* ---------- play with the piece: tap to poke, drag to spin ---------- */
  const el = renderer.domElement, ray = new T.Raycaster(), ndc = new T.Vector2(), box = new T.Box3();
  el.style.touchAction = "none";
  let drag = null, hintGone = false;
  try { hintGone = localStorage.getItem("pg-poked") === "1"; } catch (e) {}
  const hint = hintGone ? null : add(scene, textSprite("TAP  ·  SPIN", { size: 64, color: "#cfe9f2", stroke: null, w: 512, h: 96, sc: .21, font: "'Chakra Petch', sans-serif" }));
  if (hint) { hint.material.opacity = 0; hint.material.depthTest = false; hint.renderOrder = 5; }
  function pieceAt(e) {
    const it = items.find(x => x.state === "show"); if (!it) return null;
    const r = el.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera); box.setFromObject(it.obj).expandByScalar(.2);
    return ray.ray.intersectsBox(box) ? it : null;
  }
  function poke(it) {
    it.poke = 0; it.vel += (Math.random() < .5 ? -1 : 1) * (4 + Math.random() * 3);
    const p = it.holder.position; emit(16, p.x + .2, p.y + .5, 0, .45, it.color, -1.4);
    flashPad = 1; PG.sfx.boop && PG.sfx.boop();
    if (!hintGone) { hintGone = true; try { localStorage.setItem("pg-poked", "1"); } catch (e) {} }
  }
  function armAt(e) {
    const r = el.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera);
    let best = null, bd = 1e9; arms.forEach(a => { const h = ray.intersectObject(a.root, true)[0]; if (h && h.distance < bd) { bd = h.distance; best = a; } }); return best ? { a: best, d: bd } : null;
  }
  el.addEventListener("pointerdown", e => {
    if (con.down(e)) return;
    const hitArm = armAt(e), it = pieceAt(e);
    if (hitArm && (!it || hitArm.d < camera.position.distanceTo(it.holder.position))) { const a = hitArm.a;
      if (a.job && !a.job.fight && !a.job.look) return;   // busy building
      stopFight(); idleT = -4; a.look = a.look ? { t: .4, n: a.look.n + 1 } : { t: 0, n: 1 }; PG.sfx.chirp(); return; }
    if (!it) return;
    drag = { it, x: e.clientX, pts: [[e.clientX, performance.now()]], k: 0, s0: it.spin, moved: false }; it.vel = 0; el.setPointerCapture(e.pointerId); });
  el.addEventListener("pointermove", e => {
    if (con.move(e)) return;
    if (!drag) { el.style.cursor = pieceAt(e) ? "grab" : armAt(e) ? "pointer" : ""; return; }
    const dx = e.clientX - drag.x; if (Math.abs(dx) > 6) drag.moved = true;
    const k = 6 / el.clientWidth * (narrow ? 1.6 : 2.6), now = performance.now();
    drag.it.spin = drag.s0 + dx * k; drag.k = k;
    drag.pts.push([e.clientX, now]); while (drag.pts.length > 2 && now - drag.pts[0][1] > 120) drag.pts.shift(); el.style.cursor = "grabbing"; });
  const up = () => { if (!drag) return; const { it, moved } = drag, drag_k = drag.k; el.style.cursor = "";
    const a = drag.pts[0], b = drag.pts[drag.pts.length - 1]; drag = null;
    if (!moved) poke(it); else { it.vel = Math.max(-25, Math.min(25, (b[0] - a[0]) * drag_k / Math.max(.016, (b[1] - a[1]) / 1000))); if (!hintGone) { hintGone = true; try { localStorage.setItem("pg-poked", "1"); } catch (e) {} } } };
  el.addEventListener("pointerup", e => { if (!con.up(e)) up(); }); el.addEventListener("pointercancel", e => { if (!con.up(e)) up(); });
  let flashPad = 0;

  /* ---------- bored arms play-fight ----------
     The carriages roll together so the arms face each other across the belt, then a little bout:
     square up, jabs that clang off each other, a flurry, a grapple (grippers lock and shove), a knock-back, a victory pose. */
  let idleT = 0, fight = null; const _c = new T.Vector3(), _d = new T.Vector3();
  function startFight() {
    const win = Math.random() < .5 ? 0 : 1, moves = [["square", .9, null]];
    const nj = 2 + Math.floor(Math.random() * 2); for (let i = 0; i < nj; i++) moves.push(["jab", .72, Math.random() < .5 ? 0 : 1]);
    if (Math.random() < .7) moves.push(["flurry", 1.3, null]); moves.push(["grapple", 1.6, win], ["shove", .75, win], ["victory", 1.4, win]);
    let t = 0; for (const m of moves) { m.push(t); t += m[1]; }
    fight = { t: 0, moves, dur: t, x: 1.0, hits: new Set(), win };
    arms.forEach(a => { a.job = { fight: true }; a.fightHa = 0; a.fightRoll = 0; });
  }
  function stopFight() { if (!fight) return; fight = null; idleT = -6 - Math.random() * 8; arms.forEach(a => { a.job && a.job.fight && (a.job = null); a.fightX = undefined; }); }
  function clash(key, p, big) { if (fight.hits.has(key)) return; fight.hits.add(key); PG.sfx.clang(); emit(big ? 22 : 12, p.x, p.y, p.z, .03, accent, big ? -2.2 : -1.5); emit(big ? 8 : 4, p.x, p.y, p.z, .03, tmpC.set(0xffffff), -1.2); flash = big ? .8 : .4; }
  function stepFight(dt) {
    const F = fight; F.t += dt; const m = F.moves.find(mv => F.t >= mv[3] && F.t < mv[3] + mv[1]) || F.moves.at(-1);
    const [type, d, who, t0] = m, u = Math.min(1, (F.t - t0) / d), P = _c.set(F.x, DECK_Y + 1.5 + Math.sin(F.t * 2.1) * .06, 0);
    // each arm comes at the contact point diagonally from its own side, so we can see both grippers meet
    const D = arms.map(a => new T.Vector3(P.x - a.root.position.x, 0, P.z - a.z).normalize());
    const aw = (i, k) => D[i].clone().multiplyScalar(-k);   // k metres back toward arm i
    const tip = [new T.Vector3(), new T.Vector3()], ha = [0, 0], roll = [0, 0], grip = [0, 0], ex = [0, 0];
    const guard = (i, back = .34, up = 0, sway = 1) => tip[i].copy(P).add(aw(i, back)).add(_d.set(Math.sin(F.t * 3.3 + i * 2) * .07 * sway, up + Math.cos(F.t * 2.7 + i) * .05 * sway, 0));
    const meet = (i, off) => tip[i].copy(P).add(off).add(aw(i, .045));
    if (type === "square") { guard(0, .45); guard(1, .45); roll[0] = Math.sin(F.t * 5) * .3; roll[1] = -Math.sin(F.t * 5) * .3; }
    else if (type === "jab" || type === "flurry") {
      const hitsN = type === "jab" ? 1 : 3, seg = Math.min(hitsN - 1, Math.floor(u * hitsN)), v = u * hitsN - seg, att = type === "jab" ? who : seg % 2;
      const o2 = new T.Vector3(Math.sin(seg * 2.3 + t0) * .14, Math.cos(seg * 1.7 + t0) * .13, 0);
      for (const i of [0, 1]) {
        const isA = i === att, wind = isA ? .65 : .32;
        if (v < .4) { guard(i, isA ? .34 + v / .4 * (wind - .34) : .34, isA ? v * .25 : 0, .4); if (isA) ha[i] = .35 * v / .4; }
        else if (v < .52) { const e = (v - .4) / .12; tip[i].copy(P).add(o2).add(aw(i, (isA ? wind : .32) * (1 - e) + .045 * e)); if (isA) tip[i].y += .12 * (1 - e); }
        else if (v < .66) { meet(i, o2); tip[i].x += Math.sin(v * 90) * .01; }
        else { const e = (v - .66) / .34; tip[i].copy(P).add(o2).add(aw(i, .045 + e * (isA ? .3 : .45))); tip[i].y += (isA ? 0 : .14) * Math.sin(e * Math.PI); ex[i] = isA ? 0 : D[i].x * -(1 - e) * .1; }
      }
      if (v >= .52) { _w.copy(P).add(o2); clash(t0 + ":" + seg, _w, type === "jab"); }
      grip[att] = v > .38 && v < .68 ? 1 : 0;
    }
    else if (type === "grapple") {
      const o = new T.Vector3(Math.sin(F.t * 4.2) * .12 + (u > .6 ? (who ? -.1 : .1) * (u - .6) * 2 : 0), Math.sin(F.t * 7.3) * .05, Math.cos(F.t * 3.1) * .06);
      if (u < .18) { const e = u / .18; for (const i of [0, 1]) { guard(i, .34 * (1 - e) + .045 * e, 0, 1 - e); tip[i].add(o.clone().multiplyScalar(e)); } }
      else { meet(0, o); meet(1, o); tip[0].y += Math.sin(F.t * 40) * .006; tip[1].y -= Math.sin(F.t * 40) * .006; grip[0] = grip[1] = 1;
        roll[0] = Math.sin(F.t * 6) * .35; roll[1] = Math.sin(F.t * 6) * .35;
        if (Math.floor(F.t / .22) !== Math.floor((F.t - dt) / .22)) { _w.copy(P).add(o); emit(5, _w.x, _w.y, _w.z, .03, accent, -1.2); PG.sfx.tick(); } }
      ex[0] = ex[1] = o.x;
    }
    else if (type === "shove") {
      const L = 1 - who, e = Math.min(1, u / .3), k = u < .3 ? 0 : (u - .3) / .7;
      const push = aw(L, .24 * e);
      tip[who].copy(P).add(push).add(aw(who, .045)); grip[who] = u < .3 ? 1 : 0;
      if (u < .3) { tip[L].copy(P).add(push).add(aw(L, .045)); grip[L] = 1; }
      else { tip[L].copy(P).add(aw(L, .3 + k * .45)); tip[L].y += .45 * Math.sin(k * Math.PI * .8); ha[L] = .9 * Math.sin(k * Math.PI); roll[L] = Math.sin(k * 20) * .6 * (1 - k); ex[L] = -D[L].x * (1 - k) * .35; }
      if (u >= .3) { _w.copy(P).add(push); clash("shove", _w, true); }
    }
    else {   // victory: winner raises its gripper and wiggles, loser droops
      const L = 1 - who, e = Math.min(1, u * 3);
      tip[who].copy(P).add(aw(who, .5)); tip[who].y += .35 * e; ha[who] = 1.1 * e; roll[who] = Math.sin(F.t * 16) * .5 * e; grip[who] = Math.sin(F.t * 12) > 0 ? 1 : 0;
      tip[L].copy(P).add(aw(L, .62)); tip[L].y -= .55 * e; ha[L] = -1.2 * e; roll[L] = .25 * e;
      if (u > .02 && !F.hits.has("v")) { F.hits.add("v"); PG.sfx.ding(); }
    }
    arms.forEach((a, i) => { a.cur.lerp(tip[i], 1 - Math.pow(1e-6, dt)); a.fightHa = ha[i]; a.fightRoll = roll[i]; a.grip = grip[i];
      a.fightX = F.x + (i ? .6 : -.6) + ex[i]; });
    if (F.t > F.dur) stopFight();
  }

  /* ---------- loop ---------- */
  const clock = new T.Clock(); let time = 0;
  const ease = t => 1 - Math.pow(1 - Math.min(1, t), 3);
  const back = t => { const c = 1.7; t = Math.min(1, t) - 1; return 1 + (c + 1) * t * t * t + c * t * t; };
  let spin = .4;
  function frame() {
    const dt = Math.min(clock.getDelta(), .05); time += dt;
    // accent colour glides to the selected game's colour
    accent.lerp(wantColor, .08);
    for (const m of accentMats) (m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > 0 && !m.isSpriteMaterial ? m.emissive : m.color).copy(accent);
    portalLight.color.copy(accent);
    let charge = 0;
    if (fs.busy) {
      fs.t += dt; const p = Math.min(1, fs.t / prodTime); charge = p;
      if (Math.floor(fs.t * 15) !== Math.floor((fs.t - dt) * 15)) drawScreen(fs.g.title, p, fs.color, "FABRICATING");
      if (Math.random() < .4) emit(1, DROP_X, PORTAL_Y - .1, 0, PR * .8, accent, -.3);
      if (p >= 1) { fs.busy = false; spawn(fs.g); PG.sfx.clunk(); }
    }
    spin += ((fs.busy ? 6 : .5) - spin) * .06;
    horizon[0].rotation.z += dt * spin; horizon[1].rotation.z -= dt * spin * .7;
    hzMats.forEach(m => m.opacity = m.userData.base * (1 + charge * .8 + flash));
    { const busyDrop = items.some(x => x.state === "build" && x.t < (x.mv0 || 1) + .1); const want = fs.busy ? .3 + .7 * Math.min(1, fs.t / prodTime * 1.6) : busyDrop ? 1 : .04;
      irisOpen += (want - irisOpen) * Math.min(1, dt * (want > irisOpen ? 9 : 4)); setIris(irisOpen); }
    pulses.forEach(p => { const k = (time * (fs.busy ? 1.6 : .35) + p.userData.o) % 1; p.position.x = boomA.x - k * BL; p.material.opacity = (fs.busy ? .9 : .25) * Math.sin(k * Math.PI); });
    chuteGlow *= Math.pow(.25, dt); chute.material.opacity = chuteGlow * .35 + charge * .12;
    // arms: idle sway when they have nothing to do
    // personalities: bored arms start a play-fight; a tapped arm turns to look at you
    const busy = fs.busy || items.some(x => x.state === "build" || x.gagT >= 0) || arms.some(a => a.job && !a.job.fight);
    idleT = busy ? Math.min(idleT, 0) : idleT + dt;
    if (fight) stepFight(dt); else if (idleT > 7 && !reduce) startFight();
    let wantHa = [-Math.PI / 2, -Math.PI / 2], wantRoll = [0, 0];
    arms.forEach((a, i) => { if (a.look) { const L = a.look; L.t += dt; a.job = { look: true };
        a.sh.getWorldPosition(_a); _b.copy(camera.position).sub(_a); _b.y = 0; _b.normalize();
        _v.copy(_a).addScaledVector(_b, .95); _v.y += .7;
        if (L.n > 1) _v.addScaledVector(_c.set(-_b.z, 0, _b.x), Math.sin(L.t * 14) * .12);   // second tap: shakes its "head"
        a.cur.lerp(_v, 1 - Math.pow(.001, dt));
        wantHa[i] = Math.atan2(camera.position.y - a.cur.y, Math.hypot(camera.position.x - a.cur.x, camera.position.z - a.cur.z));
        wantRoll[i] = L.n > 1 ? 0 : Math.sin(L.t * 3.2) * .45;                  // curious head tilt
        a.grip = L.t < 1 ? (Math.sin(L.t * 18) > 0 ? 1 : 0) * (L.t > .35 ? 1 : 0) : 0;   // blinks its gripper
        if (L.t > 2.4) { a.look = null; a.job = null; } }
      else if (a.job && a.job.fight) { wantHa[i] = a.fightHa || 0; wantRoll[i] = a.fightRoll || 0; } });
    arms.forEach((a, i) => { drive(a, dt); if (!a.job) { _v.set(a.root.position.x - a.side * .25, DECK_Y + 1.4, a.z * .45); _v.y += Math.sin(time * 1.3 + a.side) * .04; _v.x += Math.sin(time * .7 + a.side * 2) * .05; a.cur.lerp(_v, 1 - Math.pow(.02, dt)); a.grip *= .8; }
      a.ha += (wantHa[i] - a.ha) * Math.min(1, dt * 9); a.roll += (wantRoll[i] - a.roll) * Math.min(1, dt * 9); solve(a, a.cur, a.ha, a.roll); });
    // station life: drifting stars, slow planet, neon flicker, the odd shooting star
    spaceTex.offset.x += dt * .004; planet.rotation.z += dt * .01; planet.position.x = .75 - Math.sin(time * .02) * .25;
    tubes.forEach((tb, i) => { const f = hsh(i * 7.1 + Math.floor(time * 6)) > .985 ? .3 : 1; tb.m.emissiveIntensity = tb.base * f; tb.w.material.opacity = .22 * f; });
    if (streak.material.opacity > 0) { streak.position.x += dt * 3; streak.position.y -= dt * .8; streak.material.opacity -= dt * 1.2; }
    else if (Math.random() < dt * .08) { streak.position.set(-VW / 2 + Math.random(), VH / 2 - .2 - Math.random() * .4, -.31); streak.rotation.z = -.26; streak.material.opacity = 1; }
    rimMat.emissiveIntensity = 2.6 + charge * 2 + flash * 3;
    portalLight.intensity = 2 + charge * 5 + flash * 10;
    stripMat.emissiveIntensity = 2.2 + charge * 2;
    bands.forEach((m, i) => m.emissiveIntensity = fs.busy ? (Math.sin(time * 14 - i * 1.4) > 0 ? 3.2 : .6) : 1 + Math.sin(time * 1.5 - i) * .3);
    core.rotation.set(time * .5, time * .7, 0); coreShell.rotation.set(-time * .3, time * .4, 0);
    const pulse = 1 + Math.sin(time * 2.2) * .06 + charge * .25; core.scale.setScalar(pulse); coreMat.emissiveIntensity = 2.2 + charge * 2.5;
    halo.material.opacity = .3 + charge * .3;
    crownRings[0].rotation.z += dt * (.6 + charge * 4); crownRings[1].rotation.z -= dt * (.4 + charge * 3);
    flash *= .9;
    screen.material.opacity = .92 + (Math.random() < .03 ? -.25 : 0);

    let moving = 0, show = null;
    for (let k = items.length - 1; k >= 0; k--) {
      const it = items[k], h = it.holder; it.t += dt;
      if (it.state !== "build") it.obj.userData.tick && it.obj.userData.tick(time);
      const bob = Math.sin(time * 2 + k) * .025;
      if (it.state === "build") {
        h.position.y = DECK_Y + HOVER; stepBuild(it, dt); if (it.t > it.mv0 && it.state === "build") moving = 1;
      } else if (it.state === "show") {
        show = it; stepGag(it, dt);
        // toy physics: spin momentum from drags/pokes, a hop + squash on each poke
        if (!(drag && drag.it === it)) { it.spin += it.vel * dt; it.vel *= Math.pow(.25, dt); it.spin *= Math.abs(it.vel) < .3 ? Math.pow(.6, dt) : 1; }
        let hop = 0, sq = 1;
        if (it.poke >= 0) { it.poke += dt; const p = it.poke;
          if (p < .5) hop = Math.sin(p / .5 * Math.PI) * .38;
          sq = p < .08 ? 1 - p / .08 * .22 : p < .5 ? 1 + .08 * Math.sin(p * 18) : 1 - .18 * Math.exp(-(p - .5) * 9) * Math.cos((p - .5) * 30);
          if (p > 1.2) it.poke = -1; }
        it.obj.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
        h.position.y = DECK_Y + HOVER + .08 * Math.min(1, it.t * 2) + bob + hop;
        it.obj.rotation.y = it.base + Math.sin(it.t * .5) * .5 + it.spin;
        it.lab.material.opacity = Math.min(1, it.lab.material.opacity + dt * 2);
        if (hint) { hint.position.set(h.position.x, DECK_Y - .12, .85); hint.material.opacity = Math.min(.85, hint.material.opacity + dt) * (hintGone ? 0 : 1); }
      } else if (it.state === "leave") {
        it.lab.material.opacity = Math.max(0, it.lab.material.opacity - dt * 4);
        h.position.x -= dt * 3.8; h.position.y = DECK_Y + HOVER + bob; moving = 1;
        const gx = TRACK_L + .25, near = h.position.x - gx;
        if (near < 1.2) { const s = Math.max(0, near / 1.2); it.obj.scale.setScalar(Math.max(.001, s)); it.hov.material.opacity = .35 * s; }
        if (near < .05) { if (Math.random() < .6) emit(10, gx + .1, DECK_Y + .7, 0, .5, it.color, -1); scene.remove(h); dispose(h); items.splice(k, 1); continue; }
      } else if (it.state === "launch") {
        it.hov.material.opacity *= .8;
        if (it.t < .18) { h.position.y -= dt * 1.2; it.obj.scale.setScalar(1 + it.t); }
        else { h.position.y += dt * (3 + (it.t - .18) * 30); it.obj.rotation.y += dt * 14; it.obj.scale.setScalar(Math.max(.4, 1.18 - (it.t - .18))); }
        it.lab.material.opacity *= .85;
        if (h.position.y > 14) { scene.remove(h); dispose(h); items.splice(k, 1); continue; }
      }
    }
    if (launchT >= 0) { launchT += dt; const k = launchT;
      burst.material.color.copy(launchColor); burst.scale.setScalar(1 + k * 9); burst.material.opacity = Math.max(0, 1 - k * 1.6);
      beam.material.color.copy(launchColor); beam.scale.set(S * (1 - Math.min(.5, k * .6)), 1 + k * 8, S * (1 - Math.min(.5, k * .6))); beam.position.y = DECK_Y + .85 * (1 + k * 8);
      beam.material.opacity = Math.max(0, .9 - k * .8);
      itemLight.color.copy(launchColor); itemLight.intensity = 25 * Math.max(0, 1 - k * 1.5);
      camera.position.y += Math.sin(time * 70) * .015 * Math.max(0, 1 - k * 2);
    }
    // chase lights + chevrons move when the track is running
    trackSpeed += ((moving ? 1 : .12) - trackSpeed) * .08;
    chevTex.offset.x += dt * trackSpeed * 2.2;
    const nodeT = time * (2 + trackSpeed * 10);
    for (let i = 0; i < NODES; i++) { const w = Math.pow(Math.max(0, Math.sin(nodeX[i] * 2.2 + nodeT)), 6);
      tmpC.copy(accent).multiplyScalar(.08 + w * (.25 + trackSpeed * .75));
      nodes.setColorAt(i * 2, tmpC); nodes.setColorAt(i * 2 + 1, tmpC); }
    nodes.instanceColor.needsUpdate = true;
    gate.rotation.x += dt * .3;

    itemLight.position.set(STOP_X + .4, DECK_Y + 1.1, 1);
    if (show) { itemLight.color.copy(show.color); itemLight.intensity += (4 - itemLight.intensity) * .08;
      const s = (time * .45) % 1; scanRing.position.y = .05 + s * 1.45; scanRing.material.color.copy(show.color); scanRing.material.opacity = .45 * Math.sin(s * Math.PI);
      padRing.scale.setScalar(1 + Math.sin(time * 3) * .03 + flashPad * .25);
      if (launchT < 0) { beam.material.color.copy(show.color); beam.material.opacity += (.16 - beam.material.opacity) * .05; }
    } else if (launchT < 0) { itemLight.intensity *= .9; scanRing.material.opacity *= .85; beam.material.opacity *= .85; }
    if (!show && hint) hint.material.opacity *= .8;
    finMat.emissiveIntensity = .25 + flashPad * 1.6; flashPad *= Math.pow(.15, dt);

    for (const s of sparks) if (s.userData.life > 0) { const u = s.userData; u.life -= dt * 1.6;
      s.position.x += u.vx * dt; s.position.y += u.vy * dt; s.position.z += u.vz * dt; u.vy -= dt * .8;
      s.material.opacity = Math.max(0, u.life); s.scale.setScalar(.03 + u.life * .05); }
    camera.lookAt(target.x + Math.sin(time * .15) * .08, target.y, target.z);

    con.update(dt, time);
    composer.render();
    requestAnimationFrame(frame);
  }

  // wait (briefly) for the real models so the first piece isn't a placeholder
  await Promise.race([Promise.all(loads), new Promise(r => setTimeout(r, 2500))]);
  requestAnimationFrame(frame);
  document.fonts && document.fonts.ready.then(() => { if (!fs.busy) drawScreen("Ready", 0, "#3ef6ff", "ONLINE"); });
  window.PG_3D = true;
  window.__con = con; window.__lab = { camera, target, items, arms, get fight() { return fight; } };
  addEventListener("pageshow", e => { if (e.persisted) { launchT = -1; beam.scale.set(S, 1, S); beam.position.y = DECK_Y + .85; burst.material.opacity = 0; PG.select(PG.sel, true); } });
  dispatchEvent(new Event("pg:ready"));
}
