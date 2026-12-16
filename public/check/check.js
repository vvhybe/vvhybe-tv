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
  function css(prop, value) {
    return !!(window.CSS && CSS.supports && CSS.supports(prop, value));
  }
  row("CSS inset", css("inset", "0"));
  row("CSS translate", css("translate", "1px 1px"));
  row("CSS gap", css("gap", "1px"));
  row("CSS dvh", css("height", "1dvh"));
  var where = true;
  try {
    document.querySelector(":where(a)");
  } catch (e) {
    where = false;
  }
  row("CSS :where()", where);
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

  // Can it play YouTube's player? The question everything hangs on: the channel's own player, muted as it starts,
  // playing Oggy's opening. Each step gets a row as it happens; a key turns the sound on.
  var started = Date.now();
  function seconds() {
    return ((Date.now() - started) / 1000).toFixed(1) + " s";
  }
  var api = document.createElement("script");
  api.src = "https://www.youtube.com/iframe_api";
  api.onerror = function () {
    row("YouTube: its script loads", false);
  };
  document.body.appendChild(api);
  var none = setTimeout(function () {
    row("YouTube: ready within 20 s", false);
  }, 20000);
  window.onYouTubeIframeAPIReady = function () {
    row("YouTube: its script loads (" + seconds() + ")", true);
    var box = document.getElementById("yt");
    var playing = false;
    var player = new YT.Player(box, {
      host: "https://www.youtube-nocookie.com",
      width: 640,
      height: 360,
      videoId: "tf8NV-tUXXY",
      playerVars: { autoplay: 1, controls: 0, disablekb: 1, rel: 0, playsinline: 1, iv_load_policy: 3, fs: 0, mute: 1 },
      events: {
        onReady: function () {
          clearTimeout(none);
          row("YouTube: player ready (" + seconds() + ")", true);
          player.playVideo();
          setTimeout(function () {
            if (!playing) row("YouTube: playing within 15 s of ready", false);
          }, 15000);
        },
        onStateChange: function (e) {
          if (e.data === 1 && !playing) {
            playing = true;
            row("YouTube: playing (" + seconds() + ")", true);
            var from = player.getCurrentTime();
            setTimeout(function () {
              var t = player.getCurrentTime();
              row("YouTube: picture moves, " + from.toFixed(1) + " → " + t.toFixed(1) + " s", t - from > 3);
            }, 5000);
          }
        },
        onError: function (e) {
          row("YouTube: error " + e.data, false);
        },
      },
    });
    document.addEventListener("keydown", function () {
      player.unMute();
      player.setVolume(100);
      player.playVideo();
    });
  };
})();
