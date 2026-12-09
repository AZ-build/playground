/* =====================================================================
   ART STUDIO — the studio itself.
   Layers (bottom to top): paper (CSS background, drawn again on export),
   paint, stroke (the stroke in progress), line art (coloring-page lines,
   never painted on), decor (stickers + words), overlay (guides, shape
   preview; never saved). Everything is 1200 x 900 and scaled with CSS.
   Saves go to IndexedDB (the Gallery); nothing needs the internet.
   ===================================================================== */
(() => {
"use strict";
const W = 1200, H = 900, CX = W / 2, CY = H / 2;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LITE = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency || 8) <= 4;
const TEMPLATES = window.ART_TEMPLATES || [], TCATS = window.ART_TEMPLATE_CATS || [];
const STICKERS = window.ART_STICKERS || [], SCATS = window.ART_STICKER_CATS || [];
const LESSONS = window.ART_LESSONS || [];
const LINE_RGB = [28, 20, 44];

/* ---------------------------------------------------------------- colors */
function hexToRgb(h) { h = String(h).replace("#", ""); if (h.length === 3) h = h.split("").map(c => c + c).join(""); const n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgbToHex(r, g, b) { return "#" + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join(""); }
function rgbToHsv(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; } return [h, mx ? d / mx : 0, mx]; }
function hsvToRgb(h, s, v) { const c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c; let r, g, b; if (h < 60) [r, g, b] = [c, x, 0]; else if (h < 120) [r, g, b] = [x, c, 0]; else if (h < 180) [r, g, b] = [0, c, x]; else if (h < 240) [r, g, b] = [0, x, c]; else if (h < 300) [r, g, b] = [x, 0, c]; else [r, g, b] = [c, 0, x]; return [(r + m) * 255, (g + m) * 255, (b + m) * 255]; }
function mixHex(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)); }
const tint = (c, t) => mixHex(c, "#ffffff", t);
// artists' shadows lean cool (a little blue/purple), not plain black
const shade = (c, t) => mixHex(c, "#1d1238", t);
function lum(c) { const [r, g, b] = hexToRgb(c); return (r * .3 + g * .59 + b * .11) / 255; }
// paint mixing (red / yellow / blue like real paint), for the mixing bowl
function rybToRgb(r, y, b) {
  const C = [[1, 1, 1], [1, 0, 0], [1, 1, 0], [1, .5, 0], [.163, .373, .6], [.5, 0, .5], [0, .66, .2], [.2, .094, 0]];
  const f = (i) => { const c = [0, 0, 0]; const w = [(1 - r) * (1 - y) * (1 - b), r * (1 - y) * (1 - b), (1 - r) * y * (1 - b), r * y * (1 - b), (1 - r) * (1 - y) * b, r * (1 - y) * b, (1 - r) * y * b, r * y * b]; for (let k = 0; k < 8; k++) c[i] += w[k] * C[k][i]; return c[i]; };
  return [f(0) * 255, f(1) * 255, f(2) * 255];
}
function mixDrops(d) { // d = {r,y,b,w,k} drop counts
  const tot = d.r + d.y + d.b + d.w + d.k; if (!tot) return null;
  const pig = d.r + d.y + d.b;
  let rgb = [255, 255, 255];
  if (pig) { const m = Math.max(d.r, d.y, d.b); rgb = rybToRgb(d.r / m, d.y / m, d.b / m); }
  else if (d.k) rgb = [26, 20, 40];
  let hex = rgbToHex(...rgb);
  if (pig && d.w) hex = tint(hex, d.w / (pig + d.w) * 0.9);
  if (d.k && (pig || d.w)) hex = mixHex(hex, "#14101e", d.k / tot * 0.95);
  return hex;
}

/* ----------------------------------------------------- sound + haptics */
let AC = null, muted = localStorage.getItem("as-mute") === "1";
function tone(f, d, type = "sine", v = .12, when = 0, slide = 0) {
  const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0008, t + d);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + .02);
}
function snd(kind) {
  if (muted) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === "suspended") AC.resume();
    switch (kind) {
      case "tap": tone(880, .06, "triangle", .07); break;
      case "pick": tone(660, .07, "sine", .09); tone(990, .08, "sine", .06, .04); break;
      case "pop": tone(300, .12, "sine", .16, 0, 900); break;
      case "fill": tone(220, .22, "sine", .15, 0, 660); break;
      case "undo": tone(520, .09, "triangle", .08, 0, 330); break;
      case "mix": tone(400, .1, "sine", .1, 0, 700); tone(500, .1, "sine", .06, .07, 900); break;
      case "save": [523, 659, 784, 1046].forEach((f, i) => tone(f, .18, "triangle", .1, i * .08)); break;
      case "star": [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, .22, "sine", .09, i * .07)); break;
      case "trash": tone(300, .25, "sawtooth", .05, 0, 80); break;
    }
  } catch (e) {}
}
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

/* ---------------------------------------------------------- toast + fx */
let toastT = 0;
function toast(msg, sw) {
  const t = $("#toast"); t.querySelector("span").textContent = msg;
  const i = t.querySelector("i"); i.style.display = sw ? "block" : "none"; if (sw) i.style.background = sw;
  t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2200);
}
const fx = $("#fx"), fxx = fx.getContext("2d"); let parts = [], fxOn = false;
function confetti(n = 90, x = innerWidth / 2, y = innerHeight / 2) {
  fx.width = innerWidth; fx.height = innerHeight;
  const cols = ["#ff4f8b", "#ffd23f", "#33c3ff", "#49d17a", "#7a4cff", "#ff8a3d"];
  for (let i = 0; i < (LITE ? n / 2 : n); i++) { const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 9; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 6, r: 4 + Math.random() * 6, c: cols[i % 6], a: Math.random() * 6, va: (Math.random() - .5) * .4, life: 70 + Math.random() * 40, star: Math.random() < .3 }); }
  if (!fxOn) { fxOn = true; requestAnimationFrame(fxLoop); }
}
function fxLoop() {
  fxx.clearRect(0, 0, fx.width, fx.height);
  parts = parts.filter(p => p.life-- > 0);
  for (const p of parts) {
    p.vy += .32; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.a += p.va;
    fxx.save(); fxx.translate(p.x, p.y); fxx.rotate(p.a); fxx.globalAlpha = Math.min(1, p.life / 25); fxx.fillStyle = p.c;
    if (p.star) { starPath(fxx, 0, 0, p.r * 1.3, p.r * .55, 5); fxx.fill(); } else fxx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
    fxx.restore();
  }
  if (parts.length) requestAnimationFrame(fxLoop); else { fxOn = false; fxx.clearRect(0, 0, fx.width, fx.height); }
}
const busy = on => $("#busy").classList.toggle("on", !!on);

/* ------------------------------------------------------------- shapes */
function starPath(c, x, y, R, r, n, rot = -Math.PI / 2) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, rr = i % 2 ? r : R; i ? c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); }
function heartPath(c, x, y, s) { // s = width
  const k = s / 2; c.beginPath(); c.moveTo(x, y + k * .95);
  c.bezierCurveTo(x - k * 1.35, y + k * .05, x - k * .95, y - k * 1.05, x, y - k * .38);
  c.bezierCurveTo(x + k * .95, y - k * 1.05, x + k * 1.35, y + k * .05, x, y + k * .95); c.closePath();
}
// small stamp shapes, drawn centered at 0,0 with size s (fill)
const STAMPS = {
  heart: (c, s) => { heartPath(c, 0, 0, s); c.fill(); },
  star: (c, s) => { starPath(c, 0, 0, s / 2, s / 4.6, 5); c.fill(); },
  dot: (c, s) => { c.beginPath(); c.arc(0, 0, s / 2.6, 0, 7); c.fill(); },
  flower: (c, s) => { const r = s / 5.2; for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; c.beginPath(); c.arc(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35, r, 0, 7); c.fill(); } c.save(); c.fillStyle = "#ffd23f"; c.beginPath(); c.arc(0, 0, r * .85, 0, 7); c.fill(); c.restore(); },
  paw: (c, s) => { const r = s / 9; c.beginPath(); c.ellipse(0, r * 1.3, r * 2.1, r * 1.7, 0, 0, 7); c.fill(); [[-2.3, -.8], [-.85, -2.3], [.85, -2.3], [2.3, -.8]].forEach(([a, b]) => { c.beginPath(); c.ellipse(a * r, b * r, r * .8, r * 1.05, 0, 0, 7); c.fill(); }); },
  snow: (c, s) => { c.save(); c.lineWidth = Math.max(2, s / 11); c.lineCap = "round"; c.strokeStyle = c.fillStyle; const r = s / 2.2; for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r); c.moveTo(0, -r * .55); c.lineTo(-r * .22, -r * .78); c.moveTo(0, -r * .55); c.lineTo(r * .22, -r * .78); c.stroke(); } c.restore(); },
  leaf: (c, s) => { const r = s / 2; c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * .9, 0, 0, r); c.quadraticCurveTo(-r * .9, 0, 0, -r); c.fill(); c.save(); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = Math.max(1.5, s / 22); c.beginPath(); c.moveTo(0, -r * .7); c.lineTo(0, r * .8); c.stroke(); c.restore(); },
  note: (c, s) => { const r = s / 2; c.beginPath(); c.ellipse(-r * .28, r * .5, r * .32, r * .24, -.4, 0, 7); c.fill(); c.fillRect(-r * .02, -r * .75, r * .14, r * 1.3); c.beginPath(); c.moveTo(r * .1, -r * .75); c.quadraticCurveTo(r * .65, -r * .5, r * .45, -r * .05); c.lineTo(r * .4, -r * .1); c.quadraticCurveTo(r * .45, -r * .4, r * .1, -r * .45); c.fill(); },
  sparkle: (c, s) => { const r = s / 2; c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(0, 0, r, 0); c.quadraticCurveTo(0, 0, 0, r); c.quadraticCurveTo(0, 0, -r, 0); c.quadraticCurveTo(0, 0, 0, -r); c.fill(); },
  moon: (c, s) => { const r = s / 2.3; c.beginPath(); c.arc(0, 0, r, Math.PI * .35, Math.PI * 1.65); c.arc(r * .45, -r * .1, r * .78, Math.PI * 1.5, Math.PI * .45, true); c.closePath(); c.fill(); },
  smile: (c, s) => { const r = s / 2.3; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.save(); c.fillStyle = "#1a1428"; c.strokeStyle = "#1a1428"; c.lineWidth = Math.max(1.5, r / 7); c.lineCap = "round"; c.beginPath(); c.arc(-r * .35, -r * .2, r * .12, 0, 7); c.arc(r * .35, -r * .2, r * .12, 0, 7); c.fill(); c.beginPath(); c.arc(0, r * .05, r * .5, .35, Math.PI - .35); c.stroke(); c.restore(); }
};

