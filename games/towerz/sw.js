/* Towerz offline support.
   Saves the game and everything it loads the first time it's played online, so it works offline after that.
   Own files: network first (updates show up when online), saved copy when offline.
   Other sites (three.js on jsdelivr, Google Fonts): saved copy first.
   Cache Storage is shared across az-build.github.io, so only ever delete caches starting with "towerz-".
   Bump VERSION to make phones re-download everything. */
const VERSION = "towerz-v4";
const OWN = ["./", "index.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png",
  "icons/icon-maskable-512.png", "icons/apple-touch-icon.png",
  "assets/m_axe.js", "assets/m_blade.js", "assets/m_kit.js", "assets/m_minion.js", "assets/m_warrior.js",
  "assets/m_rogue.js", "assets/m_mage.js", "assets/m_staff.js", "assets/m_knight.js"];
const T = "https://cdn.jsdelivr.net/npm/three@0.170.0/";
const CDN = ["build/three.module.js", "examples/jsm/controls/OrbitControls.js", "examples/jsm/objects/Water.js",
  "examples/jsm/objects/Sky.js", "examples/jsm/postprocessing/EffectComposer.js", "examples/jsm/postprocessing/RenderPass.js",
  "examples/jsm/postprocessing/UnrealBloomPass.js", "examples/jsm/postprocessing/ShaderPass.js",
  "examples/jsm/postprocessing/OutputPass.js", "examples/jsm/postprocessing/Pass.js", "examples/jsm/postprocessing/MaskPass.js",
  "examples/jsm/shaders/CopyShader.js", "examples/jsm/shaders/LuminosityHighPassShader.js", "examples/jsm/shaders/OutputShader.js",
  "examples/jsm/math/ImprovedNoise.js", "examples/jsm/utils/BufferGeometryUtils.js", "examples/jsm/loaders/GLTFLoader.js",
  "examples/jsm/utils/SkeletonUtils.js"].map(p => T + p);

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(OWN.concat(CDN).map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("towerz-") && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const save = res => { if (res && (res.ok || res.type === "opaque")) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(req, cp)); } return res; };
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then(save).catch(() =>
      caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === "navigate" ? caches.match("./") : Response.error()))));
  } else {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(save)));
  }
});
