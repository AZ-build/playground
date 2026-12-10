/* PLAYGROUND BACK BUTTON
   Add this one line to any game, just before </body>:
     <script src="https://az-build.github.io/playground/back.js" defer></script>

   Shows a big "Playground" button in a game when the player came from the
   Playground, so kids can always get back to the game menu. It stays hidden
   for anyone who opens the game directly. Drag it if it covers something (the spot is
   remembered); tap it to go back. Needs no images, so it also works offline. */
(function () {
  "use strict";
  var HUB = "https://az-build.github.io/playground/";
  // Only show the button to players who came here from the Playground (its links add ?from=playground).
  // Anyone who opens a game directly, by its own link or a home-screen icon, never sees it.
  // The visit is remembered for the rest of the browser tab, so reloads keep the button.
  var KEY = "pg-from-playground";
  try {
    var q = new URLSearchParams(location.search);
    if (/^playground/.test(q.get("from") || "")) sessionStorage.setItem(KEY, "1");
    if (q.has("from")) { q.delete("from"); var rest = q.toString(); history.replaceState(history.state, "", location.pathname + (rest ? "?" + rest : "") + location.hash); }
    if (sessionStorage.getItem(KEY) !== "1" && (document.referrer || "").indexOf(HUB) !== 0) return;
  } catch (e) { return; }
  if (location.href.indexOf(HUB) === 0 && !/\/games\//.test(location.pathname)) return; // not on the menu itself
  // inside the Playground's game frame (play.html) the top bar already has the button
  try { if (window.top !== window.self && window.top.location.href.indexOf(HUB + "play.html") === 0) return; } catch (e) {}

  function goBack(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    var ref = document.referrer || "";
    if (ref.indexOf(HUB) === 0 && ref.indexOf(HUB + "games/") !== 0 && history.length > 1) history.back();
    else location.href = HUB;
  }

  var ICON = '<svg viewBox="0 0 40 40" width="32" height="32" aria-hidden="true" style="display:block;flex:none">' +
    '<rect width="40" height="40" rx="11" fill="#2a1463"/>' +
    '<rect x="9" y="7" width="22" height="26" rx="6" fill="#ffc83a" stroke="#2a1650" stroke-width="2"/>' +
    '<circle cx="20" cy="17" r="6.5" fill="#fff" stroke="#2a1650" stroke-width="1.6"/><path d="M18 13.6v6.8l5.4-3.4z" fill="#ff3f9a"/>' +
    '<rect x="13" y="26" width="12" height="3" rx="1.5" fill="#2a1650"/></svg>';

  function mount() {
    if (document.getElementById("pg-back")) return;
    var css = document.createElement("style");
    css.textContent =
      "#pg-back{all:initial;position:fixed;z-index:2147483647;top:calc(env(safe-area-inset-top,0px) + 10px);left:calc(env(safe-area-inset-left,0px) + 10px);" +
      "display:flex;align-items:center;gap:8px;height:46px;padding:0 16px 0 7px;border-radius:999px;cursor:pointer;box-sizing:border-box;" +
      "background:#fff;border:3px solid #ff4fd8;box-shadow:0 4px 0 #b3268f,0 8px 18px rgba(0,0,0,.45);" +
      "color:#2a1650;font:800 16px/1 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;letter-spacing:.01em;" +
      "-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;touch-action:none}" +
      "#pg-back b{all:initial;color:inherit;font:inherit;white-space:nowrap}" +
      "#pg-back:active{transform:translateY(3px);box-shadow:0 1px 0 #b3268f,0 4px 10px rgba(0,0,0,.4)}" +
      "#pg-back.pg-drag{opacity:.85}" +
      "@media (max-width:420px){#pg-back{height:42px;font-size:15px;padding-right:13px}}" +
      "@media print{#pg-back{display:none}}";
    document.head.appendChild(css);

    var b = document.createElement("a");
    b.id = "pg-back"; b.href = HUB; b.setAttribute("aria-label", "Back to Playground"); b.title = "Back to Playground";
    b.innerHTML = ICON + "<b>Playground</b>";
    // games often grab every touch on the page, so handle ours first and keep it to ourselves
    ["touchstart", "touchmove", "mousedown"].forEach(function (t) { b.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
    var POS = "pg-back-pos", sx = 0, sy = 0, ox = 0, oy = 0, moved = false, down = false;
    function place(x, y) {
      var w = innerWidth, h = innerHeight, bw = b.offsetWidth || 150;
      x = Math.max(4, Math.min(w - bw - 4, x)); y = Math.max(4, Math.min(h - 50, y));
      b.style.left = x + "px"; b.style.top = y + "px";
    }
    b.addEventListener("pointerdown", function (e) {
      e.stopPropagation(); down = true; moved = false; sx = e.clientX; sy = e.clientY;
      var r = b.getBoundingClientRect(); ox = r.left; oy = r.top;
      try { b.setPointerCapture(e.pointerId); } catch (x) {}
    });
    b.addEventListener("pointermove", function (e) {
      if (!down) return; e.stopPropagation();
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.abs(dx) + Math.abs(dy) > 10) { moved = true; b.classList.add("pg-drag"); }
      if (moved) place(ox + dx, oy + dy);
    });
    b.addEventListener("pointerup", function (e) {
      if (!down) return; down = false; e.stopPropagation(); b.classList.remove("pg-drag");
      if (moved) { var r = b.getBoundingClientRect(); try { localStorage.setItem(POS, JSON.stringify([r.left / innerWidth, r.top / innerHeight])); } catch (x) {} }
      else goBack(e);
    });
    b.addEventListener("touchend", function (e) { e.preventDefault(); e.stopPropagation(); }); // stop the ghost click
    b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); if (!down && !moved && e.detail === 0) goBack(e); }); // keyboard Enter
    document.body.appendChild(b);
    try { var saved = JSON.parse(localStorage.getItem(POS) || "null"); if (saved) place(saved[0] * innerWidth, saved[1] * innerHeight); } catch (e) {}
    // some games go fullscreen or rebuild the page: keep the button on top and present
    setInterval(function () { if (!document.getElementById("pg-back") && document.body) document.body.appendChild(b); }, 2000);
  }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();