/* ------------------------------------------------------------- the tools */
// min/max = brush size range in page pixels; a = how see-through the stroke looks
const TOOLS = [
  { id: "pencil", name: "Pencil", min: 2, max: 26, def: .22, a: .92, op: true },
  { id: "crayon", name: "Crayon", min: 6, max: 70, def: .35, a: .95, op: true },
  { id: "marker", name: "Marker", min: 4, max: 90, def: .35, a: .86, op: true },
  { id: "paint", name: "Brush", min: 4, max: 120, def: .35, a: 1, op: true },
  { id: "fill", name: "Fill", op: true },
  { id: "eraser", name: "Eraser", min: 8, max: 180, def: .35 },
  { id: "sticker", name: "Stickers" },
  { id: "shapes", name: "Shapes", min: 2, max: 40, def: .25, op: true },
  { id: "glitter", name: "Glitter", min: 14, max: 120, def: .4, a: 1 },
  { id: "rainbow", name: "Rainbow", min: 4, max: 110, def: .4, a: 1, op: true, nocolor: true },
  { id: "spray", name: "Spray", min: 20, max: 220, def: .4, a: 1, op: true },
  { id: "water", name: "Water", min: 14, max: 160, def: .45, a: 1, op: true },
  { id: "neon", name: "Neon", min: 4, max: 60, def: .35, a: 1 },
  { id: "stamp", name: "Stamps", min: 16, max: 140, def: .4, a: 1, op: true },
  { id: "callig", name: "Fancy pen", min: 4, max: 70, def: .3, a: 1, op: true },
  { id: "text", name: "Words" },
  { id: "picker", name: "Picker" }
];
const TOOL = Object.fromEntries(TOOLS.map(t => [t.id, t]));
const ICON = {
  pencil: `<g transform="rotate(40 24 24)"><rect x="18" y="3" width="12" height="30" rx="2" fill="#ffd23f" stroke="#2a1650" stroke-width="2.5"/><path d="M18 9h12" stroke="#2a1650" stroke-width="2"/><rect x="18" y="3" width="12" height="6" rx="2" fill="#ff9cc9" stroke="#2a1650" stroke-width="2.5"/><path d="M18 33l6 12 6-12z" fill="#f6d2a6" stroke="#2a1650" stroke-width="2.5" stroke-linejoin="round"/><path d="M22 41l2 4 2-4z" fill="var(--tc)" stroke="#2a1650" stroke-width="1.5"/></g>`,
  crayon: `<g transform="rotate(40 24 24)"><path d="M17 14l7-11 7 11z" fill="var(--tc)" stroke="#2a1650" stroke-width="2.5" stroke-linejoin="round"/><rect x="17" y="14" width="14" height="30" rx="2" fill="var(--tc)" stroke="#2a1650" stroke-width="2.5"/><rect x="17" y="20" width="14" height="17" fill="#fff" fill-opacity=".85" stroke="#2a1650" stroke-width="2"/><path d="M20 26h8M20 31h8" stroke="#2a1650" stroke-width="1.6" opacity=".5"/></g>`,
  marker: `<g transform="rotate(40 24 24)"><path d="M19 10h10l-1-6h-8z" fill="var(--tc)" stroke="#2a1650" stroke-width="2.4" stroke-linejoin="round"/><rect x="16" y="10" width="16" height="33" rx="4" fill="#fff" stroke="#2a1650" stroke-width="2.5"/><rect x="16" y="16" width="16" height="9" fill="var(--tc)" stroke="#2a1650" stroke-width="2"/></g>`,
  paint: `<g transform="rotate(40 24 24)"><rect x="21" y="20" width="6" height="26" rx="3" fill="#c98a4b" stroke="#2a1650" stroke-width="2.3"/><rect x="19" y="14" width="10" height="9" rx="1" fill="#c3c9d4" stroke="#2a1650" stroke-width="2.3"/><path d="M19 14c-1-5 1-10 5-12 4 2 6 7 5 12z" fill="var(--tc)" stroke="#2a1650" stroke-width="2.3" stroke-linejoin="round"/></g>`,
  fill: `<path d="M9 22l14-14 14 14-12 12a3 3 0 01-4 0L9 26a3 3 0 010-4z" fill="#fff" stroke="#2a1650" stroke-width="2.6" stroke-linejoin="round"/><path d="M11 24h24l-10 10a3 3 0 01-4 0z" fill="var(--tc)"/><path d="M23 8l-6-5" stroke="#2a1650" stroke-width="2.6" stroke-linecap="round"/><path d="M38 26c3 5 5 8 5 11a5 5 0 01-10 0c0-3 2-6 5-11z" fill="var(--tc)" stroke="#2a1650" stroke-width="2.4" stroke-linejoin="round"/>`,
  eraser: `<g transform="rotate(-40 24 24)"><rect x="8" y="15" width="32" height="18" rx="4" fill="#ff9cc9" stroke="#2a1650" stroke-width="2.6"/><path d="M27 15v18" stroke="#2a1650" stroke-width="2.4"/><rect x="27" y="15" width="13" height="18" rx="3" fill="#7fd0ff" stroke="#2a1650" stroke-width="2.6"/></g><path d="M8 44h20" stroke="#2a1650" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="3 4"/>`,
  sticker: `<path d="M24 4l5.5 11.5 12.5 1.6-9.2 8.7 2.4 12.4L24 32.3 12.8 38.2l2.4-12.4L6 17.1l12.5-1.6z" fill="#ffd23f" stroke="#2a1650" stroke-width="2.6" stroke-linejoin="round"/><circle cx="20" cy="21" r="2" fill="#2a1650"/><circle cx="28" cy="21" r="2" fill="#2a1650"/><path d="M20 26q4 4 8 0" fill="none" stroke="#2a1650" stroke-width="2.2" stroke-linecap="round"/><circle cx="16" cy="25" r="2" fill="#ff9cc9"/><circle cx="32" cy="25" r="2" fill="#ff9cc9"/>`,
  shapes: `<rect x="5" y="22" width="18" height="18" rx="2" fill="#33c3ff" stroke="#2a1650" stroke-width="2.6"/><circle cx="33" cy="30" r="10" fill="#ff4f8b" stroke="#2a1650" stroke-width="2.6"/><path d="M24 4l10 15H14z" fill="#ffd23f" stroke="#2a1650" stroke-width="2.6" stroke-linejoin="round"/>`,
  glitter: `<path d="M18 6q2 11 13 13-11 2-13 13-2-11-13-13 11-2 13-13z" fill="#ffd23f" stroke="#2a1650" stroke-width="2.3" stroke-linejoin="round"/><path d="M36 24q1 7 8 8-7 1-8 8-1-7-8-8 7-1 8-8z" fill="var(--tc)" stroke="#2a1650" stroke-width="2.2" stroke-linejoin="round"/><circle cx="38" cy="10" r="3" fill="#b48cff" stroke="#2a1650" stroke-width="2"/><circle cx="12" cy="40" r="2.5" fill="#33c3ff" stroke="#2a1650" stroke-width="2"/>`,
  rainbow: `<path d="M4 38a20 20 0 0140 0" fill="none" stroke="#ff4f6b" stroke-width="5"/><path d="M9 38a15 15 0 0130 0" fill="none" stroke="#ffd23f" stroke-width="5"/><path d="M14 38a10 10 0 0120 0" fill="none" stroke="#49d17a" stroke-width="5"/><path d="M19 38a5 5 0 0110 0" fill="none" stroke="#33a3ff" stroke-width="5"/><path d="M2 38h44" stroke="#2a1650" stroke-width="2.4" stroke-linecap="round"/>`,
  spray: `<rect x="10" y="18" width="18" height="27" rx="4" fill="var(--tc)" stroke="#2a1650" stroke-width="2.6"/><rect x="13" y="10" width="12" height="8" rx="2" fill="#c3c9d4" stroke="#2a1650" stroke-width="2.4"/><rect x="16" y="5" width="6" height="5" fill="#2a1650"/><g fill="var(--tc)"><circle cx="32" cy="8" r="2"/><circle cx="38" cy="5" r="1.6"/><circle cx="37" cy="12" r="2.2"/><circle cx="43" cy="9" r="1.6"/><circle cx="42" cy="16" r="1.8"/><circle cx="33" cy="15" r="1.4"/></g><rect x="10" y="26" width="18" height="8" fill="#fff" opacity=".8"/>`,
  water: `<path d="M24 4C18 14 11 21 11 30a13 13 0 0026 0c0-9-7-16-13-26z" fill="var(--tc)" fill-opacity=".55" stroke="#2a1650" stroke-width="2.6"/><path d="M18 31a6 6 0 006 6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  neon: `<rect x="3" y="3" width="42" height="42" rx="11" fill="#2a1650"/><path d="M10 30c5-14 10-14 14-2s9 12 14-4" fill="none" stroke="var(--tc)" stroke-width="7" stroke-linecap="round" opacity=".45"/><path d="M10 30c5-14 10-14 14-2s9 12 14-4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`,
  stamp: `<path d="M13 30h22v6H13z" fill="#c98a4b" stroke="#2a1650" stroke-width="2.4"/><path d="M20 30V18h8v12" fill="#c98a4b" stroke="#2a1650" stroke-width="2.4"/><circle cx="24" cy="12" r="7" fill="#c98a4b" stroke="#2a1650" stroke-width="2.4"/><path d="M24 46l-5-4q-3-3 0-5 2-1 5 1 3-2 5-1 3 2 0 5z" fill="var(--tc)" stroke="#2a1650" stroke-width="1.6"/>`,
  callig: `<path d="M24 3l9 17-9 24-9-24z" fill="#2a1650"/><path d="M24 7l6 13-6 17-6-17z" fill="var(--tc)"/><circle cx="24" cy="21" r="2.5" fill="#fff"/><path d="M24 23v14" stroke="#fff" stroke-width="1.5"/>`,
  text: `<text x="24" y="35" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="30" fill="#2a1650">A<tspan fill="var(--tc)" font-size="24">a</tspan></text><path d="M6 41h36" stroke="#2a1650" stroke-width="2.4" stroke-linecap="round"/>`,
  picker: `<g transform="rotate(45 24 24)"><rect x="20" y="2" width="8" height="10" rx="3" fill="#2a1650"/><rect x="17" y="11" width="14" height="4" rx="2" fill="#2a1650"/><path d="M20 15h8v18l-4 10-4-10z" fill="#fff" stroke="#2a1650" stroke-width="2.4" stroke-linejoin="round"/><path d="M20 24h8v9l-4 10-4-10z" fill="var(--tc)"/></g>`
};
const PALETTE = ["#1a1428", "#6b6680", "#b9b5c6", "#ffffff",
  "#e8262b", "#ff6b6b", "#ff4f8b", "#ff9cc9", "#c2185b",
  "#ff7a1a", "#ffb35c", "#ffd400", "#fff07a",
  "#2fb84a", "#8be36b", "#0f7a5a", "#36d6c2",
  "#1f5fd6", "#33c3ff", "#a8e6ff", "#1b2a8a",
  "#7a4cff", "#b48cff", "#a12bc2", "#f0c6ff",
  "#7a4a26", "#b07a4a", "#ffe2c4", "#f2c09a", "#c98a5e"];
const FILLS = [
  { id: "solid", name: "Solid" }, { id: "fade", name: "Fade" }, { id: "glow", name: "Glow" }, { id: "rainbow", name: "Rainbow" },
  { id: "dots", name: "Dots" }, { id: "stripes", name: "Stripes" }, { id: "checks", name: "Checks" }, { id: "hearts", name: "Hearts" },
  { id: "stars", name: "Stars" }, { id: "zigzag", name: "Zigzag" }, { id: "sparkle", name: "Sparkle" }
];
const SHAPES = ["line", "rect", "circle", "triangle", "star", "heart", "diamond", "arrow"];
const SYMS = [
  { id: 0, name: "Off", tip: "Mirror magic is off" },
  { id: 2, name: "Mirror", tip: "Mirror: both sides match!" },
  { id: 4, name: "4 ways", tip: "4 corners match" },
  { id: 8, name: "Kaleido", tip: "Kaleidoscope: 8 copies" },
  { id: 12, name: "Snowflake", tip: "Snowflake: 12 copies" }
];
const PAPERS = [
  { id: "white", name: "White", color: "#ffffff" },
  { id: "cream", name: "Cream", color: "#fff6e3" },
  { id: "pink", name: "Pink", color: "#ffe3ef" },
  { id: "sky", name: "Sky", color: "#dff3ff" },
  { id: "mint", name: "Mint", color: "#e2f8e8" },
  { id: "lilac", name: "Lilac", color: "#efe6ff" },
  { id: "kraft", name: "Kraft", color: "#d9b88f" },
  { id: "night", name: "Night", color: "#15122b" },
  { id: "chalk", name: "Chalkboard", color: "#24433a" },
  { id: "grid", name: "Graph", color: "#ffffff", pattern: "grid", pc: "#bfe0ff" },
  { id: "dots", name: "Dot grid", color: "#ffffff", pattern: "dots", pc: "#c7bce0" },
  { id: "lines", name: "Notebook", color: "#fffdf6", pattern: "lines", pc: "#b9d9f5" },
  { id: "persp", name: "Perspective", color: "#ffffff", pattern: "persp", pc: "#d7cdf0" }
];

/* -------------------------------------------------------- preferences */
const P = Object.assign({ tool: "marker", color: "#ff4f8b", sizes: {}, opac: {}, fill: "solid", shape: "circle", shapeFill: false, stamp: "heart", stampRainbow: false, font: "bubbly", textStyle: "plain", recent: [], sticker: null }, (() => { try { return JSON.parse(localStorage.getItem("as-prefs")) || {}; } catch (e) { return {}; } })());
let prefsT = 0;
const savePrefs = () => { clearTimeout(prefsT); prefsT = setTimeout(() => { try { localStorage.setItem("as-prefs", JSON.stringify(P)); } catch (e) {} }, 400); };
const sizeOf = id => { const t = TOOL[id]; const v = P.sizes[id] ?? t.def ?? .4; return t.min + (t.max - t.min) * Math.pow(v, 1.6); };
const opOf = id => P.opac[id] ?? 1;

/* ------------------------------------------------------------ storage */
const DB = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res, rej) => {
      let r; try { r = indexedDB.open("art-studio", 1); } catch (e) { rej(e); return; }
      r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains("works")) d.createObjectStore("works", { keyPath: "id" }); };
      r.onsuccess = () => { this.db = r.result; res(this.db); };
      r.onerror = () => rej(r.error);
    });
  },
  async tx(mode, fn) { const d = await this.open(); return new Promise((res, rej) => { const t = d.transaction("works", mode); const s = t.objectStore("works"); const out = fn(s); t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); },
  put(rec) { return this.tx("readwrite", s => s.put(rec)); },
  get(id) { return this.tx("readonly", s => s.get(id)); },
  del(id) { return this.tx("readwrite", s => s.delete(id)); },
  all() { return this.tx("readonly", s => s.getAll()); }
};
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}

/* ======================================================================
   SCREENS
   ====================================================================== */
let cur = "home";
function show(id) {
  if (cur === "studio" && id !== "studio") leaveStudio();
  $$(".screen").forEach(s => s.classList.toggle("on", s.id === id));
  cur = id;
  if (id === "home") renderHome();
  if (id === "gallery") renderGallery();
  if (id === "lessons") renderLessons();
  if (id === "studio") requestAnimationFrame(() => { fit(); });
}
function go(id, state = {}) { history.pushState(Object.assign({ s: id, d: ((history.state && history.state.d) || 0) + 1 }, state), ""); show(id); }
function goHome() { const d = (history.state && history.state.d) || 0; if (d > 0) history.go(-d); else show("home"); }
function back() { if (history.state && history.state.s && history.state.s !== "home") history.back(); else show("home"); }
addEventListener("popstate", e => { closeSheet(true); show((e.state && e.state.s) || "home"); });
history.replaceState({ s: "home", d: 0 }, "");
$$("[data-back]").forEach(b => b.addEventListener("click", () => { snd("tap"); back(); }));

/* ---------------------------------------------------------------- home */
function renderHome() {
  const last = localStorage.getItem("as-last"), b = $("#contBtn");
  b.classList.add("hidden");
  if (last) DB.get(last).then(r => { if (r && r.thumb) { const img = b.querySelector("img"); if (img.dataset.u) URL.revokeObjectURL(img.dataset.u); img.dataset.u = img.src = URL.createObjectURL(r.thumb); b.classList.remove("hidden"); b.onclick = () => { snd("pick"); openWork(r); }; } }).catch(() => {});
  $("#muteBtn").innerHTML = muted ? "🔇 Sounds off" : "🔊 Sounds on";
}
(() => { // bouncy rainbow logo letters
  const h = $("#logoText"), cols = ["#ff4f8b", "#ff8a3d", "#e0a800", "#2fb84a", "#33a3ff", "#7a4cff", "#c13fd6"];
  h.innerHTML = [...h.textContent].map((ch, i) => ch === " " ? " " : `<span style="color:${cols[i % cols.length]};animation-delay:${i * .12}s">${ch}</span>`).join("");
})();
$("#muteBtn").addEventListener("click", () => { muted = !muted; localStorage.setItem("as-mute", muted ? "1" : "0"); renderHome(); snd("tap"); });
$$("[data-go]").forEach(b => b.addEventListener("click", () => {
  snd("pick"); buzz(8);
  const g = b.dataset.go;
  if (g === "blank") { pagesMode = "blank"; go("pages"); renderPages(); }
  else if (g === "pages") { pagesMode = "pages"; go("pages"); renderPages(); }
  else go(g);
}));

/* ------------------------------------------------- page picker screen */
let pagesMode = "pages", pageCat = "all";
const tplSvg = (inner, sw = 5) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600"><g fill="#fff" stroke="#111" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;
const svgUri = s => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
function paperCss(p, el) {
  el.style.backgroundColor = p.color;
  el.style.backgroundImage = p.pattern ? `url(${paperTile(p).toDataURL()})` : "none";
  el.style.backgroundSize = p.pattern === "persp" ? "100% 100%" : (p.pattern ? "40px 40px" : "");
  el.style.backgroundRepeat = p.pattern === "persp" ? "no-repeat" : "repeat";
}
const paperTiles = {};
function paperTile(p) {
  if (paperTiles[p.id]) return paperTiles[p.id];
  const c = document.createElement("canvas"), x = c.getContext("2d");
  if (p.pattern === "persp") { c.width = W; c.height = H; drawPersp(x, p.pc); }
  else {
    c.width = c.height = 40; x.strokeStyle = x.fillStyle = p.pc; x.lineWidth = 1.5;
    if (p.pattern === "grid") { x.beginPath(); x.moveTo(0, .75); x.lineTo(40, .75); x.moveTo(.75, 0); x.lineTo(.75, 40); x.stroke(); }
    if (p.pattern === "dots") { x.beginPath(); x.arc(20, 20, 2.4, 0, 7); x.fill(); }
    if (p.pattern === "lines") { x.lineWidth = 2; x.beginPath(); x.moveTo(0, 39); x.lineTo(40, 39); x.stroke(); }
  }
  return paperTiles[p.id] = c;
}
function drawPersp(x, col) { // one-point perspective guide paper
  x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); x.moveTo(0, H * .45); x.lineTo(W, H * .45); x.stroke();
  x.lineWidth = 1.4; for (let i = 0; i <= 24; i++) { const a = Math.PI * (i / 24); const ex = CX + Math.cos(a) * 2000, ey = H * .45 + Math.sin(a) * 2000; x.beginPath(); x.moveTo(CX, H * .45); x.lineTo(ex, ey); x.stroke(); x.beginPath(); x.moveTo(CX, H * .45); x.lineTo(ex, H * .45 - Math.sin(a) * 2000); x.stroke(); }
  x.fillStyle = "#b48cff"; x.beginPath(); x.arc(CX, H * .45, 7, 0, 7); x.fill();
}
function drawPaper(x, p) {
  x.fillStyle = p.color; x.fillRect(0, 0, W, H);
  if (p.pattern === "persp") x.drawImage(paperTile(p), 0, 0);
  else if (p.pattern) { x.fillStyle = x.createPattern(paperTile(p), "repeat"); x.fillRect(0, 0, W, H); }
}
function renderPages() {
  const blank = pagesMode === "blank";
  $("#pagesTitle").textContent = blank ? "Pick your paper" : "Pick a coloring page";
  const cats = $("#cats"), grid = $("#pageGrid");
  if (blank) {
    cats.innerHTML = "";
    grid.innerHTML = PAPERS.map(p => `<button class="tile" data-paper="${p.id}"><div class="th paper" data-pp="${p.id}"></div><div class="nm">${esc(p.name)}</div></button>`).join("");
    $$("[data-pp]", grid).forEach(d => paperCss(PAPERS.find(p => p.id === d.dataset.pp), d));
    $$("[data-paper]", grid).forEach(b => b.onclick = () => { snd("pick"); openNew({ kind: "blank", paper: b.dataset.paper }); });
    return;
  }
  const counts = {}; TEMPLATES.forEach(t => counts[t.cat] = (counts[t.cat] || 0) + 1);
  cats.innerHTML = `<button class="chip ${pageCat === "all" ? "on" : ""}" data-c="all">All ${TEMPLATES.length}</button>` + TCATS.filter(c => counts[c.id]).map(c => `<button class="chip ${pageCat === c.id ? "on" : ""}" data-c="${c.id}">${c.emoji || ""} ${esc(c.name)}</button>`).join("");
  $$(".chip", cats).forEach(b => b.onclick = () => { snd("tap"); pageCat = b.dataset.c; renderPages(); $("#pages .scroll").scrollTop = 0; });
  const list = TEMPLATES.filter(t => pageCat === "all" || t.cat === pageCat);
  grid.innerHTML = list.map(t => `<button class="tile" data-t="${t.id}"><img class="th" loading="lazy" alt="" src="${svgUri(tplSvg(t.svg, 6))}"><div class="nm">${esc(t.name)}</div></button>`).join("");
  $$("[data-t]", grid).forEach(b => b.onclick = () => { snd("pick"); buzz(8); openNew({ kind: "page", ref: b.dataset.t }); });
}

