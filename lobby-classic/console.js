/* THE CONSOLE: a real 3D control desk in the foreground of the lab.
   It rides with the camera (like a cockpit dashboard), so it always fills the bottom
   of the screen, but it is lit by the same lights and environment as the room.
   Parts: a steel desk with a neon lip + hazard band, a tilted monitor showing the
   selected game, a bay of push-keys (one per game), a slot-machine style SCROLL lever
   that clacks into a notch per row, and a big LAUNCH button. */
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function makeConsole({ scene, camera, el, PG }) {
  const GAMES = PG.GAMES, N = GAMES.length;
  const root = new T.Group(); if (!camera.parent) scene.add(camera); camera.add(root);
  const add = (p, o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); p.add(o); return o; };
  const G = () => new T.Group();
  function ctex(w, h, draw) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    t.userData.redraw = () => { const x = c.getContext("2d"); x.clearRect(0, 0, c.width, c.height); draw(x, c.width, c.height); t.needsUpdate = true; };
    t.userData.canvas = c; t.userData.redraw(); return t;
  }
  const rr = (x, X, Y, W, H, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); };
  const FONT = "'Chakra Petch', system-ui, sans-serif", SIGN = "'Tilt Neon', system-ui, sans-serif";

  /* ---------- materials ---------- */
  const brushed = ctex(512, 512, (x, w, h) => {
    x.fillStyle = "#80858d"; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 3000; i++) { x.fillStyle = Math.random() < .5 ? "rgba(255,255,255,.06)" : "rgba(0,0,0,.08)"; x.fillRect(Math.random() * w, Math.random() * h, 30 + Math.random() * 240, 1); }
  });
  brushed.wrapS = brushed.wrapT = T.RepeatWrapping; brushed.repeat.set(3, 3);
  const S = o => new T.MeshStandardMaterial(Object.assign({ envMapIntensity: 1 }, o));
  const mBody = S({ color: 0x4a5058, map: brushed, metalness: .8, roughness: .4 });
  const mPlate = S({ color: 0x2a2e35, map: brushed, metalness: .75, roughness: .45 });
  const mSteel = S({ color: 0xb4bac3, metalness: 1, roughness: .2 });
  const mDark = S({ color: 0x08090b, metalness: .4, roughness: .75 });
  const mBolt = S({ color: 0xd8dde4, metalness: 1, roughness: .12 });
  const mKnob = new T.MeshPhysicalMaterial({ color: 0xc8261f, metalness: .1, roughness: .25, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.2 });
  const hazTex = ctex(256, 32, (x, w, h) => {
    x.fillStyle = "#121317"; x.fillRect(0, 0, w, h); x.fillStyle = "#e8a91c";
    for (let i = -2; i < 10; i++) { x.beginPath(); x.moveTo(i * 32, h); x.lineTo(i * 32 + 16, h); x.lineTo(i * 32 + 32, 0); x.lineTo(i * 32 + 16, 0); x.closePath(); x.fill(); }
  });
  hazTex.wrapS = T.RepeatWrapping;
  const mHaz = S({ map: hazTex, metalness: .35, roughness: .55 });
  const accent = new T.Color(0x3ef6ff);
  const mNeon = new T.MeshBasicMaterial({ color: 0x3ef6ff });
  const clip = [new T.Plane(), new T.Plane()];
  const mCap = S({ color: 0x2b2f36, map: brushed, metalness: .75, roughness: .35, clippingPlanes: clip });
  const mBayBack = S({ color: 0x050607, metalness: .3, roughness: .8 });

  /* ---------- desk ---------- */
  const body = add(root, new T.Mesh(new T.BoxGeometry(1, 1, 1), mBody));
  const lipBar = add(root, new T.Mesh(new T.CylinderGeometry(.02, .02, 1, 24), mSteel)); lipBar.rotation.z = Math.PI / 2;
  const neon = add(root, new T.Mesh(new T.BoxGeometry(1, .008, .006), mNeon));
  const haz = add(root, new T.Mesh(new T.PlaneGeometry(1, .026), mHaz));
  const plateTex = ctex(512, 64, (x, w, h) => { x.font = `700 30px ${FONT}`; x.fillStyle = "#9aa3ae"; x.textBaseline = "middle"; x.letterSpacing = "6px"; x.fillText("FAB-01  ·  GAME SELECT", 8, h / 2); });
  const plate = add(root, new T.Mesh(new T.PlaneGeometry(.26, .0325), new T.MeshBasicMaterial({ map: plateTex, transparent: true, opacity: .8 })));
  const leds = []; for (let i = 0; i < 5; i++) { const m = new T.MeshBasicMaterial({ color: 0x222222 }); leds.push(add(root, new T.Mesh(new T.SphereGeometry(.0065, 12, 8), m))); }
  const bolts = []; for (let i = 0; i < 4; i++) bolts.push(add(root, new T.Mesh(new T.CylinderGeometry(.009, .009, .006, 6), mBolt)));
  bolts.forEach(b => b.rotation.x = Math.PI / 2);
  body.userData.kind = "deck";

  /* ---------- monitor ---------- */
  const mon = add(root, G());
  let monGeo = null, monAspect = 0;
  const bezel = add(mon, new T.Mesh(new T.BoxGeometry(1, 1, 1), mPlate));
  const screenMat = new T.MeshBasicMaterial({ color: 0xffffff });
  const screen = add(mon, new T.Mesh(new T.PlaneGeometry(1, 1), screenMat));
  let screenTex = null, sel = PG.sel || 0;
  const icons = GAMES.map(g => { const im = new Image(); const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${(PG.ICONS && (PG.ICONS[g.icon] || PG.ICONS.spark)) || ""}</svg>`;
    im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); return im; });
  // white svg tinted to a color, via an offscreen canvas
  function tinted(i, color, size) {
    const c = document.createElement("canvas"); c.width = c.height = size; const x = c.getContext("2d");
    if (icons[i].complete && icons[i].naturalWidth) { x.drawImage(icons[i], 0, 0, size, size); x.globalCompositeOperation = "source-in"; x.fillStyle = color; x.fillRect(0, 0, size, size); }
    return c;
  }
  function wrap(x, text, maxW, maxLines) {
    const words = String(text).split(" "), lines = []; let cur = "";
    for (const w of words) { const t = cur ? cur + " " + w : w; if (x.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) { lines.length = maxLines; let l = lines[maxLines - 1]; while (l.length && x.measureText(l + "…").width > maxW) l = l.slice(0, -1); lines[maxLines - 1] = l + "…"; }
    return lines;
  }
  function drawScreen(x, w, h) {
    const g = GAMES[sel], col = g.color;
    const bg = x.createRadialGradient(w * .3, 0, 0, w * .3, 0, w * 1.1); bg.addColorStop(0, col + "22"); bg.addColorStop(1, "#020405");
    x.fillStyle = "#020405"; x.fillRect(0, 0, w, h); x.fillStyle = bg; x.fillRect(0, 0, w, h);
    const ic = tinted(sel, col, 256); x.globalAlpha = .16; const isz = h * .9; x.drawImage(ic, w - isz * .92, h * .05, isz, isz); x.globalAlpha = 1;
    const p = w * .05; let y = h * .2;
    const kick = g.shelf === "lab" ? "FRESH FROM THE LAB" : g.shelf === "kids" ? "FOR THE KIDS" : "ARCADE";
    x.font = `700 ${Math.round(h * .085)}px ${FONT}`; x.letterSpacing = "6px"; x.fillStyle = col; x.textBaseline = "middle";
    x.beginPath(); x.arc(p + h * .025, y, h * .022, 0, 7); x.fill(); x.fillText(kick, p + h * .07, y);
    x.letterSpacing = "0px";
    let fs = Math.round(h * .27); x.font = `400 ${fs}px ${SIGN}`;
    while (x.measureText(g.title).width > w - p * 2 && fs > 20) { fs -= 4; x.font = `400 ${fs}px ${SIGN}`; }
    y = h * .2 + h * .08 + fs * .55;
    x.shadowColor = col; x.shadowBlur = fs * .35; x.fillStyle = col; x.fillText(g.title, p, y); x.shadowBlur = fs * .1; x.fillStyle = "#ffffff"; x.globalAlpha = .85; x.fillText(g.title, p, y); x.globalAlpha = 1; x.shadowBlur = 0;
    x.font = `500 ${Math.round(h * .085)}px ${FONT}`; x.fillStyle = "#b9c4d4";
    const lines = wrap(x, g.tagline + " · " + g.controls, w - p * 2, h / w > .6 ? 3 : 2);
    y += fs * .5 + h * .07; lines.forEach((l, k) => x.fillText(l, p, y + k * h * .105));
    x.font = `700 ${Math.round(h * .062)}px ${FONT}`; x.letterSpacing = "5px"; x.fillStyle = "#7d8796"; x.textAlign = "right";
    x.fillText("PRESS PLAY  ▶", w - p, h * .9); x.textAlign = "left"; x.letterSpacing = "0px";
    x.fillStyle = "rgba(0,0,0,.28)"; for (let k = 0; k < h; k += 4) x.fillRect(0, k, w, 1.5);
    const gl = x.createLinearGradient(0, 0, w * .6, h); gl.addColorStop(0, "rgba(255,255,255,.06)"); gl.addColorStop(.5, "rgba(255,255,255,0)"); x.fillStyle = gl; x.fillRect(0, 0, w, h);
  }

  /* ---------- launch button ---------- */
  const launch = add(root, G());
  const lBase = add(launch, new T.Mesh(new T.CylinderGeometry(1, 1.05, .25, 48), mPlate)); lBase.rotation.x = Math.PI / 2;
  const lBezel = add(launch, new T.Mesh(new T.TorusGeometry(.86, .07, 12, 48), mSteel), 0, 0, .13);
  const lWell = add(launch, new T.Mesh(new T.CircleGeometry(.8, 48), mDark), 0, 0, .126);
  const capTex = ctex(256, 256, (x, w, h) => {
    const col = GAMES[sel].color, g = x.createRadialGradient(w / 2, h * .35, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, "#ffffff"); g.addColorStop(.35, col); g.addColorStop(1, "#111111"); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = "rgba(6,8,10,.88)"; x.font = `700 50px ${FONT}`; x.textAlign = "center"; x.textBaseline = "middle"; x.letterSpacing = "6px";
    x.shadowColor = "rgba(255,255,255,.35)"; x.shadowBlur = 4; x.fillText("PLAY", w / 2 + 3, h * .58);
    x.beginPath(); x.moveTo(w / 2 - 12, h * .27); x.lineTo(w / 2 + 16, h * .36); x.lineTo(w / 2 - 12, h * .45); x.closePath(); x.fill();
  });
  const mCapTop = new T.MeshStandardMaterial({ map: capTex, emissiveMap: capTex, emissive: 0xffffff, emissiveIntensity: .3, roughness: .3, metalness: .1 });
  const mCapSide = S({ color: 0x3ef6ff, emissive: 0x3ef6ff, emissiveIntensity: .35, roughness: .3, metalness: .2 });
  const lCap = add(launch, new T.Mesh(new T.CylinderGeometry(.66, .7, .3, 48), [mCapSide, mCapTop, mCapSide]), 0, 0, .28);
  lCap.rotation.x = Math.PI / 2; lCap.rotation.y = Math.PI / 2;
  const ringMat = new T.MeshBasicMaterial({ color: 0x3ef6ff, transparent: true, opacity: .8 });
  const lRing = add(launch, new T.Mesh(new T.TorusGeometry(.96, .025, 8, 64), ringMat), 0, 0, .13);
  const lLabTex = ctex(256, 48, (x, w, h) => { x.font = `700 26px ${FONT}`; x.fillStyle = "#8d97a4"; x.textAlign = "center"; x.textBaseline = "middle"; x.letterSpacing = "8px"; x.fillText("LAUNCH", w / 2, h / 2); });
  const lLab = add(launch, new T.Mesh(new T.PlaneGeometry(1.5, .28), new T.MeshBasicMaterial({ map: lLabTex, transparent: true })), 0, -1.22, .01);
  [lBase, lBezel, lWell, lCap, lRing].forEach(m => m.userData.kind = "launch");
  let launchPress = 0;

  /* ---------- bay of keys ---------- */
  const bay = add(root, G());
  const bayBack = add(bay, new T.Mesh(new T.PlaneGeometry(1, 1), mBayBack)); bayBack.userData.kind = "bay";
  const walls = [0, 1, 2, 3].map(() => add(bay, new T.Mesh(new T.BoxGeometry(1, 1, 1), mSteel)));
  const keysG = add(bay, G());
  let capGeo = null, ringGeo = null, faceGeo = null, faceRatio = 0;
  const ringTex = ctex(256, 256, (x, w, h) => { x.strokeStyle = "#fff"; x.shadowColor = "#fff"; x.shadowBlur = 18; x.lineWidth = 10; rr(x, 22, 22, w - 44, h - 44, 30); x.stroke(); });
  const keys = GAMES.map((g, i) => {
    const k = { i, g: add(keysG, G()), press: 0, col: new T.Color(g.color) };
    k.cap = add(k.g, new T.Mesh(new T.BufferGeometry(), mCap));
    k.tex = ctex(256, 224, (x, w, h) => drawKey(x, w, h, i));
    k.faceMat = new T.MeshStandardMaterial({ map: k.tex, emissiveMap: k.tex, emissive: 0xffffff, emissiveIntensity: .3, roughness: .6, metalness: .05, color: 0x4a4a4a, clippingPlanes: clip });
    k.face = add(k.g, new T.Mesh(new T.BufferGeometry(), k.faceMat));
    k.ringMat = new T.MeshBasicMaterial({ map: ringTex, color: k.col.clone().multiplyScalar(1.6), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, clippingPlanes: clip });
    k.ring = add(k.g, new T.Mesh(new T.BufferGeometry(), k.ringMat));
    [k.cap, k.face, k.ring].forEach(m => { m.userData.kind = "key"; m.userData.i = i; });
    icons[i].onload = () => k.tex.userData.redraw();
    return k;
  });
  function drawKey(x, w, h, i) {
    const g = GAMES[i], on = i === sel;
    const bg = x.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, on ? "#1b2128" : "#14171c"); bg.addColorStop(1, "#08090b");
    x.fillStyle = bg; rr(x, 0, 0, w, h, 18); x.fill();
    x.strokeStyle = on ? g.color : "rgba(255,255,255,.08)"; x.lineWidth = on ? 5 : 2; rr(x, 3, 3, w - 6, h - 6, 16); x.stroke();
    const isz = Math.round(Math.min(h * .42, w * .4)), pad = w * .08;
    const ig = x.createRadialGradient(pad + isz / 2, pad + isz / 2, 0, pad + isz / 2, pad + isz / 2, isz * .8); ig.addColorStop(0, g.color + "44"); ig.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = "#030405"; rr(x, pad, pad, isz, isz, 10); x.fill(); x.fillStyle = ig; x.fill();
    const ic = tinted(i, g.color, 128); x.shadowColor = g.color; x.shadowBlur = 14; x.drawImage(ic, pad + isz * .14, pad + isz * .14, isz * .72, isz * .72);
    x.shadowBlur = 0; const ic2 = tinted(i, "#ffffff", 128); x.globalAlpha = .55; x.drawImage(ic2, pad + isz * .14, pad + isz * .14, isz * .72, isz * .72); x.globalAlpha = 1;
    if (g.shelf === "lab" || g.shelf === "kids") {
      x.font = `700 ${Math.round(w * .07)}px ${FONT}`; x.letterSpacing = "3px"; const t = g.shelf === "lab" ? "NEW" : "KIDS", tw = x.measureText(t).width + 16;
      if (g.shelf === "lab") { x.fillStyle = "#ffc23a"; rr(x, w - pad - tw, pad, tw, w * .1, 6); x.fill(); x.fillStyle = "#000"; } else x.fillStyle = "#7d8796";
      x.textBaseline = "middle"; x.fillText(t, w - pad - tw + 8, pad + w * .05); x.letterSpacing = "0px";
    }
    let fs = Math.round(w * .125); x.font = `600 ${fs}px ${FONT}`; x.fillStyle = "#eef4ff"; x.textBaseline = "alphabetic";
    const lines = wrap(x, g.title, w - pad * 2, 2);
    const by = h - pad * .9; lines.reverse().forEach((l, k) => x.fillText(l, pad, by - k * fs * 1.08));
  }

  /* ---------- scroll lever ---------- */
  const lever = add(root, G());
  const lvPlate = add(lever, new T.Mesh(new T.BufferGeometry(), mPlate));
  const lvSlot = add(lever, new T.Mesh(new T.PlaneGeometry(1, 1), mDark));
  const lvHub = add(lever, new T.Mesh(new T.CylinderGeometry(1, 1, 1, 32), mSteel)); lvHub.rotation.z = Math.PI / 2;
  const lvCaps = [0, 1].map(() => { const m = add(lever, new T.Mesh(new T.CylinderGeometry(1, 1, 1, 6), mBolt)); m.rotation.z = Math.PI / 2; return m; });
  const lvArm = add(lever, G());
  const lvRod = add(lvArm, new T.Mesh(new T.CylinderGeometry(1, 1, 1, 16), mSteel)); lvRod.rotation.x = Math.PI / 2;
  const lvCollarMat = new T.MeshBasicMaterial({ color: 0x3ef6ff });
  const lvCollar = add(lvArm, new T.Mesh(new T.TorusGeometry(1, .3, 8, 24), lvCollarMat));
  const lvKnob = add(lvArm, new T.Mesh(new T.SphereGeometry(1, 32, 24), mKnob));
  const lvTicks = add(lever, G());
  const lvLabTex = ctex(256, 48, (x, w, h) => { x.font = `700 26px ${FONT}`; x.fillStyle = "#8d97a4"; x.textAlign = "center"; x.textBaseline = "middle"; x.letterSpacing = "6px"; x.fillText("SCROLL", w / 2, h / 2); });
  const lvLab = add(lever, new T.Mesh(new T.PlaneGeometry(1, .1875), new T.MeshBasicMaterial({ map: lvLabTex, transparent: true })));
  [lvPlate, lvSlot, lvHub, lvRod, lvCollar, lvKnob, ...lvCaps].forEach(m => m.userData.kind = "lever");
  const aOf = f => -1.2 + 2.4 * f;

  /* ---------- lights that belong to the desk ---------- */
  const fill = add(root, new T.PointLight(0xe4f0ff, 1, 0, 2));
  const glowL = add(root, new T.PointLight(0x3ef6ff, .2, 0, 2));

  /* ---------- the observation window ----------
     We sit in a dim control room. The lab is on the far side of a big pane of glass:
     a gunmetal frame (header, side pillars, a wall under the sill) with the glass in it,
     faint glare streaks, dust and smudges, and a soft reflection of the desk's neon. */
  const win = new T.Group(); camera.add(win);
  const mFrame = S({ color: 0x23262c, map: brushed, metalness: .8, roughness: .45 });
  const mWall = S({ color: 0x2a2e35, map: brushed, metalness: .6, roughness: .6 });
  const mSeal = S({ color: 0x050506, metalness: .2, roughness: .9 });
  const frameParts = { head: new T.Mesh(new T.BoxGeometry(1, 1, 1), mFrame), sill: new T.Mesh(new T.BoxGeometry(1, 1, 1), mFrame), wall: new T.Mesh(new T.BoxGeometry(1, 1, 1), mWall),
    left: new T.Mesh(new T.BoxGeometry(1, 1, 1), mFrame), right: new T.Mesh(new T.BoxGeometry(1, 1, 1), mFrame) };
  Object.values(frameParts).forEach(m => win.add(m));
  const seals = [0, 1, 2, 3].map(() => add(win, new T.Mesh(new T.BoxGeometry(1, 1, 1), mSeal)));
  const trimMat = new T.MeshBasicMaterial({ color: 0x3ef6ff, transparent: true, opacity: .55 });
  const trim = add(win, new T.Mesh(new T.BoxGeometry(1, 1, 1), trimMat));
  const trims = [0, 1, 2].map(() => add(win, new T.Mesh(new T.BoxGeometry(1, 1, 1), trimMat)));
  const glassTex = ctex(1024, 640, (x, w, h) => {
    x.fillStyle = "rgba(150,205,225,.035)"; x.fillRect(0, 0, w, h);
    const band = (x0, wd, a) => { x.save(); x.translate(x0, 0); x.transform(1, 0, -.55, 1, 0, 0); const g = x.createLinearGradient(0, 0, wd, 0);
      g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(.5, `rgba(235,248,255,${a})`); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, wd, h); x.restore(); };
    band(w * .2, w * .16, .07); band(w * .34, w * .04, .08); band(w * .78, w * .1, .05);
    for (let i = 0; i < 14; i++) { const gx = Math.random() * w, gy = Math.random() * h, r = 30 + Math.random() * 90, g = x.createRadialGradient(gx, gy, 0, gx, gy, r);
      g.addColorStop(0, "rgba(220,235,245,.045)"); g.addColorStop(1, "rgba(220,235,245,0)"); x.fillStyle = g; x.fillRect(gx - r, gy - r, r * 2, r * 2); }
    for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(230,240,250,${.04 + Math.random() * .14})`; const r = Math.random() * 1.6 + .3; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, r, 0, 7); x.fill(); }
    // reflections of the control room's ceiling light bars, softly in the glass
    x.filter = "blur(10px)"; x.fillStyle = "rgba(220,240,255,.07)";
    x.fillRect(w * .08, h * .06, w * .34, h * .035); x.fillRect(w * .56, h * .06, w * .34, h * .035);
    x.fillStyle = "rgba(220,240,255,.035)"; x.fillRect(w * .14, h * .15, w * .26, h * .02); x.fillRect(w * .6, h * .15, w * .26, h * .02); x.filter = "none";
    const v = x.createLinearGradient(0, 0, 0, h); v.addColorStop(0, "rgba(0,0,0,.28)"); v.addColorStop(.18, "rgba(0,0,0,0)"); v.addColorStop(.85, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.2)"); x.fillStyle = v; x.fillRect(0, 0, w, h);
    const sx = x.createLinearGradient(0, 0, w, 0); sx.addColorStop(0, "rgba(0,0,0,.22)"); sx.addColorStop(.08, "rgba(0,0,0,0)"); sx.addColorStop(.92, "rgba(0,0,0,0)"); sx.addColorStop(1, "rgba(0,0,0,.22)"); x.fillStyle = sx; x.fillRect(0, 0, w, h);
  });
  const glass = add(win, new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: glassTex, transparent: true, depthWrite: false })));
  const reflTex = ctex(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, h, 0, 0); g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(.35, "rgba(255,255,255,.12)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const reflMat = new T.MeshBasicMaterial({ map: reflTex, color: 0x3ef6ff, transparent: true, opacity: .14, blending: T.AdditiveBlending, depthWrite: false });
  const refl = add(win, new T.Mesh(new T.PlaneGeometry(1, 1), reflMat));
  glass.renderOrder = refl.renderOrder = 10;
  const roomLight = add(win, new T.PointLight(0xa9c3dc, 1, 0, 2));   // dim control-room light on our side of the glass
  const wallParts = [0, 1, 2].map(() => add(win, new T.Mesh(new T.BoxGeometry(1, 1, 1), mWall)));
  function layoutWindow(dir, yTop, h) {
    const dW = 3.4, fd = .32, at = (nx, ny, d) => { const v = dir(nx, ny); return v.multiplyScalar(d / -v.z); };
    const gap = 2 * (narrow ? .05 : .06);                  // wall strip under the sill (NDC)
    const ix = narrow ? .9 : .94, iy = narrow ? .965 : .95;
    const BL = at(-ix, yTop + gap, dW), TR = at(ix, iy, dW), bottomWall = at(0, yTop - .05, dW);
    const E = at(1.2, 1.2, dW), E2 = at(-1.2, -1, dW);    // a bit past the screen edges
    const W = TR.x - BL.x, H = TR.y - BL.y, ox = (BL.x + TR.x) / 2, oy = (BL.y + TR.y) / 2;
    const pw = W * (narrow ? .035 : .018), zf = -dW + fd / 2;
    // the control-room wall around the opening
    wallParts[0].scale.set(E.x * 2, E.y - TR.y, .05); wallParts[0].position.set(0, (E.y + TR.y) / 2, -dW - .02);
    wallParts[1].scale.set(BL.x - E2.x, E.y - E2.y, .05); wallParts[1].position.set((BL.x + E2.x) / 2, (E.y + E2.y) / 2, -dW - .02);
    wallParts[2].scale.set(E.x - TR.x, E.y - E2.y, .05); wallParts[2].position.set((E.x + TR.x) / 2, (E.y + E2.y) / 2, -dW - .02);
    const wallH = Math.max(.01, BL.y - bottomWall.y + .6);
    frameParts.wall.scale.set(E.x * 2, wallH, .05); frameParts.wall.position.set(0, BL.y - wallH / 2, -dW - .02);
    // a heavy frame around the opening that sticks out toward us (its inner faces show in perspective)
    frameParts.left.scale.set(pw, H + pw * 2, fd); frameParts.left.position.set(BL.x - pw / 2, oy, zf);
    frameParts.right.scale.set(pw, H + pw * 2, fd); frameParts.right.position.set(TR.x + pw / 2, oy, zf);
    frameParts.head.scale.set(W + pw * 2, pw, fd); frameParts.head.position.set(ox, TR.y + pw / 2, zf);
    frameParts.sill.scale.set(W + pw * 2, pw * 1.2, fd * 2.2); frameParts.sill.position.set(ox, BL.y - pw * .6, -dW + fd * 1.1);
    roomLight.position.set(ox, TR.y + H * .1, -dW + 1.3); roomLight.intensity = 1.6;
    glass.scale.set(W, H, 1); glass.position.set(ox, oy, -dW - .005);
    refl.scale.set(W, H * .5, 1); refl.position.set(ox, BL.y + H * .25, -dW - .004);
    const st = pw * .3;   // rubber seal where glass meets frame
    seals[0].scale.set(W, st, .04); seals[0].position.set(ox, BL.y + st / 2, -dW);
    seals[1].scale.set(W, st, .04); seals[1].position.set(ox, TR.y - st / 2, -dW);
    seals[2].scale.set(st, H, .04); seals[2].position.set(BL.x + st / 2, oy, -dW);
    seals[3].scale.set(st, H, .04); seals[3].position.set(TR.x - st / 2, oy, -dW);
    const tw = pw * .12, zt = -dW + fd + .002;   // thin neon line on the front edge of the frame
    trim.scale.set(W + pw * 2, tw, .01); trim.position.set(ox, BL.y - pw * 1.2 + tw, -dW + fd * 2.2 + .002);
    trims[0].scale.set(tw, H, .01); trims[0].position.set(BL.x - tw / 2, oy, zt);
    trims[1].scale.set(tw, H, .01); trims[1].position.set(TR.x + tw / 2, oy, zt);
    trims[2].scale.set(W, tw, .01); trims[2].position.set(ox, TR.y + tw / 2, zt);
  }

  /* ---------- layout (re-run on resize) ---------- */
  let L = null, cols = 3, VR = 2, rows = 1, maxS = 0, kw = .2, kh = .2, s = 0, sTarget = 0, narrow = true, lastNotch = 0;
  let safeB = 0; { const p = document.createElement("div"); p.style.cssText = "position:fixed;bottom:0;height:env(safe-area-inset-bottom);visibility:hidden"; document.body.appendChild(p); safeB = p.offsetHeight; p.remove(); }
  const v3 = () => new T.Vector3();
  function layout(w, h, hTop) {
    narrow = w / h < 1.25;
    const inv = camera.projectionMatrixInverse;
    const dir = (nx, ny) => v3().set(nx, ny, .5).applyMatrix4(inv).normalize();
    const yTop = 1 - 2 * hTop / h, yBot = -1 + 2 * (safeB + 4) / h;
    const tilt = narrow ? .55 : .7, d0 = 2;
    const dt = dir(0, yTop), P0 = dt.clone().multiplyScalar(d0 / -dt.z);
    const n = v3().set(0, Math.sin(tilt), Math.cos(tilt)), yAx = v3().set(0, Math.cos(tilt), -Math.sin(tilt));
    const onPlane = d => d.clone().multiplyScalar(n.dot(P0) / n.dot(d));
    const Pb = onPlane(dir(0, yBot)), Wb = onPlane(dir(1, yBot)).distanceTo(onPlane(dir(-1, yBot)));
    const Ws = Wb * (narrow ? .96 : .94), Ls = P0.clone().sub(Pb).dot(yAx) / Ws;
    root.position.copy(P0); root.rotation.set(-tilt, 0, 0); root.scale.setScalar(Ws);

    const bw = 3, bl = Ls + 1.2;
    body.scale.set(bw, bl, .1); body.position.set(0, -bl / 2 + .028, -.05);
    lipBar.scale.set(1, bw, 1); lipBar.position.set(0, .028, -.006);
    neon.scale.x = bw; neon.position.set(0, .002, .002);
    haz.scale.x = bw; haz.position.set(0, -.022, .001); hazTex.repeat.x = bw / (.026 * 8);
    const v0 = -.05, v1 = -Ls + .02;
    plate.position.set(-.5 + .13 + .02, v0 - .002, .001); plate.visible = narrow;
    leds.forEach((m, k) => m.position.set(.46 - k * .022, v0 - .002, .002));
    let M, B, V, Lc;
    if (narrow) {
      const top = v0 - .035, hA = Math.min(.36, Math.max(.2, (top - v1) * .3));
      M = { x0: -.48, x1: .13, y0: top, y1: top - hA };
      Lc = { x: .32, y: top - hA * .46, r: Math.min(hA * .34, .13) };
      B = { x0: -.48, x1: .28, y0: top - hA - .05, y1: v1 };
      V = { x0: .3, x1: .48, y0: B.y0, y1: v1 };
    } else {
      const top = v0 - .03;
      M = { x0: -.49, x1: -.2, y0: top, y1: v1 + .01 };
      B = { x0: -.18, x1: .27, y0: top, y1: v1 };
      V = { x0: .285, x1: .355, y0: top, y1: v1 };
      Lc = { x: .43, y: (top + v1) / 2 + .015, r: Math.min(.06, (top - v1) * .3) };
    }
    L = { M, B, V, Lc, Ls };
    bolts.forEach((b, k) => b.position.set(k % 2 ? .485 : -.485, k < 2 ? v0 - .006 : v1 + .006, .002)); bolts.forEach(b => b.visible = false);

    // monitor, hinged at its bottom edge and tipped up toward you
    const mw = M.x1 - M.x0, mh = M.y0 - M.y1;
    mon.position.set((M.x0 + M.x1) / 2, M.y1, .004); mon.rotation.x = narrow ? .32 : .26;
    bezel.scale.set(mw, mh, .03); bezel.position.set(0, mh / 2, .0);
    const sw = mw - .024, sh = mh - .024;
    screen.scale.set(sw, sh, 1); screen.position.set(0, mh / 2, .0155);
    const asp = sw / sh;
    if (!screenTex || Math.abs(asp - monAspect) > .05) { monAspect = asp; if (screenTex) screenTex.dispose();
      screenTex = ctex(1024, Math.round(1024 / asp), drawScreen); screenMat.map = screenTex; screenMat.needsUpdate = true; }

    // launch button
    launch.position.set(Lc.x, Lc.y, .0); launch.scale.setScalar(Lc.r);

    // bay + keys
    const bW = B.x1 - B.x0, bH = B.y0 - B.y1, D = .03;
    bay.position.set((B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2, 0);
    bayBack.scale.set(bW, bH, 1); bayBack.position.z = .002;
    const t = .008;
    walls[0].scale.set(bW + t * 2, t, D); walls[0].position.set(0, bH / 2 + t / 2, D / 2);
    walls[1].scale.set(bW + t * 2, t, D); walls[1].position.set(0, -bH / 2 - t / 2, D / 2);
    walls[2].scale.set(t, bH, D); walls[2].position.set(-bW / 2 - t / 2, 0, D / 2);
    walls[3].scale.set(t, bH, D); walls[3].position.set(bW / 2 + t / 2, 0, D / 2);
    cols = narrow ? 3 : Math.max(4, Math.min(8, Math.round(bW / .085)));
    kw = bW / cols; VR = Math.max(1, Math.floor(bH / (kw * .95) + .15)); kh = bH / VR;
    rows = Math.ceil(N / cols); maxS = Math.max(0, rows - VR);
    s = sTarget = Math.min(maxS, Math.max(0, Math.round(sTarget)));
    [capGeo, ringGeo, faceGeo].forEach(g => g && g.dispose());
    capGeo = new RoundedBoxGeometry(kw * .9, kh * .88, .03, 2, Math.min(kw, kh) * .07);
    faceGeo = new T.PlaneGeometry(kw * .84, kh * .8); ringGeo = new T.PlaneGeometry(kw * 1.02, kh * 1.0);
    const ratio = Math.round((kh * .8) / (kw * .84) * 100) / 100;
    keys.forEach(k => { k.cap.geometry = capGeo; k.face.geometry = faceGeo; k.ring.geometry = ringGeo; k.face.position.z = .0152; k.ring.position.z = -.004;
      if (ratio !== faceRatio) { const c = k.tex.userData.canvas; c.height = Math.round(256 * ratio); k.tex.dispose(); k.tex.userData.redraw(); } });
    faceRatio = ratio;
    bay.userData.bW = bW; bay.userData.bH = bH; bay.userData.D = D;

    // lever
    const lw = V.x1 - V.x0, lh = V.y0 - V.y1, cx = (V.x0 + V.x1) / 2, cy = (V.y0 + V.y1) / 2 + (narrow ? .02 : .006);
    lever.position.set(cx, cy, 0);
    if (lvPlate.geometry) lvPlate.geometry.dispose();
    lvPlate.geometry = new RoundedBoxGeometry(lw * .78, lh * .96, .02, 2, lw * .1); lvPlate.position.set(0, -(narrow ? .02 : .006), .0);
    const arm = Math.min(lh * .38, narrow ? .2 : .09), hubR = lw * (narrow ? .14 : .2);
    lvSlot.scale.set(lw * .1, arm * 2.1, 1); lvSlot.position.set(0, 0, .0105);
    lvHub.scale.set(hubR, lw * .5, hubR); lvHub.position.set(0, 0, .014);
    lvCaps.forEach((c, k) => { c.scale.set(hubR * .55, .006, hubR * .55); c.position.set((k ? 1 : -1) * lw * .25, 0, .014); });
    lvArm.position.set(0, 0, .014);
    lvRod.scale.set(lw * .045, arm, lw * .045); lvRod.position.set(0, 0, arm / 2);
    lvCollar.scale.setScalar(lw * .07); lvCollar.position.set(0, 0, arm * .78);
    lvKnob.scale.setScalar(lw * (narrow ? .17 : .22)); lvKnob.position.set(0, 0, arm + lw * .1);
    lvLab.scale.setScalar(lw * .7); lvLab.position.set(0, -lh / 2 + lw * .12 - (narrow ? .02 : .006), .0115);
    lvTicks.clear();
    const nT = Math.max(1, maxS);
    for (let k = 0; k <= nT; k++) { const a = aOf(maxS ? k / maxS : 0), y = -arm * Math.sin(a);
      const m = new T.Mesh(new T.PlaneGeometry(lw * .16, .005), new T.MeshBasicMaterial({ color: 0x59606a }));
      m.position.set(-lw * .2, y, .011); lvTicks.add(m); const m2 = m.clone(); m2.material = m.material; m2.position.x = lw * .2; lvTicks.add(m2); }
    lever.userData.arm = arm;

    fill.position.set(0, -Ls * .45, .9); fill.intensity = 1.3 * Ws * Ws;   // scale-aware (inverse square)
    glowL.position.set(0, -.02, .12); glowL.intensity = .012 * Ws * Ws;
    keys.forEach(k => k.tex.userData.redraw());
    layoutWindow(dir, yTop, h);
  }

  /* ---------- selection ---------- */
  function setSel(i) {
    const old = sel; sel = i; accent.set(GAMES[i].color);
    mNeon.color.copy(accent).multiplyScalar(1.7); trimMat.color.copy(accent); reflMat.color.copy(accent); ringMat.color.copy(accent).multiplyScalar(1.4); lvCollarMat.color.copy(accent).multiplyScalar(1.5);
    mCapSide.color.copy(accent).multiplyScalar(.6); mCapSide.emissive.copy(accent); glowL.color.copy(accent);
    capTex.userData.redraw(); screenTex && screenTex.userData.redraw();
    keys[old] && keys[old].tex.userData.redraw(); keys[i].tex.userData.redraw();
    const r = Math.floor(i / cols); if (r < sTarget) sTarget = r; else if (r > sTarget + VR - 1) sTarget = Math.min(maxS, r - VR + 1);
  }
  addEventListener("pg:select", e => setSel(e.detail.i));
  document.fonts && document.fonts.ready.then(() => { keys.forEach(k => k.tex.userData.redraw()); screenTex && screenTex.userData.redraw(); capTex.userData.redraw(); plateTex.userData.redraw(); lLabTex.userData.redraw(); lvLabTex.userData.redraw(); });

  /* ---------- input ---------- */
  const rc = new T.Raycaster(), ndc = new T.Vector2();
  function hit(e) {
    const r = el.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    rc.setFromCamera(ndc, camera);
    for (const h of rc.intersectObject(root, true)) {
      const k = h.object.userData.kind;
      if (k === "key" && (clip[0].distanceToPoint(h.point) < 0 || clip[1].distanceToPoint(h.point) < 0)) continue;
      return { kind: k || "deck", o: h.object };
    }
    return null;
  }
  const proj = p => { const v = p.clone().project(camera), r = el.getBoundingClientRect(); return { x: (v.x + 1) / 2 * r.width, y: (1 - v.y) / 2 * r.height }; };
  function rowPx() { const a = bay.localToWorld(v3().set(0, 0, 0)), b = bay.localToWorld(v3().set(0, -kh, 0)); return Math.max(10, proj(b).y - proj(a).y); }
  let drag = null;
  function down(e) {
    const h = hit(e); if (!h) return false;
    e.preventDefault && e.preventDefault();
    if (h.kind === "key" || h.kind === "bay") {
      drag = { type: "bay", y0: e.clientY, s0: s, moved: false, key: h.kind === "key" ? h.o.userData.i : -1, rp: rowPx() };
      if (drag.key >= 0) keys[drag.key].press = .5;
    } else if (h.kind === "lever" && maxS > 0) {
      const arm = lever.userData.arm, ys = [];
      for (let k = 0; k <= 32; k++) { const a = aOf(k / 32); ys.push(proj(lever.localToWorld(v3().set(0, -Math.sin(a) * arm, Math.cos(a) * arm))).y); }
      drag = { type: "lever", ys }; PG.sfx.grab && PG.sfx.grab(); PG.buzz && PG.buzz(6); leverTo(e.clientY);
    } else if (h.kind === "launch") { press(); return true; }
    else return true;
    try { el.setPointerCapture(e.pointerId); } catch (er) {}
    return true;
  }
  function leverTo(py) {
    const ys = drag.ys; let f;
    if (py <= ys[0]) f = 0; else if (py >= ys[32]) f = 1;
    else { let k = 0; while (k < 31 && ys[k + 1] < py) k++; f = (k + (py - ys[k]) / Math.max(1e-3, ys[k + 1] - ys[k])) / 32; }
    s = sTarget = f * maxS;
  }
  function move(e) {
    if (!drag) { const h = hit(e); el.style.cursor = h && h.kind !== "deck" ? (h.kind === "lever" ? "grab" : "pointer") : ""; return !!h; }
    if (drag.type === "bay") {
      const dy = e.clientY - drag.y0; if (Math.abs(dy) > 7) { drag.moved = true; if (drag.key >= 0) keys[drag.key].press = 0; }
      if (drag.moved) s = sTarget = Math.max(-.3, Math.min(maxS + .3, drag.s0 - dy / drag.rp));
    } else { leverTo(e.clientY); el.style.cursor = "grabbing"; }
    return true;
  }
  function up() {
    if (!drag) return false;
    const d = drag; drag = null; el.style.cursor = "";
    if (d.type === "bay" && !d.moved && d.key >= 0) { const i = d.key; keys[i].press = 1; if (i === PG.sel) press(); else PG.select(i); }
    sTarget = Math.max(0, Math.min(maxS, Math.round(s)));
    if (d.type === "lever") PG.sfx.latch && PG.sfx.latch();
    return true;
  }
  function press() { launchPress = 1; PG.buzz && PG.buzz(20); setTimeout(() => PG.play && PG.play(), 140); }

  /* ---------- per frame ---------- */
  const _n = v3(), _p = v3();
  function update(dt, time) {
    if (!L) return;
    if (!drag || drag.type !== "lever") s += (sTarget - s) * Math.min(1, dt * (drag ? 30 : 10));
    const sc = Math.max(0, Math.min(maxS, s));
    const notch = Math.round(sc);
    if (notch !== lastNotch) { lastNotch = notch; if (drag && drag.type === "lever") { PG.sfx[notch === 0 || notch === maxS ? "clunk" : "notch"](); PG.buzz && PG.buzz(notch === 0 || notch === maxS ? 18 : 8); } }
    // keys
    const bW = bay.userData.bW, bH = bay.userData.bH, D = bay.userData.D;
    keys.forEach((k, i) => {
      const c = i % cols, r = Math.floor(i / cols), on = i === sel;
      k.press = Math.max(0, k.press - dt * 5);
      k.g.position.set(-bW / 2 + (c + .5) * kw, bH / 2 - (r - s + .5) * kh, .018 - (on ? .006 : 0) - k.press * .01);
      k.faceMat.emissiveIntensity = on ? .6 + Math.sin(time * 4) * .06 : .3;
      k.ringMat.opacity = on ? .55 + Math.sin(time * 4) * .15 : 0;
    });
    // clip planes at the top and bottom of the bay window (world space)
    root.updateWorldMatrix(true, true);
    _n.set(0, -1, 0).transformDirection(bay.matrixWorld); bay.localToWorld(_p.set(0, bH / 2, 0)); clip[0].setFromNormalAndCoplanarPoint(_n, _p);
    _n.set(0, 1, 0).transformDirection(bay.matrixWorld); bay.localToWorld(_p.set(0, -bH / 2, 0)); clip[1].setFromNormalAndCoplanarPoint(_n, _p);
    // lever follows the rack
    const f = maxS ? sc / maxS : 0, want = aOf(f) + (maxS ? (s - sc) * .15 : 0);
    lvArm.rotation.x += (want - lvArm.rotation.x) * Math.min(1, dt * (drag && drag.type === "lever" ? 40 : 14));
    lvTicks.children.forEach((m, k) => { const row = Math.floor(k / 2); m.material.color.set(maxS && row <= notch ? accent : 0x59606a); });
    // launch button
    launchPress = Math.max(0, launchPress - dt * 2.5);
    lCap.position.z = .28 - Math.min(1, launchPress * 2) * .14;
    mCapTop.emissiveIntensity = .28 + Math.sin(time * 3) * .06 + launchPress * .8;
    ringMat.opacity = .45 + Math.sin(time * 3) * .25 + launchPress * .5; lRing.scale.setScalar(1 + launchPress * .15);
    leds.forEach((m, k) => m.material.color.set(Math.sin(time * (1.3 + k * .7) + k * 2) > .2 ? (k === 0 ? accent : k % 2 ? 0x41ff8a : 0xffb02e) : 0x1a1b1e));
  }
  setSel(sel);
  const at = o => proj(o.getWorldPosition(v3()));
  return { root, layout, update, down, move, up, get sel() { return sel; }, get s() { return s; },
    debug: { knob: () => at(lvKnob), key: i => at(keys[i].face), launch: () => at(lCap), maxS: () => maxS } };
}
