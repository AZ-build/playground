/* PLAYGROUND BACK BUTTON
   Add this one line to any game, just before </body>:
     <script src="https://az-build.github.io/playground/back.js" defer></script>

   It does nothing unless the player arrived from the Playground
   (the Playground adds ?from=playground to every game link). Then it shows a
   small floating button that jumps back. It remembers for the rest of the
   browser tab, so it survives reloads and moving between pages of the game. */
(function () {
  "use strict";
  var HUB = "https://az-build.github.io/playground/";
  var KEY = "pg-from-playground";
  try {
    var q = new URLSearchParams(location.search);
    if (q.get("from") === "playground") {
      sessionStorage.setItem(KEY, "1");
      // tidy the address bar so the marker doesn't end up in bookmarks
      q.delete("from");
      var rest = q.toString();
      history.replaceState(history.state, "", location.pathname + (rest ? "?" + rest : "") + location.hash);
    }
    if (sessionStorage.getItem(KEY) !== "1") return;
  } catch (e) { return; }

  function goBack(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    var ref = document.referrer || "";
    if (ref.indexOf(HUB) === 0 && history.length > 1) history.back();
    else location.href = HUB;
  }

  function mount() {
    if (document.getElementById("pg-back")) return;
    var css = document.createElement("style");
    css.textContent =
      "#pg-back{all:initial;position:fixed;z-index:2147483647;top:calc(env(safe-area-inset-top,0px) + 10px);left:calc(env(safe-area-inset-left,0px) + 10px);" +
      "display:flex;align-items:center;gap:8px;height:38px;padding:0 14px 0 4px;border-radius:999px;cursor:pointer;" +
      "background:rgba(8,9,12,.82);box-shadow:0 0 0 1px rgba(255,255,255,.12),0 0 10px rgba(62,246,255,.25),0 6px 16px rgba(0,0,0,.5);" +
      "-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);color:#e8f1ff;font:600 13px/1 system-ui,-apple-system,sans-serif;letter-spacing:.04em;" +
      "-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;touch-action:none;transition:padding .35s,opacity .35s,max-width .35s;max-width:220px;overflow:hidden;opacity:.95}" +
      "#pg-back img{all:initial;width:30px;height:30px;border-radius:9px;flex:none;display:block}" +
      "#pg-back span{all:initial;color:inherit;font:inherit;letter-spacing:inherit;white-space:nowrap}" +
      "#pg-back.pg-mini{padding:0 4px;max-width:38px;opacity:.65}#pg-back.pg-mini span{display:none}#pg-back.pg-drag{transition:none;opacity:1}" +
      "#pg-back:active{transform:scale(.95)}" +
      "@media print{#pg-back{display:none}}";
    document.head.appendChild(css);

    var b = document.createElement("a");
    b.id = "pg-back"; b.href = HUB; b.setAttribute("aria-label", "Back to Playground"); b.title = "Back to Playground";
    b.innerHTML = '<img alt="" src="' + HUB + 'icons/icon-192.png"><span>← Playground</span>';
    // games often grab every touch on the page, so handle ours first and keep it to ourselves
    ["touchstart", "touchmove", "mousedown"].forEach(function (t) { b.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
    // drag it anywhere if it covers something; tap to go back. Position is remembered.
    var POS = "pg-back-pos", sx = 0, sy = 0, ox = 0, oy = 0, moved = false, down = false;
    function place(x, y) {
      var w = innerWidth, h = innerHeight; x = Math.max(4, Math.min(w - 42, x)); y = Math.max(4, Math.min(h - 42, y));
      b.style.left = x + "px"; b.style.top = y + "px"; return [x, y];
    }
    try { var saved = JSON.parse(localStorage.getItem(POS) || "null"); if (saved) { b.classList.add("pg-mini"); place(saved[0] * innerWidth, saved[1] * innerHeight); } } catch (e) {}
    b.addEventListener("pointerdown", function (e) {
      e.stopPropagation(); down = true; moved = false; sx = e.clientX; sy = e.clientY;
      var r = b.getBoundingClientRect(); ox = r.left; oy = r.top;
      try { b.setPointerCapture(e.pointerId); } catch (x) {}
    });
    b.addEventListener("pointermove", function (e) {
      if (!down) return; e.stopPropagation();
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.abs(dx) + Math.abs(dy) > 8) { moved = true; b.classList.add("pg-mini", "pg-drag"); }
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
    // shrink to just the icon after a few seconds so it stays out of the way
    setTimeout(function () { b.classList.add("pg-mini"); }, 3500);
  }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();