/* ------------------------------------------------------------ gallery */
let galUrls = [];
async function renderGallery() {
  const grid = $("#galGrid");
  galUrls.forEach(u => URL.revokeObjectURL(u)); galUrls = [];
  let recs = [];
  try { recs = await DB.all(); } catch (e) { grid.innerHTML = `<div class="empty">Hmm, this browser won't let me save pictures here.<br>Use Save → Download to keep them.</div>`; return; }
  recs.sort((a, b) => b.updated - a.updated);
  if (!recs.length) { grid.style.display = "block"; grid.innerHTML = `<div class="empty">No pictures yet!<br>Everything you make is saved here by itself. 🎨</div>`; return; }
  grid.style.display = "";
  grid.innerHTML = recs.map(r => { const u = r.thumb ? URL.createObjectURL(r.thumb) : ""; galUrls.push(u); return `<div class="tile gtile" data-id="${r.id}"><img class="th" alt="" src="${u}" data-open><div class="nm" data-open>${esc(r.title || "My art")}</div><div class="tools">
    <button data-dl aria-label="Download"><svg viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M4 20h16" fill="none" stroke="#2a1650" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <button data-dup aria-label="Copy"><svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2" fill="none" stroke="#2a1650" stroke-width="2.4"/><path d="M16 5H6a2 2 0 00-2 2v9" fill="none" stroke="#2a1650" stroke-width="2.4" stroke-linecap="round"/></svg></button>
    <button data-del aria-label="Delete"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13" fill="none" stroke="#e8262b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div></div>`; }).join("");
  $$(".gtile", grid).forEach(t => {
    const r = recs.find(x => x.id === t.dataset.id);
    $$("[data-open]", t).forEach(e => e.onclick = () => { snd("pick"); openWork(r); });
    t.querySelector("[data-dl]").onclick = async () => { snd("tap"); busy(1); try { const c = await recordComposite(r); await download(c, r.title); } catch (e) { toast("Oops, couldn't download that one"); } busy(0); };
    t.querySelector("[data-dup]").onclick = async () => { snd("pop"); const n = Object.assign({}, r, { id: newId(), created: Date.now(), updated: Date.now(), title: (r.title || "My art") + " copy" }); await DB.put(n); renderGallery(); toast("Made a copy!"); };
    t.querySelector("[data-del]").onclick = () => confirmBox("Throw this picture away?", "It will be gone for good.", "Delete", async () => { await DB.del(r.id); if (localStorage.getItem("as-last") === r.id) localStorage.removeItem("as-last"); snd("trash"); renderGallery(); });
  });
}
async function blobImg(b) { if (!b) return null; const u = URL.createObjectURL(b); try { const i = new Image(); i.src = u; await i.decode(); return i; } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); } }
async function recordComposite(r) {
  const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  drawPaper(x, PAPERS.find(p => p.id === r.paper) || PAPERS[0]);
  for (const k of ["paint", "line", "decor"]) { const i = await blobImg(r[k]); if (i) x.drawImage(i, 0, 0, W, H); }
  return c;
}
function download(canvas, title) {
  return new Promise(res => canvas.toBlob(b => {
    const a = document.createElement("a"), u = URL.createObjectURL(b);
    a.href = u; a.download = (String(title || "my-art").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") || "my-art") + "-" + new Date().toISOString().slice(0, 10) + ".png";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
    toast("Saved to Downloads! 📥"); res();
  }, "image/png"));
}

/* ------------------------------------------------------------ lessons */
const lessonDone = () => { try { return JSON.parse(localStorage.getItem("as-lessons")) || {}; } catch (e) { return {}; } };
function renderLessons() {
  const done = lessonDone();
  $("#lessonGrid").innerHTML = LESSONS.map((l, i) => `<button class="lesson" data-l="${l.id}"><span class="ic" style="background:${l.color}">${l.icon || ""}</span><span><span class="num">LESSON ${i + 1}</span><b>${esc(l.title)}</b><small>${esc(l.blurb)}</small><span class="stars">${done[l.id] ? "★ Done!" : "☆ " + l.steps.length + " steps"}</span></span></button>`).join("");
  $$("[data-l]").forEach(b => b.onclick = () => { snd("pick"); buzz(8); openNew({ kind: "lesson", ref: b.dataset.l }); });
}

/* ------------------------------------------------------- sheets/modals */
const veil = $("#veil"), sheet = $("#sheet");
let sheetClose = null;
function openSheet(html, { center = false, onClose = null } = {}) {
  sheet.innerHTML = html; veil.classList.toggle("center", center); veil.classList.add("on"); sheetClose = onClose;
  $$("[data-x]", sheet).forEach(b => b.onclick = () => { snd("tap"); closeSheet(); });
}
function closeSheet(silent) { if (!veil.classList.contains("on")) return; veil.classList.remove("on"); sheet.innerHTML = ""; const f = sheetClose; sheetClose = null; if (f && !silent) f(); }
veil.addEventListener("pointerdown", e => { if (e.target === veil) closeSheet(); });
const XBTN = `<button class="x" data-x aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="#2a1650" stroke-width="3" stroke-linecap="round"/></svg></button>`;
function confirmBox(title, sub, yes, fn) {
  openSheet(`<div class="sh"><b>${esc(title)}</b></div><div class="sb"><p style="font-weight:700;font-size:17px">${esc(sub)}</p></div><div class="sf"><button class="btn" data-x>Keep it</button><button class="btn pri" id="cYes">${esc(yes)}</button></div>`, { center: true });
  $("#cYes").onclick = () => { closeSheet(true); fn(); };
}

/* ======================================================================
   STUDIO
   ====================================================================== */
const view = $("#view"), stage = $("#stage");
stage.style.width = W + "px"; stage.style.height = H + "px";
const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; stage.appendChild(c); return c; };
const paintC = mk(), strokeC = mk(), lineC = mk(), decorC = mk(), overC = mk();
const paintX = paintC.getContext("2d"), strokeX = strokeC.getContext("2d"), lineX = lineC.getContext("2d"), decorX = decorC.getContext("2d"), overX = overC.getContext("2d");
let lineA = null;          // Uint8Array of line-art alpha (fill walls), null = no line art
let work = null;           // the picture being worked on
let paper = PAPERS[0];
let guideImg = null;       // lesson guide drawing (overlay only)
let saveT = 0, changed = false;

/* ---------------------------------------------------------- view/zoom */
const V = { s: 1, x: 0, y: 0 }; let fitS = 1, zoomed = false;
function fit() {
  const r = view.getBoundingClientRect(); if (!r.width) return;
  const pad = r.width < 600 ? 8 : 16;
  // keep the page clear of the lesson card: beside it when wide, below it when narrow
  let ox = 0, oy = 0;
  if (lessonCard && !lessonCard.classList.contains("mini")) { const c = lessonCard.getBoundingClientRect(); if (r.width - c.width > r.height * 1.05) ox = c.width + 10; else oy = c.height + 10; }
  else if (lessonCard) { oy = 54; }
  const s = Math.min((r.width - ox - pad * 2) / W, (r.height - oy - pad * 2) / H);
  V.s = fitS = s; V.x = ox + (r.width - ox - W * s) / 2; V.y = oy + (r.height - oy - H * s) / 2; zoomed = false; applyV();
}
function applyV() {
  stage.style.transform = `translate(${V.x}px,${V.y}px) scale(${V.s})`;
  $("#fitBtn").classList.toggle("hidden", !zoomed);
  if (float) layoutFloat();
  updateSizePrev();
}
function clampV() {
  const r = view.getBoundingClientRect(), m = 80;
  V.x = clamp(V.x, Math.min(m, r.width - W * V.s - m) - (W * V.s < r.width ? 0 : 0), Math.max(r.width - m, (r.width - W * V.s) / 2));
  V.x = clamp(V.x, -W * V.s + m, r.width - m); V.y = clamp(V.y, -H * V.s + m, r.height - m);
}
new ResizeObserver(() => { if (cur === "studio" && !zoomed) fit(); else if (cur === "studio") applyV(); }).observe(view);
$("#fitBtn").onclick = () => { snd("tap"); fit(); };
const toDoc = (cx, cy) => { const r = view.getBoundingClientRect(); return { x: (cx - r.left - V.x) / V.s, y: (cy - r.top - V.y) / V.s }; };
view.addEventListener("wheel", e => {
  e.preventDefault(); const r = view.getBoundingClientRect(); const px = e.clientX - r.left, py = e.clientY - r.top;
  const ns = clamp(V.s * Math.exp(-e.deltaY * .0015), fitS * .7, fitS * 8);
  V.x = px - (px - V.x) * ns / V.s; V.y = py - (py - V.y) * ns / V.s; V.s = ns; zoomed = Math.abs(ns - fitS) > fitS * .03; applyV();
}, { passive: false });

