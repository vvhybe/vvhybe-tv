// What the TV's browser can do, for the channel's legacy build. Old JavaScript on purpose (no arrows, no let, no
// template strings), so that the oldest browser still runs it.
(function () {
  var out = document.getElementById("out");
  document.getElementById("ua").textContent = navigator.userAgent;
  function row(name, ok) {
    var tr = document.createElement("tr");
    var a = document.createElement("td");
    var b = document.createElement("td");
    a.textContent = name;
    b.textContent = ok ? "yes" : "no";
    b.className = ok ? "yes" : "no";
    tr.appendChild(a);
    tr.appendChild(b);
    out.appendChild(tr);
  }
  function syntax(code) {
    try {
      new Function(code);
      return true;
    } catch (e) {
      return false;
    }
  }
  var chrome = /Chrome\/(\d+)/.exec(navigator.userAgent);
  row("Chromium version: " + (chrome ? chrome[1] : "unknown"), !!chrome && +chrome[1] >= 76);
  row("module scripts", "noModule" in document.createElement("script"));
  row("arrow functions, let, classes", syntax("let a = () => 1; class B {}"));
  row("async / await", syntax("async function f() { await 1; }"));
  row("object spread", syntax("var o = { ...{} };"));
  row("optional chaining ?.", syntax("var o = null; o?.a;"));
  row("fetch", typeof fetch === "function");
  row("Promise", typeof Promise === "function");
  row("IntersectionObserver", typeof IntersectionObserver === "function");
  row("CSS variables", !!(window.CSS && CSS.supports && CSS.supports("--a", "0")));
  row("CSS grid", !!(window.CSS && CSS.supports && CSS.supports("display", "grid")));
  row("CSS @layer (Tailwind 4)", !!window.CSSLayerBlockRule);
  row("CSS color-mix", !!(window.CSS && CSS.supports && CSS.supports("color", "color-mix(in srgb, red, blue)")));
  var gl = null,
    gl2 = null;
  try {
    var c = document.createElement("canvas");
    gl = c.getContext("webgl") || c.getContext("experimental-webgl");
    gl2 = document.createElement("canvas").getContext("webgl2");
  } catch (e) {}
  row("WebGL", !!gl);
  row("WebGL 2", !!gl2);
  row("Web Audio", !!(window.AudioContext || window.webkitAudioContext));
  row("screen wake lock", !!navigator.wakeLock);
  row("TLS: this page loaded over https", location.protocol === "https:");
  row("screen: " + screen.width + "×" + screen.height + " at " + (window.devicePixelRatio || 1) + "×", true);
})();