/* ----------------------------------------------------------- symmetry */
let sym = 0;
function symMats() {
  if (!sym) return [[1, 0, 0, 1]];
  if (sym === 2) return [[1, 0, 0, 1], [-1, 0, 0, 1]];
  if (sym === 4) return [[1, 0, 0, 1], [-1, 0, 0, 1], [1, 0, 0, -1], [-1, 0, 0, -1]];
  const n = sym / 2, out = [];
  for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n, c = Math.cos(a), s = Math.sin(a); out.push([c, -s, s, c]); out.push([-c, -s, -s, c]); }
  return out;
}
const tf = (m, p) => ({ x: CX + m[0] * (p.x - CX) + m[1] * (p.y - CY), y: CY + m[2] * (p.x - CX) + m[3] * (p.y - CY), t: p.t });
function symIcon() {
  const ic = {
    0: `<path d="M12 3v18" stroke="currentColor" stroke-width="2" stroke-dasharray="2 3" stroke-linecap="round"/><path d="M9 8c-4 0-5 8 0 8z" fill="currentColor"/><path d="M15 8c4 0 5 8 0 8z" fill="none" stroke="currentColor" stroke-width="2"/>`,
    2: `<path d="M12 3v18" stroke="currentColor" stroke-width="2" stroke-dasharray="2 3" stroke-linecap="round"/><path d="M9 8c-4 0-5 8 0 8zM15 8c4 0 5 8 0 8z" fill="currentColor"/>`,
    4: `<path d="M12 2v20M2 12h20" stroke="currentColor" stroke-width="1.8" stroke-dasharray="2 3"/><circle cx="7" cy="7" r="3" fill="currentColor"/><circle cx="17" cy="7" r="3" fill="currentColor"/><circle cx="7" cy="17" r="3" fill="currentColor"/><circle cx="17" cy="17" r="3" fill="currentColor"/>`,
    8: `<g fill="currentColor">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<ellipse cx="12" cy="5.5" rx="2" ry="3.6" transform="rotate(${a} 12 12)"/>`).join("")}</g>`,
    12: `<g stroke="currentColor" stroke-width="2" stroke-linecap="round">${[0, 60, 120].map(a => `<path d="M12 2v20M12 5l-2.5-2.5M12 5l2.5-2.5M12 19l-2.5 2.5M12 19l2.5 2.5" transform="rotate(${a} 12 12)"/>`).join("")}</g>`
  };
  $("#symIcon").innerHTML = ic[sym]; $("#symBtn").classList.toggle("on", !!sym);
}
function setSym(v, quiet) { sym = v; symIcon(); drawOverlay(); if (!quiet) toast(SYMS.find(s => s.id === v).tip); }
$("#symBtn").onclick = () => {
  snd("tap");
  openSheet(`<div class="sh"><b>Mirror magic</b>${XBTN}</div><div class="sb"><p style="font-weight:700;margin-bottom:12px">Draw on one side and the magic copies it! Great for butterflies, faces, snowflakes and mandalas.</p><div class="sgrid" style="grid-template-columns:repeat(auto-fill,minmax(110px,1fr))">${SYMS.map(s => `<button data-s="${s.id}" style="aspect-ratio:auto;padding:12px 6px;${s.id === sym ? "border-color:#7a4cff;background:#efe6ff" : ""}"><svg viewBox="0 0 24 24" width="44" height="44" style="color:#2a1650">${(() => { const o = sym; sym = s.id; symIcon(); const h = $("#symIcon").innerHTML; sym = o; symIcon(); return h; })()}</svg><b style="font-size:15px;margin-top:6px">${s.name}</b></button>`).join("")}</div></div>`);
  $$("[data-s]", sheet).forEach(b => b.onclick = () => { closeSheet(true); snd("pick"); setSym(+b.dataset.s); });
};

/* ------------------------------------------------------------ overlay */
let preview = null; // function(ctx) drawing a shape preview
function drawOverlay() {
  overX.clearRect(0, 0, W, H);
  if (guideImg) overX.drawImage(guideImg, 0, 0, W, H);
  if (sym) {
    overX.save(); overX.strokeStyle = "rgba(122,76,255,.55)"; overX.lineWidth = 3; overX.setLineDash([12, 12]);
    const lines = sym === 2 ? [Math.PI / 2] : sym === 4 ? [0, Math.PI / 2] : Array.from({ length: sym / 2 }, (_, i) => i * Math.PI * 2 / sym * 1 + Math.PI / 2);
    for (const a of lines) { overX.beginPath(); overX.moveTo(CX - Math.cos(a) * 1600, CY - Math.sin(a) * 1600); overX.lineTo(CX + Math.cos(a) * 1600, CY + Math.sin(a) * 1600); overX.stroke(); }
    overX.setLineDash([]); overX.fillStyle = "rgba(122,76,255,.8)"; overX.beginPath(); overX.arc(CX, CY, 7, 0, 7); overX.fill(); overX.restore();
  }
  if (preview) preview(overX);
}

/* ------------------------------------------------------------ history */
let undoS = [], redoS = [], histBytes = 0;
const HIST_MAX = LITE ? 36e6 : 90e6;
function snap(ctx, x, y, w, h) { return { ctx, x, y, d: ctx.getImageData(x, y, w, h) }; }
function pushHist(parts) {
  undoS.push(parts); histBytes += parts.reduce((s, p) => s + p.d.data.length, 0);
  redoS.forEach(e => histBytes -= e.reduce((s, p) => s + p.d.data.length, 0)); redoS = [];
  while ((histBytes > HIST_MAX || undoS.length > 60) && undoS.length > 1) { const e = undoS.shift(); histBytes -= e.reduce((s, p) => s + p.d.data.length, 0); }
  histUI(); touched();
}
function swapHist(from, to) {
  const e = from.pop(); if (!e) return false;
  const back = e.map(p => { const now = p.ctx.getImageData(p.x, p.y, p.d.width, p.d.height); p.ctx.putImageData(p.d, p.x, p.y); return { ctx: p.ctx, x: p.x, y: p.y, d: now }; });
  to.push(back); histUI(); touched(); return true;
}
function undo() { commitFloat(); if (swapHist(undoS, redoS)) { snd("undo"); buzz(6); } }
function redo() { commitFloat(); if (swapHist(redoS, undoS)) { snd("tap"); buzz(6); } }
function histUI() { $("#undoBtn").disabled = !undoS.length; $("#redoBtn").disabled = !redoS.length; }
$("#undoBtn").onclick = undo; $("#redoBtn").onclick = redo;
addEventListener("keydown", e => {
  if (cur !== "studio" || veil.classList.contains("on")) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
  else if (e.key === "Escape" && float) commitFloat();
});
function bbClip(b) { const x0 = clamp(Math.floor(b[0]), 0, W), y0 = clamp(Math.floor(b[1]), 0, H), x1 = clamp(Math.ceil(b[2]), 0, W), y1 = clamp(Math.ceil(b[3]), 0, H); return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : null; }

/* ------------------------------------------------------------- brushes */
// textures for pencil and crayon: color with little holes, used as a pattern
function grain(color, holes, size, seed) {
  const c = document.createElement("canvas"); c.width = c.height = size; const x = c.getContext("2d");
  x.fillStyle = color; x.fillRect(0, 0, size, size);
  x.globalCompositeOperation = "destination-out";
  let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < size * size * holes; i++) { x.globalAlpha = .25 + rnd() * .75; const w = 1 + rnd() * (holes > .2 ? 2.4 : 1.4); x.fillRect(rnd() * size, rnd() * size, w, w * (.6 + rnd())); }
  return c;
}
const dabCache = {};
function waterDab(color, size) {
  const k = color + size | 0; if (dabCache[k]) return dabCache[k];
  const r = Math.ceil(size / 2), c = document.createElement("canvas"); c.width = c.height = r * 2; const x = c.getContext("2d");
  const [R, G, B] = hexToRgb(color);
  const g = x.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, `rgba(${R},${G},${B},.5)`); g.addColorStop(.7, `rgba(${R},${G},${B},.32)`); g.addColorStop(.92, `rgba(${R},${G},${B},.5)`); g.addColorStop(1, `rgba(${R},${G},${B},0)`);
  x.fillStyle = g; x.beginPath(); x.arc(r, r, r, 0, 7); x.fill();
  const keys = Object.keys(dabCache); if (keys.length > 40) delete dabCache[keys[0]];
  return dabCache[k] = c;
}
// walk along a quadratic curve a->(c)->b, calling fn every `sp` pixels (carry kept in cs)
function walk(a, c, b, sp, cs, fn) {
  const len = Math.hypot(c.x - a.x, c.y - a.y) + Math.hypot(b.x - c.x, b.y - c.y);
  const n = Math.max(1, Math.ceil(len / 1.5));
  let px = a.x, py = a.y;
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t;
    const x = u * u * a.x + 2 * u * t * c.x + t * t * b.x, y = u * u * a.y + 2 * u * t * c.y + t * t * b.y;
    const d = Math.hypot(x - px, y - py); cs.carry += d;
    while (cs.carry >= sp) { cs.carry -= sp; const k = d ? 1 - cs.carry / d : 1; fn(px + (x - px) * clamp(k, 0, 1), py + (y - py) * clamp(k, 0, 1), Math.atan2(y - py, x - px)); }
    px = x; py = y;
  }
}
const rnd = (a, b) => a + Math.random() * (b - a);
function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }

const BR = {
  path(ctx, a, c, b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(c.x, c.y, b.x, b.y); ctx.stroke(); },
  pencil: { setup(st) { const x = strokeX; x.strokeStyle = x.createPattern(grain(st.color, .14, 64, 7), "repeat"); x.lineWidth = st.size; x.lineCap = x.lineJoin = "round"; }, seg(st, a, c, b) { BR.path(strokeX, a, c, b); }, dot(st, p) { strokeX.fillStyle = strokeX.strokeStyle; strokeX.beginPath(); strokeX.arc(p.x, p.y, st.size / 2, 0, 7); strokeX.fill(); } },
  crayon: {
    setup(st) { const x = strokeX; x.strokeStyle = x.createPattern(grain(st.color, .32, 96, 3), "repeat"); x.lineWidth = st.size; x.lineCap = x.lineJoin = "round"; },
    seg(st, a, c, b) { BR.path(strokeX, a, c, b); strokeX.save(); strokeX.lineWidth = st.size * .55; strokeX.globalAlpha = .5; BR.path(strokeX, { x: a.x + st.size * .12, y: a.y - st.size * .1 }, { x: c.x + st.size * .12, y: c.y - st.size * .1 }, { x: b.x + st.size * .12, y: b.y - st.size * .1 }); strokeX.restore(); },
    dot(st, p) { strokeX.fillStyle = strokeX.strokeStyle; strokeX.beginPath(); strokeX.arc(p.x, p.y, st.size / 2, 0, 7); strokeX.fill(); }
  },
  marker: { setup(st) { const x = strokeX; x.strokeStyle = x.fillStyle = st.color; x.lineWidth = st.size; x.lineCap = x.lineJoin = "round"; }, seg(st, a, c, b) { BR.path(strokeX, a, c, b); }, dot(st, p) { strokeX.beginPath(); strokeX.arc(p.x, p.y, st.size / 2, 0, 7); strokeX.fill(); } },
  paint: { // springy brush: thinner when fast, tapers in
    setup(st) { strokeX.fillStyle = st.color; st.copies.forEach(cs => cs.w = st.size * .3); },
    seg(st, a, c, b, cs) {
      const target = st.size * clamp(1.15 - st.speed * .22, .45, 1.1);
      strokeX.beginPath();
      walk(a, c, b, Math.max(.8, cs.w * .14), cs, (x, y) => { cs.w += (target - cs.w) * .08; const r = cs.w / 2; strokeX.moveTo(x + r, y); strokeX.arc(x, y, r, 0, 6.2832); });
      strokeX.fill();
    },
    dot(st, p) { strokeX.beginPath(); strokeX.arc(p.x, p.y, st.size * .25, 0, 7); strokeX.fill(); }
  },
  water: {
    setup(st) { st.dab = waterDab(st.color, st.size); },
    seg(st, a, c, b, cs) { const d = st.dab; strokeX.globalAlpha = .16; walk(a, c, b, Math.max(2, st.size * .14), cs, (x, y) => { const s = d.width * rnd(.9, 1.08); strokeX.drawImage(d, x - s / 2 + gauss() * 2, y - s / 2 + gauss() * 2, s, s); }); strokeX.globalAlpha = 1; },
    dot(st, p) { const d = st.dab; strokeX.globalAlpha = .3; strokeX.drawImage(d, p.x - d.width / 2, p.y - d.width / 2); strokeX.globalAlpha = 1; }
  },
  spray: {
    setup(st) { strokeX.fillStyle = st.color; },
    puff(st, p, n) { const r = st.size / 2; for (let i = 0; i < n; i++) { const a = Math.random() * 6.2832, d = r * Math.sqrt(Math.random()) * (Math.random() < .7 ? .75 : 1); const s = Math.random() < .2 ? 2.4 : 1.6; strokeX.fillRect(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, s, s); } },
    seg(st, a, c, b, cs) { walk(a, c, b, Math.max(3, st.size * .12), cs, (x, y) => BR.spray.puff(st, { x, y }, Math.ceil(st.size * .22))); },
    dot(st, p) { BR.spray.puff(st, p, Math.ceil(st.size * .5)); }
  },
  glitter: {
    setup(st) { const c = st.color; st.cols = [c, tint(c, .45), tint(c, .75), "#ffffff", shade(c, .2), "#ffe27a"]; },
    sparkle(x, y, s, col) { strokeX.fillStyle = col; strokeX.beginPath(); strokeX.moveTo(x, y - s); strokeX.quadraticCurveTo(x, y, x + s, y); strokeX.quadraticCurveTo(x, y, x, y + s); strokeX.quadraticCurveTo(x, y, x - s, y); strokeX.quadraticCurveTo(x, y, x, y - s); strokeX.fill(); },
    seg(st, a, c, b, cs) {
      walk(a, c, b, Math.max(3, st.size * .2), cs, (x, y) => {
        for (let i = 0; i < 3; i++) {
          const ox = gauss() * st.size * .45, oy = gauss() * st.size * .45, col = st.cols[(Math.random() * st.cols.length) | 0];
          if (Math.random() < .3) BR.glitter.sparkle(x + ox, y + oy, st.size * rnd(.1, .26), col);
          else { strokeX.fillStyle = col; strokeX.beginPath(); strokeX.arc(x + ox, y + oy, st.size * rnd(.025, .07), 0, 6.3); strokeX.fill(); }
        }
      });
    },
    dot(st, p) { BR.glitter.sparkle(p.x, p.y, st.size * .3, st.cols[0]); }
  },
  rainbow: {
    setup(st) { strokeX.lineWidth = st.size; strokeX.lineCap = strokeX.lineJoin = "round"; },
    seg(st, a, c, b, cs) { const h = (st.hue0 + st.dist * .45) % 360; strokeX.strokeStyle = `hsl(${h},95%,58%)`; BR.path(strokeX, a, c, b); },
    dot(st, p) { strokeX.fillStyle = `hsl(${st.hue0},95%,58%)`; strokeX.beginPath(); strokeX.arc(p.x, p.y, st.size / 2, 0, 7); strokeX.fill(); }
  },
  neon: {
    setup(st) { strokeX.lineCap = strokeX.lineJoin = "round"; st.glow = st.color; st.core = tint(st.color, .7); },
    seg(st, a, c, b) {
      strokeX.globalAlpha = .13; strokeX.strokeStyle = st.glow; strokeX.lineWidth = st.size * 2.6; BR.path(strokeX, a, c, b);
      strokeX.globalAlpha = .3; strokeX.lineWidth = st.size * 1.5; BR.path(strokeX, a, c, b);
      strokeX.globalAlpha = 1; strokeX.lineWidth = st.size * .75; BR.path(strokeX, a, c, b);
      strokeX.strokeStyle = st.core; strokeX.lineWidth = st.size * .32; BR.path(strokeX, a, c, b);
    },
    dot(st, p) { BR.neon.seg(st, p, p, { x: p.x + .1, y: p.y }); }
  },
  stamp: {
    setup(st) { st.fn = STAMPS[P.stamp] || STAMPS.heart; st.n = 0; },
    one(st, x, y) {
      const s = st.size * rnd(.8, 1.1); strokeX.save(); strokeX.translate(x, y); strokeX.rotate(rnd(-.35, .35));
      strokeX.fillStyle = P.stampRainbow ? `hsl(${(st.hue0 + st.n * 37) % 360},90%,58%)` : st.color; st.fn(strokeX, s); strokeX.restore(); st.n++;
    },
    seg(st, a, c, b, cs) { walk(a, c, b, st.size * 1.15, cs, (x, y) => BR.stamp.one(st, x, y)); },
    dot(st, p) { BR.stamp.one(st, p.x, p.y); }
  },
  callig: { // a flat nib held at 45 degrees
    setup(st) { strokeX.fillStyle = st.color; st.nx = Math.cos(-Math.PI / 4) * st.size / 2; st.ny = Math.sin(-Math.PI / 4) * st.size / 2; },
    seg(st, a, c, b, cs) {
      const nx = st.nx, ny = st.ny; let px = null, py;
      strokeX.beginPath();
      walk(a, c, b, 1.2, cs, (x, y) => { if (px !== null) { strokeX.moveTo(px + nx, py + ny); strokeX.lineTo(x + nx, y + ny); strokeX.lineTo(x - nx, y - ny); strokeX.lineTo(px - nx, py - ny); strokeX.closePath(); } px = x; py = y; });
      if (cs.lx != null && px != null) { const x = a.x, y = a.y; strokeX.moveTo(cs.lx + nx, cs.ly + ny); strokeX.lineTo(x + nx, y + ny); strokeX.lineTo(x - nx, y - ny); strokeX.lineTo(cs.lx - nx, cs.ly - ny); strokeX.closePath(); }
      strokeX.fill(); if (px != null) { cs.lx = px; cs.ly = py; }
    },
    dot(st, p) { strokeX.save(); strokeX.lineWidth = 3; strokeX.strokeStyle = st.color; strokeX.lineCap = "round"; strokeX.beginPath(); strokeX.moveTo(p.x + st.nx, p.y + st.ny); strokeX.lineTo(p.x - st.nx, p.y - st.ny); strokeX.stroke(); strokeX.restore(); }
  },
  eraser: {
    setup(st) { for (const x of [paintX, decorX]) { x.save(); x.globalCompositeOperation = "destination-out"; x.lineWidth = st.size; x.lineCap = x.lineJoin = "round"; x.strokeStyle = x.fillStyle = "#000"; } },
    seg(st, a, c, b) { BR.path(paintX, a, c, b); BR.path(decorX, a, c, b); },
    dot(st, p) { for (const x of [paintX, decorX]) { x.beginPath(); x.arc(p.x, p.y, st.size / 2, 0, 7); x.fill(); } },
    done() { paintX.restore(); decorX.restore(); }
  }
};

/* --------------------------------------------------------- stroke flow */
let st = null; // the stroke in progress
const backupC = document.createElement("canvas"); backupC.width = W; backupC.height = H; const backupX = backupC.getContext("2d");
const backup2C = document.createElement("canvas"); backup2C.width = W; backup2C.height = H; const backup2X = backup2C.getContext("2d");
function grow(bb, p, r) { if (p.x - r < bb[0]) bb[0] = p.x - r; if (p.y - r < bb[1]) bb[1] = p.y - r; if (p.x + r > bb[2]) bb[2] = p.x + r; if (p.y + r > bb[3]) bb[3] = p.y + r; }
function beginStroke(p) {
  const tool = P.tool, t = TOOL[tool], br = BR[tool];
  const size = sizeOf(tool);
  st = { tool, br, size, color: P.color, mats: symMats(), bb: [1e9, 1e9, -1e9, -1e9], dist: 0, hue0: (Date.now() / 20) % 360, speed: 0, last: p, m0: p, p0: p, n: 0, t0: p.t };
  st.copies = st.mats.map(() => ({ carry: 0 }));
  st.reach = tool === "neon" ? size * 1.4 : tool === "glitter" ? size * 1.3 : tool === "crayon" ? size * .7 : size * .6 + 2;
  if (tool === "eraser") { backupX.clearRect(0, 0, W, H); backupX.drawImage(paintC, 0, 0); backup2X.clearRect(0, 0, W, H); backup2X.drawImage(decorC, 0, 0); }
  else { strokeX.clearRect(0, 0, W, H); strokeC.style.opacity = (t.a || 1) * opOf(tool); }
  br.setup(st);
  st.mats.forEach(m => { const q = tf(m, p); grow(st.bb, q, st.reach); br.dot(st, q); });
  if (tool === "spray") { st.raf = requestAnimationFrame(sprayLoop); st.held = p; }
}
function sprayLoop() { if (!st || st.tool !== "spray") return; st.mats.forEach(m => { const q = tf(m, st.held); BR.spray.puff(st, q, Math.ceil(st.size * .08)); grow(st.bb, q, st.reach); }); st.raf = requestAnimationFrame(sprayLoop); }
function moveStroke(p) {
  if (!st) return;
  const d = Math.hypot(p.x - st.last.x, p.y - st.last.y);
  if (d < Math.max(1.2, st.size * .04)) return;
  const dt = Math.max(1, p.t - st.last.t); st.speed = lerp(st.speed, d / dt, .3);
  st.dist += d; st.last = p; st.held = p;
  const c = st.p0, m1 = { x: (c.x + p.x) / 2, y: (c.y + p.y) / 2, t: p.t };
  segAll(st.m0, c, m1);
  st.m0 = m1; st.p0 = p; st.n++;
}
function segAll(a, c, b, s = st) {
  s.mats.forEach((m, i) => { const A = tf(m, a), C = tf(m, c), B = tf(m, b); s.br.seg(s, A, C, B, s.copies[i]); grow(s.bb, A, s.reach); grow(s.bb, B, s.reach); grow(s.bb, C, s.reach); });
}
function endStroke(cancel) {
  if (!st) return;
  const s = st; st = null;
  if (s.raf) cancelAnimationFrame(s.raf);
  if (!cancel && s.n) segAll(s.m0, s.p0, s.p0, s);
  if (s.br.done) s.br.done(s);
  const bb = bbClip(s.bb);
  if (s.tool === "eraser") {
    if (cancel) { paintX.clearRect(0, 0, W, H); paintX.drawImage(backupC, 0, 0); decorX.clearRect(0, 0, W, H); decorX.drawImage(backup2C, 0, 0); return; }
    if (bb) pushHist([snap(backupX, ...bb), snap(backup2X, ...bb)].map((p, i) => ({ ctx: i ? decorX : paintX, x: p.x, y: p.y, d: p.d })));
    return;
  }
  if (cancel || !bb) { strokeX.clearRect(0, 0, W, H); strokeC.style.opacity = 1; return; }
  commitStrokeCanvas(bb, (TOOL[s.tool].a || 1) * opOf(s.tool));
}
function commitStrokeCanvas(bb, alpha) {
  const before = snap(paintX, ...bb);
  paintX.globalAlpha = alpha; paintX.drawImage(strokeC, bb[0], bb[1], bb[2], bb[3], bb[0], bb[1], bb[2], bb[3]); paintX.globalAlpha = 1;
  strokeX.clearRect(0, 0, W, H); strokeC.style.opacity = 1;
  pushHist([before]);
}

/* ---------------------------------------------------------------- fill */
const paperRGB = () => hexToRgb(paper.color);
function makePattern(kind, color) {
  const s = 36, c = document.createElement("canvas"); c.width = c.height = s; const x = c.getContext("2d");
  x.fillStyle = x.strokeStyle = color; x.lineCap = "round";
  if (kind === "dots") { x.beginPath(); x.arc(9, 9, 5, 0, 7); x.arc(27, 27, 5, 0, 7); x.fill(); }
  if (kind === "stripes") { x.lineWidth = 7; x.beginPath(); for (let i = -2; i < 3; i++) { x.moveTo(i * 18, s + 4); x.lineTo(i * 18 + s + 8, -4); } x.stroke(); }
  if (kind === "checks") { x.fillRect(0, 0, 18, 18); x.fillRect(18, 18, 18, 18); }
  if (kind === "hearts") { heartPath(x, 9, 10, 13); x.fill(); heartPath(x, 27, 28, 13); x.fill(); }
  if (kind === "stars") { starPath(x, 9, 10, 7.5, 3.2, 5); x.fill(); starPath(x, 27, 28, 7.5, 3.2, 5); x.fill(); }
  if (kind === "zigzag") { x.lineWidth = 5; x.lineJoin = "round"; x.beginPath(); x.moveTo(-2, 14); for (let i = 0; i <= 4; i++) x.lineTo(i * 9, i % 2 ? 6 : 14); x.moveTo(-2, 32); for (let i = 0; i <= 4; i++) x.lineTo(i * 9, i % 2 ? 24 : 32); x.stroke(); }
  return x.createPattern(c, "repeat");
}
function nearestOpen(x, y) {
  for (let r = 1; r < 10; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
    if (lineA[yy * W + xx] < 90) return [xx, yy];
  }
  return null;
}
function doFill(p) {
  let x = Math.floor(p.x), y = Math.floor(p.y); if (x < 0 || y < 0 || x >= W || y >= H) return;
  if (lineA && lineA[y * W + x] >= 90) { const q = nearestOpen(x, y); if (!q) return; [x, y] = q; }
  const pd = paintX.getImageData(0, 0, W, H).data, la = lineA, [pr, pg, pb] = paperRGB();
  const N = W * H, er = new Uint8ClampedArray(N), eg = new Uint8ClampedArray(N), eb = new Uint8ClampedArray(N);
  // effective color (paint over paper) per pixel
  for (let i = 0, j = 0; i < N; i++, j += 4) { const a = pd[j + 3] / 255, ia = 1 - a; er[i] = pd[j] * a + pr * ia; eg[i] = pd[j + 1] * a + pg * ia; eb[i] = pd[j + 2] * a + pb * ia; }
  const s0 = y * W + x, sr = er[s0], sg = eg[s0], sb = eb[s0], TOL = 54;
  const near = (i, t) => Math.abs(er[i] - sr) + Math.abs(eg[i] - sg) + Math.abs(eb[i] - sb) <= t;
  const open = la ? (i => la[i] < 90 && near(i, TOL)) : (i => near(i, TOL));
  const m = new Uint8Array(N); let x0 = x, x1 = x, y0 = y, y1 = y;
  const stack = [x, y];
  while (stack.length) {
    const yy = stack.pop(), xx0 = stack.pop(); let i = yy * W + xx0;
    if (m[i] || !open(i)) continue;
    let l = xx0, r = xx0;
    while (l > 0 && !m[i - (xx0 - l) - 1] && open(i - (xx0 - l) - 1)) l--;
    while (r < W - 1 && !m[i + (r - xx0) + 1] && open(i + (r - xx0) + 1)) r++;
    const row = yy * W;
    for (let k = l; k <= r; k++) m[row + k] = 1;
    if (l < x0) x0 = l; if (r > x1) x1 = r; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy;
    for (const ny of [yy - 1, yy + 1]) {
      if (ny < 0 || ny >= H) continue; const nr = ny * W; let inRun = false;
      for (let k = l; k <= r; k++) { const ok = !m[nr + k] && open(nr + k); if (ok && !inRun) { stack.push(k, ny); inRun = true; } else if (!ok) inRun = false; }
    }
  }
  // grow the fill a few pixels under the lines and into soft edges, so no white halo is left
  for (let pass = 0; pass < 3; pass++) {
    const ax0 = Math.max(1, x0 - 1), ax1 = Math.min(W - 2, x1 + 1), ay0 = Math.max(1, y0 - 1), ay1 = Math.min(H - 2, y1 + 1), add = [];
    for (let yy = ay0; yy <= ay1; yy++) for (let xx = ax0; xx <= ax1; xx++) {
      const i = yy * W + xx; if (m[i]) continue;
      if (!(m[i - 1] || m[i + 1] || m[i - W] || m[i + W])) continue;
      if ((la && la[i] > 0) || near(i, TOL * 3)) add.push(i);
    }
    for (const i of add) m[i] = 1;
    x0 = ax0; x1 = ax1; y0 = ay0; y1 = ay1;
  }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const tmp = document.createElement("canvas"); tmp.width = bw; tmp.height = bh; const tx = tmp.getContext("2d");
  const id = tx.createImageData(bw, bh), d = id.data;
  for (let yy = 0; yy < bh; yy++) { const row = (yy + y0) * W + x0; for (let xx = 0; xx < bw; xx++) if (m[row + xx]) d[(yy * bw + xx) * 4 + 3] = 255; }
  tx.putImageData(id, 0, 0); tx.globalCompositeOperation = "source-in";
  const col = P.color, mode = P.fill;
  if (mode === "solid") tx.fillStyle = col;
  else if (mode === "fade") { const g = tx.createLinearGradient(0, 0, 0, bh); g.addColorStop(0, col); g.addColorStop(1, lum(col) > .8 ? shade(col, .35) : tint(col, .75)); tx.fillStyle = g; }
  else if (mode === "glow") { const cx = p.x - x0, cy = p.y - y0, R = Math.max(bw, bh) * .75; const g = tx.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, tint(col, .8)); g.addColorStop(.35, col); g.addColorStop(1, shade(col, .45)); tx.fillStyle = g; }
  else if (mode === "rainbow") { const g = tx.createLinearGradient(0, 0, bw, bh); ["#ff4f6b", "#ff9a3c", "#ffd23f", "#49d17a", "#33a3ff", "#7a4cff", "#d24cff"].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c)); tx.fillStyle = g; }
  else if (mode === "sparkle") { tx.fillStyle = col; }
  else { tx.setTransform(1, 0, 0, 1, -x0 % 36, -y0 % 36); tx.fillStyle = makePattern(mode, col); }
  tx.fillRect(-40, -40, bw + 80, bh + 80); tx.setTransform(1, 0, 0, 1, 0, 0);
  if (mode === "sparkle") { tx.globalCompositeOperation = "source-atop"; const n = bw * bh / 260; for (let i = 0; i < n; i++) { tx.fillStyle = Math.random() < .5 ? "#ffffff" : tint(col, .55); const sx = Math.random() * bw, sy = Math.random() * bh, s = rnd(1.5, 5); if (Math.random() < .25) { tx.beginPath(); tx.moveTo(sx, sy - s * 2); tx.quadraticCurveTo(sx, sy, sx + s * 2, sy); tx.quadraticCurveTo(sx, sy, sx, sy + s * 2); tx.quadraticCurveTo(sx, sy, sx - s * 2, sy); tx.quadraticCurveTo(sx, sy, sx, sy - s * 2); tx.fill(); } else { tx.beginPath(); tx.arc(sx, sy, s / 2, 0, 7); tx.fill(); } } }
  const before = snap(paintX, x0, y0, bw, bh);
  paintX.globalAlpha = opOf("fill"); paintX.drawImage(tmp, x0, y0); paintX.globalAlpha = 1;
  pushHist([before]); snd("fill"); buzz(10);
}

/* -------------------------------------------------------------- shapes */
function shapePts(kind, a, b) {
  const x0 = Math.min(a.x, b.x), y0 = Math.min(a.y, b.y), w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y), cx = x0 + w / 2, cy = y0 + h / 2;
  const P2 = [];
  if (kind === "line") return [a, b];
  if (kind === "rect") return [{ x: x0, y: y0 }, { x: x0 + w, y: y0 }, { x: x0 + w, y: y0 + h }, { x: x0, y: y0 + h }];
  if (kind === "circle") { for (let i = 0; i < 72; i++) { const t = i / 72 * Math.PI * 2; P2.push({ x: cx + Math.cos(t) * w / 2, y: cy + Math.sin(t) * h / 2 }); } return P2; }
  if (kind === "triangle") return [{ x: cx, y: y0 }, { x: x0 + w, y: y0 + h }, { x: x0, y: y0 + h }];
  if (kind === "diamond") return [{ x: cx, y: y0 }, { x: x0 + w, y: cy }, { x: cx, y: y0 + h }, { x: x0, y: cy }];
  if (kind === "star") { for (let i = 0; i < 10; i++) { const t = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .4 : 1; P2.push({ x: cx + Math.cos(t) * w / 2 * r, y: cy + .06 * h + Math.sin(t) * h / 2 * r * 1.05 }); } return P2; }
  if (kind === "heart") { for (let i = 0; i < 80; i++) { const t = i / 80 * Math.PI * 2; const hx = 16 * Math.pow(Math.sin(t), 3), hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); P2.push({ x: cx + hx / 33 * w, y: cy + (hy + 2.5) / 31 * h }); } return P2; }
  if (kind === "arrow") { const L = Math.hypot(b.x - a.x, b.y - a.y), ang = Math.atan2(b.y - a.y, b.x - a.x), hw = Math.max(12, L * .16), sw = hw * .45, hl = Math.min(L * .4, hw * 2); const loc = [[0, -sw], [L - hl, -sw], [L - hl, -hw], [L, 0], [L - hl, hw], [L - hl, sw], [0, sw]]; return loc.map(([u, v]) => ({ x: a.x + Math.cos(ang) * u - Math.sin(ang) * v, y: a.y + Math.sin(ang) * u + Math.cos(ang) * v })); }
  return [a, b];
}
function drawShape(ctx, kind, a, b, mats) {
  const lw = sizeOf("shapes"), filled = P.shapeFill && kind !== "line";
  ctx.save(); ctx.lineWidth = lw; ctx.lineJoin = kind === "rect" || kind === "diamond" || kind === "triangle" ? "miter" : "round"; ctx.lineCap = "round"; ctx.strokeStyle = ctx.fillStyle = P.color;
  if (kind === "star" || kind === "arrow") ctx.lineJoin = "round";
  for (const m of mats) {
    const pts = shapePts(kind, a, b).map(q => tf(m, q));
    ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); if (kind !== "line") ctx.closePath();
    filled ? ctx.fill() : ctx.stroke();
  }
  ctx.restore();
}

/* ---------------------------------------------------- floating objects */
let float = null; // {img, w, h, x, y, s, r, flip, el}
function makeFloat(img, x, y, w) {
  commitFloat();
  const h = w * img.height / img.width;
  const el = document.createElement("div"); el.className = "float";
  const cv = document.createElement("canvas"); cv.className = "fimg"; cv.width = img.width; cv.height = img.height; cv.getContext("2d").drawImage(img, 0, 0);
  el.appendChild(cv);
  el.insertAdjacentHTML("beforeend", `<div class="box"></div>
    <div class="h del" data-h="del"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></svg></div>
    <div class="h" data-h="flip"><svg viewBox="0 0 24 24"><path d="M12 3v18" stroke="#2a1650" stroke-width="2" stroke-dasharray="2 2.5"/><path d="M9 7L3 17h6zM15 7l6 10h-6z" fill="#2a1650"/></svg></div>
    <div class="h ok" data-h="ok"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
    <div class="h" data-h="rot"><svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 11-2.1-5" fill="none" stroke="#2a1650" stroke-width="2.6" stroke-linecap="round"/><path d="M18 3v5h-5" fill="none" stroke="#2a1650" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`);
  stage.appendChild(el);
  float = { img: cv, bw: w, bh: h, x, y, s: 1, r: 0, flip: 1, el };
  layoutFloat(); wireFloat(float);
  snd("pop"); buzz(10);
}
function layoutFloat() {
  const f = float, w = f.bw * f.s, h = f.bh * f.s;
  f.el.style.width = w + "px"; f.el.style.height = h + "px";
  f.el.style.transform = `translate(${f.x - w / 2}px,${f.y - h / 2}px) rotate(${f.r}rad)`;
  f.el.style.transformOrigin = "50% 50%";
  f.img.style.transform = f.flip < 0 ? "scaleX(-1)" : "";
  const k = 1 / V.s, pos = { del: [0, 0], flip: [w, 0], ok: [0, h], rot: [w, h] };
  $$(".h", f.el).forEach(hd => { const [px, py] = pos[hd.dataset.h]; hd.style.left = px + "px"; hd.style.top = py + "px"; hd.style.transform = `scale(${k})`; });
  $(".box", f.el).style.borderWidth = 3 * k + "px"; $(".box", f.el).style.inset = -6 * k + "px";
}
function wireFloat(f) {
  const pts = new Map(); let g = null;
  f.el.addEventListener("pointerdown", e => {
    e.stopPropagation(); f.el.setPointerCapture(e.pointerId);
    const h = e.target.closest(".h"); const p = toDoc(e.clientX, e.clientY);
    if (h) {
      const k = h.dataset.h;
      if (k === "del") { f.el.remove(); float = null; snd("trash"); return; }
      if (k === "ok") { commitFloat(); return; }
      if (k === "flip") { f.flip *= -1; layoutFloat(); snd("tap"); return; }
      g = { kind: "rot", d0: Math.hypot(p.x - f.x, p.y - f.y), a0: Math.atan2(p.y - f.y, p.x - f.x), s0: f.s, r0: f.r, id: e.pointerId }; return;
    }
    pts.set(e.pointerId, p);
    if (pts.size === 1) g = { kind: "move", p0: p, x0: f.x, y0: f.y };
    else if (pts.size === 2) { const [a, b] = [...pts.values()]; g = { kind: "pinch", d0: Math.hypot(a.x - b.x, a.y - b.y), a0: Math.atan2(b.y - a.y, b.x - a.x), s0: f.s, r0: f.r, c0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, x0: f.x, y0: f.y }; }
  });
  f.el.addEventListener("pointermove", e => {
    if (!g) return; const p = toDoc(e.clientX, e.clientY);
    if (g.kind === "rot") { const d = Math.hypot(p.x - f.x, p.y - f.y); f.s = clamp(g.s0 * d / Math.max(10, g.d0), .12, 8); f.r = g.r0 + Math.atan2(p.y - f.y, p.x - f.x) - g.a0; layoutFloat(); return; }
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, p);
    if (g.kind === "move" && pts.size === 1) { f.x = g.x0 + p.x - g.p0.x; f.y = g.y0 + p.y - g.p0.y; layoutFloat(); }
    else if (g.kind === "pinch" && pts.size >= 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); f.s = clamp(g.s0 * d / Math.max(10, g.d0), .12, 8); f.r = g.r0 + Math.atan2(b.y - a.y, b.x - a.x) - g.a0; f.x = g.x0 + (a.x + b.x) / 2 - g.c0.x; f.y = g.y0 + (a.y + b.y) / 2 - g.c0.y; layoutFloat(); }
  });
  const up = e => { pts.delete(e.pointerId); if (g && g.kind === "rot") { g = null; return; } if (pts.size === 1) { const p = [...pts.values()][0]; g = { kind: "move", p0: p, x0: f.x, y0: f.y }; } else if (!pts.size) g = null; };
  f.el.addEventListener("pointerup", up); f.el.addEventListener("pointercancel", up);
}
function commitFloat() {
  if (!float) return; const f = float; float = null;
  const w = f.bw * f.s, h = f.bh * f.s, R = Math.hypot(w, h) / 2 + 2;
  const bb = bbClip([f.x - R, f.y - R, f.x + R, f.y + R]);
  f.el.remove(); if (!bb) return;
  const before = snap(decorX, ...bb);
  decorX.save(); decorX.translate(f.x, f.y); decorX.rotate(f.r); decorX.scale(f.flip, 1); decorX.drawImage(f.img, -w / 2, -h / 2, w, h); decorX.restore();
  pushHist([before]);
}

/* ------------------------------------------------------------ stickers */
const stickerImgs = {};
async function stickerImage(s) {
  if (stickerImgs[s.id]) return stickerImgs[s.id];
  const c = document.createElement("canvas"), x = c.getContext("2d");
  if (s.emoji) {
    c.width = c.height = 320; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `250px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif`; x.fillText(s.emoji, 160, 176);
  } else {
    const img = new Image(); img.src = svgUri(s.svg); await img.decode();
    const k = 360 / Math.max(img.width || 100, img.height || 100); c.width = Math.round((img.width || 100) * k); c.height = Math.round((img.height || 100) * k); x.drawImage(img, 0, 0, c.width, c.height);
  }
  return stickerImgs[s.id] = c;
}
let stickCat = null;
function stickerSheet() {
  stickCat = stickCat || (SCATS[0] && SCATS[0].id);
  const draw = () => {
    const list = STICKERS.filter(s => s.cat === stickCat);
    openSheet(`<div class="sh"><b>Stickers</b>${XBTN}</div><div class="chips" style="padding-left:18px">${SCATS.map(c => `<button class="chip ${c.id === stickCat ? "on" : ""}" data-c="${c.id}">${c.emoji || ""} ${esc(c.name)}</button>`).join("")}</div><div class="sb"><div class="sgrid">${list.map(s => s.emoji ? `<button class="emo" data-s="${s.id}">${s.emoji}</button>` : `<button data-s="${s.id}"><img alt="" src="${svgUri(s.svg)}"></button>`).join("")}</div></div>`);
    $$("[data-c]", sheet).forEach(b => b.onclick = () => { snd("tap"); stickCat = b.dataset.c; draw(); });
    $$("[data-s]", sheet).forEach(b => b.onclick = async () => {
      const s = STICKERS.find(q => q.id === b.dataset.s); P.sticker = s.id; savePrefs(); closeSheet(true);
      const img = await stickerImage(s); const c = visibleCenter(); makeFloat(img, c.x, c.y, 220); renderOpts();
    });
  };
  draw();
}
function visibleCenter() { const r = view.getBoundingClientRect(); const c = toDoc(r.left + r.width / 2, r.top + r.height / 2); return { x: clamp(c.x, 120, W - 120), y: clamp(c.y, 120, H - 120) }; }

/* ---------------------------------------------------------------- text */
const FONTS = [
  { id: "bubbly", name: "Bubbly", css: `900 {s}px "Nunito","Varela Round",ui-rounded,system-ui,sans-serif` },
  { id: "comic", name: "Comic", css: `700 {s}px "Comic Sans MS","Comic Neue","Coming Soon",casual,cursive` },
  { id: "fancy", name: "Fancy", css: `700 {s}px "Dancing Script","Brush Script MT","Segoe Script",cursive` },
  { id: "story", name: "Story", css: `700 {s}px Georgia,"Noto Serif","Times New Roman",serif` },
  { id: "type", name: "Robot", css: `700 {s}px "Courier New","Droid Sans Mono",monospace` },
  { id: "block", name: "BLOCK", css: `900 {s}px Impact,"Arial Black","Roboto Condensed",sans-serif` }
];
const TSTYLES = [{ id: "plain", name: "Plain" }, { id: "outline", name: "Outline" }, { id: "shadow", name: "Shadow" }, { id: "rainbow", name: "Rainbow" }, { id: "bubble", name: "Bubble" }];
function textImage(txt, fontId, style, color) {
  const f = FONTS.find(q => q.id === fontId) || FONTS[0], size = 120, font = f.css.replace("{s}", size);
  const lines = txt.split("\n").slice(0, 6);
  const m = document.createElement("canvas").getContext("2d"); m.font = font;
  const tw = Math.max(...lines.map(l => m.measureText(l).width), 10), lh = size * 1.18, pad = 40;
  const c = document.createElement("canvas"); c.width = Math.ceil(tw + pad * 2); c.height = Math.ceil(lh * lines.length + pad * 1.4); const x = c.getContext("2d");
  x.font = font; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
  const each = fn => lines.forEach((l, i) => fn(l, c.width / 2, pad * .7 + lh * (i + .5)));
  if (style === "rainbow") { const g = x.createLinearGradient(pad, 0, c.width - pad, 0); ["#ff4f6b", "#ff9a3c", "#ffd23f", "#49d17a", "#33a3ff", "#7a4cff"].forEach((q, i, a) => g.addColorStop(i / (a.length - 1), q)); x.lineWidth = 14; x.strokeStyle = "#fff"; each((l, X, Y) => x.strokeText(l, X, Y)); x.fillStyle = g; each((l, X, Y) => x.fillText(l, X, Y)); }
  else if (style === "outline") { x.lineWidth = 16; x.strokeStyle = lum(color) > .75 ? "#2a1650" : "#ffffff"; each((l, X, Y) => x.strokeText(l, X, Y)); x.fillStyle = color; each((l, X, Y) => x.fillText(l, X, Y)); }
  else if (style === "shadow") { x.fillStyle = shade(color, .6); each((l, X, Y) => x.fillText(l, X + 8, Y + 8)); x.fillStyle = color; each((l, X, Y) => x.fillText(l, X, Y)); }
  else if (style === "bubble") { x.lineWidth = 30; x.strokeStyle = "#2a1650"; each((l, X, Y) => x.strokeText(l, X, Y)); x.lineWidth = 18; x.strokeStyle = "#fff"; each((l, X, Y) => x.strokeText(l, X, Y)); x.fillStyle = color; each((l, X, Y) => x.fillText(l, X, Y)); }
  else { x.fillStyle = color; each((l, X, Y) => x.fillText(l, X, Y)); }
  return c;
}
function textSheet(at) {
  openSheet(`<div class="sh"><b>Add words</b>${XBTN}</div><div class="sb"><textarea class="tin" id="tIn" rows="2" maxlength="80" placeholder="Type here..."></textarea>
    <div class="fonts" id="tFonts">${FONTS.map(f => `<button class="opt wide ${P.font === f.id ? "on" : ""}" data-f="${f.id}" style="font:${f.css.replace("{s}", 19)}">${f.name}</button>`).join("")}</div>
    <div class="fonts" id="tStyles">${TSTYLES.map(s => `<button class="opt wide ${P.textStyle === s.id ? "on" : ""}" data-st="${s.id}">${s.name}</button>`).join("")}</div>
    <p style="font-weight:700;opacity:.7;margin-top:10px;font-size:15px">Words use your color. You can move, turn and size them after.</p></div>
    <div class="sf"><button class="btn" data-x>Cancel</button><button class="btn pri" id="tOk">Add words</button></div>`);
  const tin = $("#tIn"); setTimeout(() => tin.focus(), 50);
  $$("[data-f]", sheet).forEach(b => b.onclick = () => { P.font = b.dataset.f; savePrefs(); $$("[data-f]", sheet).forEach(q => q.classList.toggle("on", q === b)); });
  $$("[data-st]", sheet).forEach(b => b.onclick = () => { P.textStyle = b.dataset.st; savePrefs(); $$("[data-st]", sheet).forEach(q => q.classList.toggle("on", q === b)); });
  $("#tOk").onclick = () => {
    const t = tin.value.trim(); if (!t) { tin.focus(); return; }
    closeSheet(true); const img = textImage(t, P.font, P.textStyle, P.color);
    makeFloat(img, clamp(at.x, 80, W - 80), clamp(at.y, 60, H - 60), Math.min(W * .8, img.width * .55));
  };
}

/* ------------------------------------------------------ pointer input */
const ptrs = new Map(); let gest = null, down = null, lockAll = false;
view.addEventListener("pointerdown", e => {
  if (e.target.closest("#lessonCard") || e.target.closest(".float")) return;
  if (e.pointerType === "mouse" && e.button !== 0) return;
  view.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size >= 2) { // two fingers: zoom / pan the page instead of drawing
    endStroke(true); preview = null; drawOverlay(); down = null;
    const [a, b] = [...ptrs.values()]; const r = view.getBoundingClientRect();
    gest = { d0: Math.hypot(a.x - b.x, a.y - b.y), c0: { x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2 - r.top }, s0: V.s, x0: V.x, y0: V.y }; lockAll = true; return;
  }
  if (lockAll) return;
  const p = Object.assign(toDoc(e.clientX, e.clientY), { t: e.timeStamp });
  down = { p, sx: e.clientX, sy: e.clientY, moved: false, id: e.pointerId };
  if (float && P.tool !== "sticker" && P.tool !== "text") commitFloat();
  const tool = P.tool;
  if (TOOL[tool].min && tool !== "shapes") beginStroke(p);
  if (tool === "shapes") down.shape = true;
});
view.addEventListener("pointermove", e => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (gest && ptrs.size >= 2) {
    const [a, b] = [...ptrs.values()]; const r = view.getBoundingClientRect();
    const d = Math.hypot(a.x - b.x, a.y - b.y), c = { x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2 - r.top };
    const ns = clamp(gest.s0 * d / Math.max(20, gest.d0), fitS * .7, fitS * 8);
    V.x = c.x - (gest.c0.x - gest.x0) * ns / gest.s0; V.y = c.y - (gest.c0.y - gest.y0) * ns / gest.s0; V.s = ns; zoomed = true; clampV(); applyV(); return;
  }
  if (!down || e.pointerId !== down.id) return;
  if (Math.hypot(e.clientX - down.sx, e.clientY - down.sy) > 8) down.moved = true;
  if (st) { const list = e.getCoalescedEvents ? e.getCoalescedEvents() : null; if (list && list.length) for (const q of list) moveStroke(Object.assign(toDoc(q.clientX, q.clientY), { t: q.timeStamp })); else moveStroke(Object.assign(toDoc(e.clientX, e.clientY), { t: e.timeStamp })); }
  else if (down.shape) { const a = down.p, b = toDoc(e.clientX, e.clientY), mats = symMats(), kind = P.shape; preview = x => { x.globalAlpha = opOf("shapes"); drawShape(x, kind, a, b, mats); x.globalAlpha = 1; }; drawOverlay(); }
});
function pointerEnd(e, cancel) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  if (gest) { if (ptrs.size < 2) gest = null; if (!ptrs.size) { lockAll = false; if (V.s < fitS * 1.03) fit(); } return; }
  if (!ptrs.size) lockAll = false;
  if (!down || e.pointerId !== down.id) return;
  const d = down; down = null;
  const p = toDoc(e.clientX, e.clientY);
  if (st) { endStroke(cancel); return; }
  if (cancel) { preview = null; drawOverlay(); return; }
  const tool = P.tool;
  if (tool === "shapes") {
    preview = null; drawOverlay();
    if (Math.hypot(p.x - d.p.x, p.y - d.p.y) < 6) { toast("Drag to draw a shape"); return; }
    strokeX.clearRect(0, 0, W, H); const mats = symMats(); drawShape(strokeX, P.shape, d.p, p, mats);
    const lw = sizeOf("shapes"), bb = [1e9, 1e9, -1e9, -1e9]; for (const m of mats) for (const q of shapePts(P.shape, d.p, p)) grow(bb, tf(m, q), lw + 4);
    const c = bbClip(bb); if (c) commitStrokeCanvas(c, opOf("shapes")); snd("pop"); return;
  }
  if (d.moved) return;
  if (tool === "fill") doFill(p);
  else if (tool === "picker") pickColor(p);
  else if (tool === "sticker") { const s = STICKERS.find(q => q.id === P.sticker); if (!s) stickerSheet(); else stickerImage(s).then(img => makeFloat(img, p.x, p.y, 220)); }
  else if (tool === "text") { commitFloat(); textSheet(p); }
}
view.addEventListener("pointerup", e => pointerEnd(e, false));
view.addEventListener("pointercancel", e => pointerEnd(e, true));
view.addEventListener("contextmenu", e => e.preventDefault());

function pickColor(p) {
  const x = Math.floor(clamp(p.x, 0, W - 1)), y = Math.floor(clamp(p.y, 0, H - 1));
  const c = document.createElement("canvas"); c.width = c.height = 1; const cx = c.getContext("2d");
  cx.fillStyle = paper.color; cx.fillRect(0, 0, 1, 1);
  for (const L of [paintC, lineC, decorC]) cx.drawImage(L, x, y, 1, 1, 0, 0, 1, 1);
  const d = cx.getImageData(0, 0, 1, 1).data, hex = rgbToHex(d[0], d[1], d[2]);
  setColor(hex, true); toast("Got that color!", hex); snd("pick");
  setTool(prevTool && prevTool !== "picker" ? prevTool : "marker");
}

/* -------------------------------------------------------- tool UI */
let prevTool = null;
function renderTools() {
  $("#tools").innerHTML = TOOLS.map(t => `<button class="tool ${P.tool === t.id ? "on" : ""}" data-tool="${t.id}" aria-label="${t.name}"><svg viewBox="0 0 48 48">${ICON[t.id]}</svg><span>${t.name}</span></button>`).join("");
  $$("[data-tool]").forEach(b => b.onclick = () => { snd("tap"); buzz(5); setTool(b.dataset.tool); });
}
function setTool(id) {
  if (id !== P.tool) prevTool = P.tool;
  if (id !== "sticker" && id !== "text") commitFloat();
  P.tool = id; savePrefs();
  $$("[data-tool]").forEach(b => b.classList.toggle("on", b.dataset.tool === id));
  const b = $(`[data-tool="${id}"]`); if (b) b.scrollIntoView({ block: "nearest", inline: "nearest" });
  renderOpts();
  if (id === "sticker" && !float) stickerSheet();
}
function slider(val, onInput, label) {
  const el = document.createElement("div"); el.className = "og";
  el.innerHTML = `<label>${label}</label><div class="slider"><div class="trk"></div><div class="fill"></div><div class="knob"></div></div>`;
  const s = $(".slider", el), set = v => { v = clamp(v, 0, 1); const w = s.clientWidth || 170; $(".knob", el).style.left = 10 + v * (w - 20) + "px"; $(".fill", el).style.width = v * (w - 20) + "px"; };
  let on = false;
  const at = e => { const r = s.getBoundingClientRect(); const v = clamp((e.clientX - r.left - 10) / (r.width - 20), 0, 1); set(v); onInput(v); };
  s.addEventListener("pointerdown", e => { on = true; s.setPointerCapture(e.pointerId); at(e); });
  s.addEventListener("pointermove", e => { if (on) at(e); });
  s.addEventListener("pointerup", () => { on = false; snd("tap"); }); s.addEventListener("pointercancel", () => on = false);
  requestAnimationFrame(() => set(val));
  return el;
}
function updateSizePrev() {
  const i = $("#sizeDot"); if (!i) return; const t = TOOL[P.tool]; if (!t || !t.min) return;
  const px = clamp(sizeOf(P.tool) * V.s * (P.tool === "neon" ? 1.5 : 1), 3, 48);
  i.style.width = i.style.height = px + "px"; i.style.opacity = opOf(P.tool);
  i.style.background = P.tool === "eraser" ? "#fff" : P.tool === "rainbow" ? "conic-gradient(red,#ff0,lime,cyan,blue,#f0f,red)" : "var(--tc)";
  i.style.borderRadius = P.tool === "shapes" ? "3px" : "50%";
  i.style.outline = P.tool === "eraser" ? "2px dashed #2a1650" : "";
}
function chipRow(label, items, active, onPick, render) {
  const g = document.createElement("div"); g.className = "og";
  g.innerHTML = (label ? `<label>${label}</label>` : "") + items.map(it => `<button class="opt ${it.id === active ? "on" : ""}" data-v="${it.id}" aria-label="${esc(it.name || it.id)}">${render(it)}</button>`).join("");
  $$("[data-v]", g).forEach(b => b.onclick = () => { snd("tap"); $$("[data-v]", g).forEach(q => q.classList.toggle("on", q === b)); onPick(b.dataset.v); });
  return g;
}
function renderOpts() {
  const o = $("#opts"); o.innerHTML = ""; const id = P.tool, t = TOOL[id];
  if (t.min) {
    const g = document.createElement("div"); g.className = "og"; g.innerHTML = `<div class="sizeprev"><i id="sizeDot"></i></div>`; o.appendChild(g);
    o.appendChild(slider(P.sizes[id] ?? t.def, v => { P.sizes[id] = v; savePrefs(); updateSizePrev(); }, "Size"));
  }
  if (t.op) o.appendChild(slider(opOf(id), v => { P.opac[id] = Math.max(.08, v); savePrefs(); updateSizePrev(); }, "See-through"));
  if (id === "fill") {
    const sw = (k) => { if (k === "solid") return `<i style="display:block;width:28px;height:28px;border-radius:8px;background:var(--tc)"></i>`; if (k === "fade") return `<i style="display:block;width:28px;height:28px;border-radius:8px;background:linear-gradient(var(--tc),#fff)"></i>`; if (k === "glow") return `<i style="display:block;width:28px;height:28px;border-radius:8px;background:radial-gradient(#fff,var(--tc) 40%,#2a1650)"></i>`; if (k === "rainbow") return `<i style="display:block;width:28px;height:28px;border-radius:8px;background:linear-gradient(135deg,#ff4f6b,#ffd23f,#49d17a,#33a3ff,#7a4cff)"></i>`; const c = document.createElement("canvas"); c.width = c.height = 36; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 36, 36); if (k === "sparkle") { x.fillStyle = P.color; x.fillRect(0, 0, 36, 36); x.fillStyle = "#fff"; [[8, 9], [25, 14], [14, 27], [29, 30]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 2.2, 0, 7); x.fill(); }); } else { x.fillStyle = makePattern(k, P.color); x.fillRect(0, 0, 36, 36); } return `<img src="${c.toDataURL()}" style="width:28px;height:28px;border-radius:8px;display:block">`; };
    o.appendChild(chipRow("Fill", FILLS, P.fill, v => { P.fill = v; savePrefs(); }, f => sw(f.id)));
  }
  if (id === "shapes") {
    const ic = { line: `<path d="M5 25L25 5" stroke="#2a1650" stroke-width="3.5" stroke-linecap="round"/>`, rect: `<rect x="5" y="7" width="20" height="16" fill="none" stroke="#2a1650" stroke-width="3"/>`, circle: `<circle cx="15" cy="15" r="10" fill="none" stroke="#2a1650" stroke-width="3"/>`, triangle: `<path d="M15 5l11 19H4z" fill="none" stroke="#2a1650" stroke-width="3" stroke-linejoin="round"/>`, star: `<path d="M15 3l3.5 7.6 8.3.9-6.2 5.6 1.8 8.2L15 21l-7.3 4.3 1.8-8.2-6.2-5.6 8.3-.9z" fill="none" stroke="#2a1650" stroke-width="2.6" stroke-linejoin="round"/>`, heart: `<path d="M15 25C3 17 4 6 10 6c3 0 5 3 5 3s2-3 5-3c6 0 7 11-5 19z" fill="none" stroke="#2a1650" stroke-width="2.8"/>`, diamond: `<path d="M15 3l11 12-11 12L4 15z" fill="none" stroke="#2a1650" stroke-width="3" stroke-linejoin="round"/>`, arrow: `<path d="M4 15h16M14 8l7 7-7 7" fill="none" stroke="#2a1650" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>` };
    o.appendChild(chipRow("Shape", SHAPES.map(s => ({ id: s })), P.shape, v => { P.shape = v; savePrefs(); }, s => `<svg viewBox="0 0 30 30">${ic[s.id]}</svg>`));
    o.appendChild(chipRow("", [{ id: "line", name: "Outline" }, { id: "fill", name: "Filled" }], P.shapeFill ? "fill" : "line", v => { P.shapeFill = v === "fill"; savePrefs(); }, s => s.id === "line" ? `<svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="10" fill="none" stroke="var(--tc)" stroke-width="4"/></svg>` : `<svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="11" fill="var(--tc)"/></svg>`));
  }
  if (id === "stamp") {
    o.appendChild(chipRow("Stamp", Object.keys(STAMPS).map(k => ({ id: k })), P.stamp, v => { P.stamp = v; savePrefs(); }, s => { const c = document.createElement("canvas"); c.width = c.height = 60; const x = c.getContext("2d"); x.translate(30, 30); x.fillStyle = P.stampRainbow ? "#ff4f8b" : P.color; if (lum(P.color) > .92 && !P.stampRainbow) x.fillStyle = "#b9b5c6"; STAMPS[s.id](x, 46); return `<img src="${c.toDataURL()}" style="width:32px;height:32px">`; }));
    o.appendChild(chipRow("", [{ id: "one", name: "My color" }, { id: "rb", name: "Rainbow" }], P.stampRainbow ? "rb" : "one", v => { P.stampRainbow = v === "rb"; savePrefs(); }, s => s.id === "one" ? `<i style="display:block;width:26px;height:26px;border-radius:50%;background:var(--tc)"></i>` : `<i style="display:block;width:26px;height:26px;border-radius:50%;background:conic-gradient(red,#ff0,lime,cyan,blue,#f0f,red)"></i>`));
  }
  if (id === "sticker") {
    const g = document.createElement("div"); g.className = "og";
    const s = STICKERS.find(q => q.id === P.sticker);
    g.innerHTML = `<button class="btn pur sm" id="moreStk">${s ? (s.emoji ? `<span style="font-size:24px">${s.emoji}</span>` : `<img src="${svgUri(s.svg)}" style="width:28px;height:28px">`) : "⭐"} Pick a sticker</button><label style="text-transform:none;font-size:14px;max-width:340px;white-space:normal">Tap the page to stick it. Drag to move, the round arrow turns and sizes it, ✓ sticks it down.</label>`;
    o.appendChild(g); $("#moreStk").onclick = () => { snd("tap"); stickerSheet(); };
  }
  if (id === "text") { const g = document.createElement("div"); g.className = "og"; g.innerHTML = `<label style="text-transform:none;font-size:15px">Tap the page where your words should go.</label>`; o.appendChild(g); }
  if (id === "picker") { const g = document.createElement("div"); g.className = "og"; g.innerHTML = `<label style="text-transform:none;font-size:15px">Tap any color on your picture to copy it.</label>`; o.appendChild(g); }
  if (id === "neon") { const g = document.createElement("div"); g.className = "og"; g.innerHTML = `<label style="text-transform:none;font-size:14px">Neon glows best on Night paper!</label>`; o.appendChild(g); }
  if (id === "eraser") { const g = document.createElement("div"); g.className = "og"; g.innerHTML = `<label style="text-transform:none;font-size:14px">The eraser never rubs out the coloring-page lines.</label>`; o.appendChild(g); }
  updateSizePrev();
}

/* ------------------------------------------------------------- colors */
function setColor(c, addRecent) {
  P.color = c; savePrefs();
  document.documentElement.style.setProperty("--tc", c);
  $("#curColor").style.background = c;
  $$("#pal .sw, #recent .sw").forEach(s => s.classList.toggle("on", s.dataset.c === c));
  if (addRecent && !PALETTE.includes(c)) { P.recent = [c, ...P.recent.filter(x => x !== c)].slice(0, 6); renderRecent(); }
  if (P.tool === "fill" || P.tool === "stamp") renderOpts(); else updateSizePrev();
  if (lessonCard) $$("#lessonCard .lc button").forEach(b => b.classList.toggle("on", b.dataset.c === c));
}
function renderPalette() {
  $("#pal").innerHTML = PALETTE.map(c => `<button class="sw" data-c="${c}" style="background:${c}" aria-label="color"></button>`).join("");
  $$("#pal .sw").forEach(b => b.onclick = () => { snd("pick"); buzz(4); setColor(b.dataset.c); if (TOOL[P.tool].nocolor || P.tool === "eraser" || P.tool === "picker") setTool(prevTool && !TOOL[prevTool].nocolor && prevTool !== "eraser" && prevTool !== "picker" ? prevTool : "marker"); });
  renderRecent();
}
function renderRecent() {
  $("#recent").innerHTML = P.recent.map(c => `<button class="sw" data-c="${c}" style="background:${c}" aria-label="color"></button>`).join("");
  $("#recent").style.display = P.recent.length ? "" : "none";
  $$("#recent .sw").forEach(b => b.onclick = () => { snd("pick"); setColor(b.dataset.c); });
}
$("#curColor").onclick = () => { snd("tap"); colorSheet(); };
function mixerHtml(id) { return `<div class="mixer" id="${id}"><div class="pots">${[["r", "#e8262b", "Red"], ["y", "#ffd400", "Yellow"], ["b", "#1f5fd6", "Blue"], ["w", "#ffffff", "White"], ["k", "#1a1428", "Black"]].map(([k, c, n]) => `<button class="pot" data-p="${k}" style="background:${c}" aria-label="${n}"></button>`).join("")}</div><div class="bowlrow"><div class="bowl"><i></i></div><div class="drops">Tap the paint pots to add drops to the bowl.</div></div><div style="display:flex;gap:8px"><button class="btn sm" data-mx="empty">Empty</button><button class="btn sm pri" data-mx="use">Use this color</button></div></div>`; }
function wireMixer(root, onUse) {
  const d = { r: 0, y: 0, b: 0, w: 0, k: 0 }, names = { r: "red", y: "yellow", b: "blue", w: "white", k: "black" };
  const upd = () => { const c = mixDrops(d); $(".bowl i", root).style.background = c || "transparent"; const parts = Object.keys(d).filter(k => d[k]).map(k => `${d[k]} ${names[k]}`); $(".drops", root).innerHTML = parts.length ? parts.join(" + ") + (c ? ` = <b style="color:${lum(c) > .85 ? "#2a1650" : c}">${colorName(c)}</b>` : "") : "Tap the paint pots to add drops to the bowl."; };
  $$("[data-p]", root).forEach(b => b.onclick = () => { if (Object.values(d).reduce((a, b) => a + b, 0) >= 24) return; d[b.dataset.p]++; snd("mix"); buzz(5); upd(); });
  $("[data-mx=empty]", root).onclick = () => { Object.keys(d).forEach(k => d[k] = 0); snd("tap"); upd(); };
  $("[data-mx=use]", root).onclick = () => { const c = mixDrops(d); if (!c) { toast("Add some paint first!"); return; } setColor(c, true); snd("pick"); onUse && onUse(c); };
}
function colorName(hex) {
  const [h, s, v] = rgbToHsv(...hexToRgb(hex));
  if (v < .18) return "almost black"; if (s < .12) return v > .9 ? "white" : v > .6 ? "light gray" : "gray";
  const names = [[15, "red"], [40, "orange"], [65, "yellow"], [160, "green"], [195, "teal"], [250, "blue"], [290, "purple"], [350, "pink"], [361, "red"]];
  let n = names.find(([d]) => h < d)[1];
  if (n === "orange" && v < .6) n = "brown"; if (n === "red" && v < .5) n = "dark red";
  const light = v > .85 && s < .45 ? "light " : v < .45 ? "dark " : "";
  return (n === "brown" || n === "dark red") ? n : light + n;
}
function colorSheet() {
  let [h, s, v] = rgbToHsv(...hexToRgb(P.color));
  openSheet(`<div class="sh"><b>Make any color</b>${XBTN}</div><div class="sb"><div class="cp">
    <div><div class="sv" id="svBox"><canvas width="240" height="200"></canvas><div class="ring" id="svRing"></div></div><div class="hue" id="hueBar"><div class="ring" id="hueRing"></div></div></div>
    <div class="side"><div class="cpnow"><i id="cpNow"></i><span id="cpName"></span></div>
      <h4>Lighter and darker</h4><div class="shrow" id="shRow"></div>
      <h4>Mixing bowl</h4>${mixerHtml("mx1")}</div></div></div>
    <div class="sf"><button class="btn pri" data-x>Done</button></div>`);
  const sv = $("#svBox canvas"), sx = sv.getContext("2d");
  const drawSV = () => { const [r, g, b] = hsvToRgb(h, 1, 1); sx.fillStyle = `rgb(${r},${g},${b})`; sx.fillRect(0, 0, 240, 200); let gr = sx.createLinearGradient(0, 0, 240, 0); gr.addColorStop(0, "#fff"); gr.addColorStop(1, "rgba(255,255,255,0)"); sx.fillStyle = gr; sx.fillRect(0, 0, 240, 200); gr = sx.createLinearGradient(0, 0, 0, 200); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "#000"); sx.fillStyle = gr; sx.fillRect(0, 0, 240, 200); };
  const sync = (apply) => {
    $("#svRing").style.left = s * 100 + "%"; $("#svRing").style.top = (1 - v) * 100 + "%"; $("#hueRing").style.left = h / 360 * 100 + "%";
    const c = rgbToHex(...hsvToRgb(h, s, v)); if (apply) setColor(c, false);
    $("#cpNow").style.background = P.color; $("#cpName").textContent = colorName(P.color);
    $("#shRow").innerHTML = [.75, .5, .25, 0, .25, .45, .65].map((t, i) => { const q = i < 3 ? tint(P.color, t) : i === 3 ? P.color : shade(P.color, t); return `<button data-c="${q}" style="background:${q}"></button>`; }).join("");
    $$("#shRow button").forEach(b => b.onclick = () => { snd("pick"); setColor(b.dataset.c, true); sync(false); });
  };
  const drag = (el, fn) => { let on = false; el.addEventListener("pointerdown", e => { on = true; el.setPointerCapture(e.pointerId); fn(e); }); el.addEventListener("pointermove", e => on && fn(e)); el.addEventListener("pointerup", () => { if (on) setColor(P.color, true); on = false; }); };
  drag($("#svBox"), e => { const r = $("#svBox").getBoundingClientRect(); s = clamp((e.clientX - r.left) / r.width, 0, 1); v = clamp(1 - (e.clientY - r.top) / r.height, 0, 1); sync(true); });
  drag($("#hueBar"), e => { const r = $("#hueBar").getBoundingClientRect(); h = clamp((e.clientX - r.left) / r.width, 0, .999) * 360; if (s < .05) s = .8; if (v < .1) v = .9; drawSV(); sync(true); });
  drawSV(); sync(false);
  wireMixer($("#mx1"), () => { [h, s, v] = rgbToHsv(...hexToRgb(P.color)); drawSV(); sync(false); });
}

/* ------------------------------------------------------- open / leave */
const newId = () => "w" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function resetCanvases() {
  for (const x of [paintX, strokeX, lineX, decorX, overX]) x.clearRect(0, 0, W, H);
  if (float) { float.el.remove(); float = null; }
  lineA = null; guideImg = null; preview = null; undoS = []; redoS = []; histBytes = 0; histUI(); changed = false;
  closeLesson();
}
function setPaper(id) { paper = PAPERS.find(p => p.id === id) || PAPERS[0]; paperCss(paper, stage); }
async function loadImg(src) { const i = new Image(); i.src = src; await i.decode(); return i; }
async function setLineFromSvg(inner) {
  const img = await loadImg(svgUri(tplSvg(inner)));
  const t = document.createElement("canvas"); t.width = W; t.height = H; const x = t.getContext("2d");
  x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.drawImage(img, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const a = 255 - (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11); p[i] = LINE_RGB[0]; p[i + 1] = LINE_RGB[1]; p[i + 2] = LINE_RGB[2]; p[i + 3] = a < 12 ? 0 : clamp((a - 12) * 1.1, 0, 255); }
  lineX.putImageData(d, 0, 0); computeLineA(d);
}
function computeLineA(d) { d = d || lineX.getImageData(0, 0, W, H); const p = d.data, a = new Uint8Array(W * H); let any = false; for (let i = 0, j = 3; i < a.length; i++, j += 4) { a[i] = p[j]; if (p[j]) any = true; } lineA = any ? a : null; }
async function openNew({ kind, paper: pp, ref }) {
  busy(1);
  try {
    commitFloat(); resetCanvases();
    work = { id: newId(), kind, ref: ref || null, created: Date.now(), paper: pp || "white", title: "My drawing" };
    if (kind === "page") { const t = TEMPLATES.find(q => q.id === ref); work.title = t.name; work.paper = "white"; await setLineFromSvg(t.svg); }
    if (kind === "lesson") { const l = LESSONS.find(q => q.id === ref); work.title = l.title; work.paper = l.paper || "white"; work.step = 0; if (l.lines) await setLineFromSvg(l.lines); }
    if (kind === "blank") work.title = (PAPERS.find(p => p.id === work.paper) || {}).name + " page";
    setPaper(work.paper);
    enterStudio();
    if (kind === "lesson") startLesson(LESSONS.find(q => q.id === ref), 0);
    else setSym(0, true);
    if (kind === "page" && TOOL[P.tool].nocolor !== true && !["fill", "marker", "crayon", "pencil", "paint"].includes(P.tool)) setTool("fill");
    if (kind === "page" && P.tool !== "fill" && !localStorage.getItem("as-filltip")) { localStorage.setItem("as-filltip", 1); setTool("fill"); toast("Tip: the Fill bucket colors a whole space in one tap!"); }
  } catch (e) { console.error(e); toast("Oops! That page didn't open."); show("home"); }
  busy(0);
}
async function openWork(r) {
  busy(1);
  try {
    commitFloat(); resetCanvases();
    work = { id: r.id, kind: r.kind, ref: r.ref, created: r.created, paper: r.paper, title: r.title, step: r.step || 0 };
    setPaper(r.paper);
    const [pi, li, di] = await Promise.all([blobImg(r.paint), blobImg(r.line), blobImg(r.decor)]);
    if (pi) paintX.drawImage(pi, 0, 0, W, H); if (di) decorX.drawImage(di, 0, 0, W, H);
    if (li) { lineX.drawImage(li, 0, 0, W, H); computeLineA(); }
    else if (r.kind === "page") { const t = TEMPLATES.find(q => q.id === r.ref); if (t) await setLineFromSvg(t.svg); }
    enterStudio();
    const l = r.kind === "lesson" && LESSONS.find(q => q.id === r.ref);
    if (l) startLesson(l, Math.min(r.step || 0, l.steps.length - 1)); else setSym(0, true);
    localStorage.setItem("as-last", r.id);
  } catch (e) { console.error(e); toast("Oops! Couldn't open that picture."); }
  busy(0);
}
function enterStudio() {
  $("#sTitle").textContent = work.title;
  if (cur !== "studio") go("studio"); else fit();
  renderTools(); renderOpts(); renderPalette(); setColor(P.color);
  requestAnimationFrame(fit); drawOverlay();
}
function leaveStudio() { commitFloat(); endStroke(true); saveNow(); if (window.speechSynthesis) speechSynthesis.cancel(); }
$("#homeBtn").onclick = () => { snd("tap"); goHome(); };
$("#clearBtn").onclick = () => { snd("tap"); confirmBox("Start this picture over?", "Your coloring and stickers will be wiped off (the page lines stay). You can Undo it.", "Wipe it", () => {
  commitFloat(); pushHist([snap(paintX, 0, 0, W, H), snap(decorX, 0, 0, W, H)]); paintX.clearRect(0, 0, W, H); decorX.clearRect(0, 0, W, H); snd("trash"); }); };

/* ------------------------------------------------------------- saving */
function touched() { changed = true; clearTimeout(saveT); saveT = setTimeout(saveNow, 2500); }
const toBlob = (c, type = "image/png", q) => new Promise(res => c.toBlob(res, type, q));
function compositeCanvas(scale = 1) {
  const c = document.createElement("canvas"); c.width = W * scale; c.height = H * scale; const x = c.getContext("2d"); x.scale(scale, scale);
  drawPaper(x, paper); x.drawImage(paintC, 0, 0); x.drawImage(lineC, 0, 0); x.drawImage(decorC, 0, 0);
  if (float) { const f = float, w = f.bw * f.s, h = f.bh * f.s; x.save(); x.translate(f.x, f.y); x.rotate(f.r); x.scale(f.flip, 1); x.drawImage(f.img, -w / 2, -h / 2, w, h); x.restore(); }
  return c;
}
let saving = null;
async function saveNow() {
  clearTimeout(saveT);
  if (!work || !changed) return saving;
  changed = false;
  const w = work, thumb = compositeCanvas(.3);
  const job = (async () => {
    try {
      const [paint, decor, line, th] = await Promise.all([toBlob(paintC), toBlob(decorC), lineA ? toBlob(lineC) : null, toBlob(thumb, "image/jpeg", .82)]);
      await DB.put({ id: w.id, kind: w.kind, ref: w.ref, created: w.created, updated: Date.now(), paper: w.paper, title: w.title, step: w.step || 0, paint, decor, line, thumb: th });
      localStorage.setItem("as-last", w.id);
    } catch (e) { console.warn("save failed", e); changed = true; }
  })();
  saving = job; await job; return job;
}
document.addEventListener("visibilitychange", () => { if (document.hidden) { commitFloat(); saveNow(); } });
addEventListener("pagehide", () => { commitFloat(); saveNow(); });
$("#saveBtn").onclick = async () => {
  snd("tap"); commitFloat(); changed = true; busy(1); await saveNow(); busy(0);
  const prev = compositeCanvas(.6).toDataURL("image/jpeg", .85);
  snd("save"); confetti(110);
  openSheet(`<div class="sh"><b>Saved! ⭐</b>${XBTN}</div><div class="sb"><img class="saveprev" src="${prev}" alt=""><div class="savemsg">It's in your Gallery.</div><div class="savesub">Everything saves by itself too, so you never lose your work.</div></div>
    <div class="sf"><button class="btn" id="svDl">📥 Download picture</button>${navigator.canShare ? `<button class="btn" id="svSh">📤 Share</button>` : ""}<button class="btn pri" data-x>Keep drawing</button></div>`, { center: true });
  $("#svDl").onclick = () => { snd("tap"); download(compositeCanvas(1), work.title); };
  const sh = $("#svSh"); if (sh) sh.onclick = async () => { try { const b = await toBlob(compositeCanvas(1)); const f = new File([b], "my-art.png", { type: "image/png" }); if (navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: work.title }); else download(compositeCanvas(1), work.title); } catch (e) {} };
};

/* ------------------------------------------------------------- lessons */
let lessonCard = null, lesson = null, lstep = 0;
function closeLesson() { if (lessonCard) lessonCard.remove(); lessonCard = null; if (cur === "studio") requestAnimationFrame(fit); lesson = null; $("#lessonBtn").classList.add("hidden"); }
function say(text) { try { if (!window.speechSynthesis) { toast("Reading out loud isn't available here"); return; } speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = .92; u.pitch = 1.08; speechSynthesis.speak(u); } catch (e) {} }
function startLesson(l, step) {
  lesson = l; lstep = step;
  lessonCard = document.createElement("div"); lessonCard.id = "lessonCard"; lessonCard.style.setProperty("--lc", l.color);
  view.appendChild(lessonCard); $("#lessonBtn").classList.remove("hidden");
  showStep();
}
$("#lessonBtn").onclick = () => { if (!lessonCard) return; snd("tap"); lessonCard.classList.toggle("mini"); if (!zoomed) fit(); };
async function showStep() {
  const l = lesson, s = l.steps[lstep], last = lstep === l.steps.length - 1;
  work.step = lstep;
  if (s.color) setColor(s.color);
  const colors = s.colors === "shades" ? [tint(P.color, .6), tint(P.color, .3), P.color, shade(P.color, .3), shade(P.color, .55)]
    : s.colors === "scale" ? [tint(P.color, .78), tint(P.color, .55), tint(P.color, .3), P.color, shade(P.color, .25), shade(P.color, .48), shade(P.color, .7)] : (s.colors || []);
  lessonCard.classList.remove("mini");
  lessonCard.innerHTML = `<div class="lh"><b><small>Step ${lstep + 1} of ${l.steps.length}</small>${esc(l.title)}</b><button class="sbtn" data-a="say" aria-label="Read to me"><svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#2a1650"/><path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" fill="none" stroke="#2a1650" stroke-width="2" stroke-linecap="round"/></svg></button><button class="sbtn" data-a="min" aria-label="Hide"><svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6" fill="none" stroke="#2a1650" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
    <div class="lb"><div class="say">${s.t}</div>${colors.length ? `<div class="lc">${colors.map(c => `<button data-c="${c}" style="background:${c}" class="${c === P.color ? "on" : ""}"></button>`).join("")}</div>` : ""}${s.mixer ? mixerHtml("mxL") : ""}${s.fact ? `<div class="fact">💡 ${s.fact}</div>` : ""}</div>
    <div class="lf"><button class="btn sm" data-a="prev" ${lstep ? "" : "disabled style='opacity:.35'"}>Back</button><div class="pdots">${l.steps.map((_, i) => `<i class="${i <= lstep ? "on" : ""}"></i>`).join("")}</div><button class="btn sm ${last ? "pri" : "pur"}" data-a="next">${last ? "Finish ⭐" : "Next"}</button></div>`;
  $$("[data-a]", lessonCard).forEach(b => b.onclick = () => {
    const a = b.dataset.a; snd("tap");
    if (a === "say") say($(".say", lessonCard).textContent + (s.fact ? ". " + s.fact : ""));
    if (a === "min") { lessonCard.classList.add("mini"); if (!zoomed) fit(); }
    if (a === "prev" && lstep) { lstep--; showStep(); }
    if (a === "next") { if (last) finishLesson(); else { lstep++; snd("pick"); showStep(); } }
  });
  $(".lh b", lessonCard).onclick = () => { if (lessonCard.classList.contains("mini")) { lessonCard.classList.remove("mini"); fit(); } };
  $$(".lc button", lessonCard).forEach(b => b.onclick = () => { snd("pick"); setColor(b.dataset.c); });
  $$("[data-tool-link]", lessonCard).forEach(b => b.onclick = () => { snd("tap"); setTool(b.dataset.toolLink); });
  if (s.mixer) wireMixer($("#mxL", lessonCard));
  lessonCard.addEventListener("pointerdown", e => e.stopPropagation());
  if (s.tool) setTool(s.tool);
  if (s.fill) { P.fill = s.fill; renderOpts(); }
  setSym(s.sym || 0, true);
  guideImg = s.guide ? await loadImg(svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600"><g fill="none" stroke="#4aa3ff" stroke-width="4" stroke-dasharray="10 9" stroke-linecap="round" stroke-linejoin="round">${s.guide}</g></svg>`)) : null;
  drawOverlay();
  requestAnimationFrame(() => { if (!zoomed) fit(); });
  changed = true; touched();
}
function finishLesson() {
  const l = lesson, d = lessonDone(); d[l.id] = true; try { localStorage.setItem("as-lessons", JSON.stringify(d)); } catch (e) {}
  snd("star"); confetti(140);
  const i = LESSONS.indexOf(l), nx = LESSONS[i + 1];
  lessonCard.innerHTML = `<div class="lh"><b><small>Lesson complete!</small>${esc(l.title)}</b></div><div class="lb"><p style="font-size:40px;text-align:center;line-height:1">⭐</p><p><b>You earned a star!</b> ${esc(l.done || "Great work, artist!")}</p><p>Keep working on your picture, or try the next lesson.</p></div>
    <div class="lf"><button class="btn sm" data-a="keep">Keep drawing</button>${nx ? `<button class="btn sm pur" data-a="nx">Next lesson</button>` : ""}</div>`;
  $("[data-a=keep]", lessonCard).onclick = () => { snd("tap"); guideImg = null; drawOverlay(); lessonCard.classList.add("mini"); fit(); lessonCard.querySelector(".lh b").innerHTML = `<small>Done ⭐</small>${esc(l.title)}`; };
  const n = $("[data-a=nx]", lessonCard); if (n) n.onclick = async () => { snd("pick"); await saveNow(); history.replaceState(history.state, ""); openNew({ kind: "lesson", ref: nx.id }); };
}

/* --------------------------------------------------------------- start */
setColor(P.color); renderHome();
window.__art = { P, TOOLS, TEMPLATES, LESSONS, openNew, setTool, setColor, doFill, get work() { return work; }, saveNow, DB, compositeCanvas, show, setSym, undo };
})();
