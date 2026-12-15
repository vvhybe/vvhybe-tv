/* vvhybe, the channel: a mockup of its on-air look. A still of each episode stands in for YouTube's player,
   which only ever changes size and place; nothing of the channel is drawn on it. */
(() => {
  "use strict";
  const T = window.THREE;
  const $ = (s) => document.querySelector(s);
  const tv = $("#tv");

  // ---------------------------------------------------------------- what's on (times are illustrative)
  const SHOWS = [
    { yt: "lbrQqdcgki4", name: "سالي", ep: "الحلقة الأولى", from: "سبيستون", at: "17:00", end: "17:29" },
    { yt: "xDoB0r2MSEM", name: "دروب ريمي", ep: "الحلقة الأولى", from: "سبيستون", at: "17:30", end: "17:55" },
    { yt: "yNPuMdaLbSU", name: "كاليميرو", ep: "الحلقة 1", from: "سبيستون", at: "17:56", end: "18:08" },
    { yt: "W9mSPsmBCRw", name: "أبطال الديجيتال", ep: "الحلقتان الأولى والثانية", from: "سبيستون", at: "18:10", end: "18:57" },
    { yt: "352q7xLNc-4", name: "عالم غامبول المدهش الغريب", ep: "المراقبة", from: "كرتون نتورك بالعربية", at: "18:58", end: "19:09" },
  ];
  const SERIES = "أبطال الديجيتال"; // his pick of the week: on every weekday
  const SHORT = { "عالم غامبول المدهش الغريب": "غامبول", "مغامرات داي الشجاع": "داي الشجاع" };
  const said = (n) => SHORT[n] || n;
  // the week, told the way the channels tell it: one show a break, its days and its hour, never a grid
  const PROMOS = [
    { name: SERIES, kick: "مسلسل الأسبوع", days: "كل يوم من الاثنين إلى الجمعة", at: "18:10", from: "سبيستون", star: true },
    { name: "وودي نقار الخشب", kick: "موعدكم مع", days: "كل سبت وأحد", at: "10:00", from: "وودي نقار الخشب" },
  ];
  // each show's picture: an official thumbnail from the channel the show is credited to, that prints neither «شارة»
  // nor «الحلقة»; shown whole, never cropped or drawn on. The show's name is written beside it, in his hand
  const POSTER = {
    "سالي": "R1Gaczzk4os", "دروب ريمي": "MqGde9t_yWY", "كاليميرو": "mbXF8fw3FgM", "أبطال الديجيتال": "mwspqsmeZ_Q",
    "عالم غامبول المدهش الغريب": "zSqu7gSqFV4", "وودي نقار الخشب": "DXlhKB7BrEc",
  };
  // each show's five seconds, played with its own sound in its picture's place: a cut of its opening, from the show's own
  // channel, placed by its frames where the opening says the show's name: its title card, or the line that sings it.
  // Where a channel has no upload of the opening, it is cut from an episode that opens with it (never a compilation,
  // whose episodes start on their own titles and credits). The owner confirms each by ear
  const CLIP = {
    "سالي": { v: "vdXCiJf566s", s: 0.5 }, // the opening's title card, «سالي» in the snow
    "دروب ريمي": { v: "8yHf-RIEiOU", s: 0, q: null }, // the opening's first seconds (it has no title card)
    "كاليميرو": { v: "5bkTb_Xvrcw", s: 12 }, // the shell cracks, his eyes, the logo (after the upload's own slate)
    "أبطال الديجيتال": { v: "-DH8UAlS5io", s: 87.6 }, // the chorus sings «أبطال الديجيتال» (a lyric video: one still)
    "عالم غامبول المدهش الغريب": { v: "352q7xLNc-4", s: 10.2, q: null }, // the opening to its title card, before the credits
    "وودي نقار الخشب": { v: "vPODx8RXEHg", s: 14.7, q: null }, // an episode's opening: the WOODY WOODPECKER title
  };
  const CLIP_S = 5;
  // YouTube's three stills of a video, 16:9 and whole (q: null where YouTube has none: the picture stays)
  const stillOf = (cut, n) => (cut.q === null ? null : `https://i.ytimg.com/vi/${cut.v}/maxres${n}.jpg`);
  const thumb = (yt) => `https://i.ytimg.com/vi/${yt}/maxresdefault.jpg`;
  const small = (yt) => `https://i.ytimg.com/vi/${yt}/mqdefault.jpg`;
  const still = (img, yt) => {
    img.onerror = () => { img.onerror = null; img.src = `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`; };
    img.src = thumb(yt);
  };
  SHOWS.forEach((s) => { new Image().src = thumb(s.yt); });
  const plus = (hhmm, min) => {
    const [h, m] = hhmm.split(":").map(Number);
    const t = h * 60 + m + min;
    return `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
  };

  // ---------------------------------------------------------------- the television fits the window
  let scale = 1;
  function fit() {
    scale = Math.min(innerWidth / 1920, innerHeight / 1080);
    tv.style.transform = `scale(${scale})`;
    tv.style.left = `${(innerWidth - 1920 * scale) / 2}px`;
    tv.style.top = `${(innerHeight - 1080 * scale) / 2}px`;
    sizeRenderers();
  }

  // ---------------------------------------------------------------- the mark, as vvhybe.com models it
  const f32 = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Float32Array(u.buffer); };
  const markGeometry = new T.BufferGeometry();
  markGeometry.setAttribute("position", new T.BufferAttribute(f32(MARK.position), 3));
  markGeometry.setAttribute("normal", new T.BufferAttribute(f32(MARK.normal), 3));
  markGeometry.computeBoundingSphere();
  const UNIT = 2.4 / MARK.h; // the mark stands 2.4 units tall

  // the studio the silver reflects: soft boxes of light, two of them in his ink (the site's own)
  function studio(renderer, front = 1) {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, "#fff"); r.addColorStop(0.55, "rgba(255,255,255,.75)"); r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    const soft = new T.CanvasTexture(c);
    const room = new T.Scene();
    room.background = new T.Color(0x060606);
    for (const [w, h, pos, k, tint = 0xffffff] of [
      [34, 16, [0, 12, 3], 2.6], [46, 32, [0, 3, 13], 1.0 * front], [3, 18, [-10, 1, 4], 4], [2.4, 16, [10, 2, 1], 3.2],
      [5, 5, [7, 6, 9], 3], [30, 10, [0, -12, 4], 0.1], [10, 10, [-7, -4, -7], 0.9, 0x1150e3], [7, 2.5, [8, -6, 5], 0.6, 0x1150e3],
    ]) {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: soft, transparent: true, color: new T.Color(tint).multiplyScalar(k), side: T.DoubleSide }));
      m.position.set(...pos); m.lookAt(0, 0, 0); room.add(m);
    }
    const pmrem = new T.PMREMGenerator(renderer);
    const env = pmrem.fromScene(room, 0.01);
    pmrem.dispose();
    return env.texture;
  }
  const silver = () => new T.MeshPhysicalMaterial({ color: new T.Color("#f3f3f5"), metalness: 1, roughness: 0.17, clearcoat: 0.4, clearcoatRoughness: 0.06, envMapIntensity: 1.2 });
  const markMesh = () => { const m = new T.Mesh(markGeometry, silver()); m.scale.set(UNIT, -UNIT, UNIT); return m; };

  // ---------------------------------------------------------------- the bug: the mark, live, in the band's corner
  const bugR = new T.WebGLRenderer({ canvas: $("#bugc"), antialias: true, alpha: true });
  bugR.toneMapping = T.ACESFilmicToneMapping; bugR.toneMappingExposure = 1.1;
  const bugScene = new T.Scene();
  bugScene.environment = studio(bugR);
  const bugMark = markMesh(); bugScene.add(bugMark);
  const bugCam = new T.PerspectiveCamera(18, 64 / 84, 0.1, 50);
  bugCam.position.set(0, 0, 11.2); bugCam.lookAt(0, 0, 0);

  // ---------------------------------------------------------------- the ident: the mark on a floor of zeros and ones
  const idR = new T.WebGLRenderer({ canvas: $("#stage3d"), antialias: true });
  idR.toneMapping = T.ACESFilmicToneMapping; idR.toneMappingExposure = 1.05;
  const idScene = new T.Scene();
  idScene.background = new T.Color(0x070708);
  idScene.environment = studio(idR);
  const cam = new T.PerspectiveCamera(30, 16 / 9, 0.1, 120);
  const hero = markMesh(); idScene.add(hero);

  const glyphCanvas = document.createElement("canvas");
  const glyphs = new T.CanvasTexture(glyphCanvas);
  glyphs.minFilter = T.LinearMipmapLinearFilter;
  glyphs.anisotropy = idR.capabilities.getMaxAnisotropy();
  function drawGlyphs() {
    glyphCanvas.width = 256; glyphCanvas.height = 128;
    const g = glyphCanvas.getContext("2d");
    g.fillStyle = "#000"; g.fillRect(0, 0, 256, 128);
    g.fillStyle = "#fff"; g.font = '500 112px "Funnel Sans"'; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("0", 64, 70); g.fillText("1", 192, 70);
    glyphs.needsUpdate = true;
  }
  const floorU = {
    uGlyphs: { value: glyphs }, uCells: { value: 4.2 }, uTime: { value: 0 }, uLift: { value: 0 },
    uInk: { value: new T.Vector3(0x4a / 255, 0x7c / 255, 1) }, uNight: { value: new T.Vector3(7 / 255, 7 / 255, 8 / 255) },
    uCam: { value: new T.Vector3() }, uWaveO: { value: new T.Vector2() }, uWave: { value: -1 }, uWave2: { value: -1 },
    uShadow: { value: new T.Vector2() }, uShadowR: { value: 1.25 }, uShadowK: { value: 1 }, uFar: { value: 30 },
    // the break switches the floor off (every bit to 0, dim) and on again (every bit to 1, lit), each as a wave
    uOffO: { value: new T.Vector2() }, uOffR: { value: -1 }, uOffDim: { value: 0.28 }, uOnO: { value: new T.Vector2() }, uOnR: { value: -1 },
    // the light a television that's on spills on the floor in front of it: x, z, how bright, how far
    uPool: { value: Array.from({ length: 5 }, () => new T.Vector4(0, 0, 0, 1)) },
  };
  const floor = new T.Mesh(
    new T.PlaneGeometry(120, 120),
    new T.ShaderMaterial({
      uniforms: floorU, toneMapped: false,
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `
        uniform sampler2D uGlyphs; uniform float uCells, uTime, uLift, uWave, uWave2, uShadowR, uShadowK, uFar, uOffR, uOnR, uOffDim;
        uniform vec3 uInk, uNight, uCam; uniform vec2 uWaveO, uShadow, uOffO, uOnO; uniform vec4 uPool[5];
        varying vec3 vW;
        float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float ring(float d, float w){ return w < 0.0 ? 0.0 : exp(-pow((d - w) * 1.5, 2.0)) * exp(-w * 0.07); }
        void main(){
          vec2 p = vW.xz * uCells; vec2 c = floor(p); vec2 f = fract(p);
          float h = hash(c);
          vec2 cell = (c + 0.5) / uCells;
          float d = length(cell - uWaveO), dOff = length(cell - uOffO), dOn = length(cell - uOnO);
          float flips = (uWave >= 0.0 ? step(d, uWave) : 0.0) + (uWave2 >= 0.0 ? step(d, uWave2) : 0.0);
          float off = uOffR >= 0.0 ? step(dOff, uOffR) : 0.0, on = uOnR >= 0.0 ? step(dOn, uOnR) : 0.0;
          float bit = mix(mix(mod(step(0.5, h) + flips, 2.0), 0.0, off), 1.0, on);
          vec2 g = (vec2(f.x, 1.0 - f.y) - 0.5) / 0.8 + 0.5;
          float inside = step(0.0, g.x) * step(g.x, 1.0) * step(0.0, g.y) * step(g.y, 1.0);
          float a = texture2D(uGlyphs, vec2((clamp(g.x, 0.0, 1.0) + bit) * 0.5, g.y)).r * inside;
          float tw = 0.5 + 0.5 * sin(uTime * (0.5 + h * 1.3) + h * 40.0);
          float lit = (0.14 + 0.3 * hash(c + 3.1)) * (0.7 + 0.3 * tw);
          lit = mix(mix(lit, lit * uOffDim, off), (0.34 + 0.32 * hash(c + 3.1)) * (0.75 + 0.25 * tw), on);
          float pool = 0.0;
          for (int i = 0; i < 5; i++) { vec2 q = (vW.xz - uPool[i].xy) / vec2(uPool[i].w, uPool[i].w * 0.55); pool += uPool[i].z * exp(-dot(q, q)); }
          lit += 0.6 * pool;
          float flash = ring(d, uWave) + 0.8 * ring(d, uWave2) + 0.45 * ring(dOff, uOffR) + ring(dOn, uOnR);
          float fade = smoothstep(uFar, 5.0, length(vW.xz - uCam.xz));
          float sh = mix(1.0 - 0.9 * uShadowK, 1.0, smoothstep(uShadowR * 0.3, uShadowR, length((vW.xz - uShadow) * vec2(0.85, 1.9))));
          gl_FragColor = vec4(uNight + a * fade * sh * uLift * (uInk * (lit + 0.9 * flash) + vec3(0.78, 0.8, 0.86) * flash * 0.75), 1.0);
        }`,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  idScene.add(floor);

  function sizeRenderers() {
    const pr = Math.min(devicePixelRatio || 1, 2);
    idR.setPixelRatio(1);
    idR.setSize(Math.round(1920 * scale * Math.min(pr, 1.5)), Math.round(1080 * scale * Math.min(pr, 1.5)), false);
    bugR.setPixelRatio(1);
    bugR.setSize(Math.round(64 * scale * pr * 1.5), Math.round(84 * scale * pr * 1.5), false);
  }

  // ---- three choreographies; the channel picks one at random each time, never the same twice running
  const ease = { out3: (x) => 1 - (1 - x) ** 3, inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2) };
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const span = (t, a, b) => clamp01((t - a) / (b - a));
  const lerp = (a, b, x) => a + (b - a) * x;
  const REST = 1.2; // the mark's centre when it stands on the floor
  const YAW = -0.26, PITCH = 0.05; // how it stands at rest: turned a little, like vvhybe.com's hero

  const DROP = (() => {
    const g = 22, e = 0.42, h = 6.5, t0 = 0.35;
    const hits = []; let at = t0 + Math.sqrt((2 * h) / g), v = g * Math.sqrt((2 * h) / g) * e;
    for (let i = 0; i < 4; i++) { hits.push(at); at += (2 * v) / g; v *= e; }
    const y = (t) => {
      if (t < t0) return h;
      if (t < hits[0]) { const s = t - t0; return h - 0.5 * g * s * s; }
      let vi = g * Math.sqrt((2 * h) / g) * e;
      for (let i = 0; i < hits.length - 1; i++) {
        if (t < hits[i + 1]) { const s = t - hits[i]; return Math.max(0, vi * s - 0.5 * g * s * s); }
        vi *= e;
      }
      return 0;
    };
    return { hits, y };
  })();

  const IDENTS = {
    // the mark drops onto the floor and bounces; each landing ripples the zeros and ones into ones and zeros
    drop: { ms: 6200, frame(t) {
      const up = DROP.y(t);
      hero.position.set(0, REST + up, 0);
      const settle = ease.out3(span(t, 0.35, 2.5));
      hero.rotation.set(PITCH * settle, lerp(-2.6 + YAW, YAW, settle), 0.1 * Math.sin(t * 9) * Math.exp(-2.2 * Math.max(0, t - DROP.hits[0])) * (t > DROP.hits[0] ? 1 : 0));
      const k = span(t, 0, 6.2);
      cam.position.set(0, lerp(1.7, 1.35, k), lerp(9.6, 8.1, ease.inOut(k)));
      cam.lookAt(0, 1.15, 0);
      floorU.uLift.value = ease.out3(span(t, 0, 0.6));
      floorU.uWave.value = t > DROP.hits[0] ? (t - DROP.hits[0]) * 4.5 : -1;
      floorU.uWave2.value = t > DROP.hits[1] ? (t - DROP.hits[1]) * 4.5 : -1;
      floorU.uShadowK.value = 1 - clamp01(up / 6);
      idScene.environmentRotation.set(0, lerp(-0.7, 0.45, ease.inOut(span(t, 2.0, 3.8))), 0);
      return { word: t > 2.9, out: t > 5.6 };
    } },
    // the mark spins like a coin set going on the table, and settles facing you; the floor flips under it
    spin: { ms: 6200, frame(t) {
      const w0 = 19, kd = 1.35, total = w0 / kd;
      let a = -total + (w0 * (1 - Math.exp(-kd * t))) / kd;
      a = lerp(a, YAW, ease.inOut(span(t, 2.6, 3.4)));
      hero.position.set(0, REST, 0);
      hero.rotation.set(PITCH * span(t, 2.6, 3.4), a, 0.2 * Math.exp(-1.1 * t) * Math.sin(t * 8));
      const orbit = lerp(0.6, 0, ease.inOut(span(t, 0, 4)));
      cam.position.set(Math.sin(orbit) * 8.4, lerp(2.6, 1.4, ease.out3(span(t, 0, 3.5))), Math.cos(orbit) * 8.4);
      cam.lookAt(0, 1.15, 0);
      floorU.uLift.value = ease.out3(span(t, 0, 0.5));
      floorU.uWave.value = t > 0.2 ? (t - 0.2) * 4 : -1;
      floorU.uWave2.value = t > 2.9 ? (t - 2.9) * 4 : -1;
      floorU.uShadowK.value = 1;
      idScene.environmentRotation.set(0, lerp(-0.6, 0.5, ease.inOut(span(t, 2.8, 4))), 0);
      return { word: t > 3.3, out: t > 5.6 };
    } },
    // his ballpoint draws the mark on paper; the paper goes dark, the ink swells into silver, which hops onto its floor
    draw: { ms: 6600, frame(t) {
      drawStrokes(t);
      const hop = t > 3.9 ? Math.max(0, Math.sin(Math.min(1, (t - 3.9) / 0.5) * Math.PI)) * 0.55 : 0;
      hero.position.set(0, REST + hop, 0);
      const turn = ease.inOut(span(t, 4.2, 5.4));
      hero.rotation.set(PITCH * turn, YAW * turn, 0);
      cam.position.set(0, REST, 8.64); cam.lookAt(0, REST, 0);
      floorU.uLift.value = ease.out3(span(t, 3.5, 4.3));
      floorU.uWave.value = t > 4.4 ? (t - 4.4) * 4.5 : -1;
      floorU.uWave2.value = -1;
      floorU.uShadowK.value = 1 - hop;
      idScene.environmentRotation.set(0, lerp(-0.4, 0.7, ease.inOut(span(t, 3.2, 5))), 0);
      return { word: t > 4.6, out: t > 6.0 };
    } },
  };

  // the draw: the mark's four strokes, thin as a ballpoint's line, then swelling to the mark's own width
  const drawLayer = $("#draw"), drawSvg = $("#draw svg");
  drawSvg.setAttribute("viewBox", `0 0 ${MARK.w} ${MARK.h}`);
  drawSvg.innerHTML = MARK.strokes.map((s) => `<path d="M${s.map((p) => p.join(" ")).join(" L")}"></path>`).join("");
  const strokes = [...drawSvg.querySelectorAll("path")];
  const lengths = strokes.map((p) => p.getTotalLength());
  const sum = lengths.reduce((a, b) => a + b, 0);
  strokes.forEach((p, i) => { p.style.strokeDasharray = `${lengths[i]} ${lengths[i]}`; });
  function drawStrokes(t) {
    const drawn = sum * ease.inOut(span(t, 0.25, 2.3));
    let before = 0;
    strokes.forEach((p, i) => {
      p.style.strokeDashoffset = String(lengths[i] - clamp01((drawn - before) / lengths[i]) * lengths[i]);
      before += lengths[i];
      p.style.strokeWidth = String(lerp(16, MARK.half * 2, ease.inOut(span(t, 2.4, 3.1))));
    });
    // the paper leaves the way the break's paper came, edge first: behind it the ink stands in silver
    drawLayer.style.clipPath = `inset(0 ${(ease.inOut(span(t, 3.15, 3.85)) * 100).toFixed(2)}% 0 0)`;
  }
  let identRun = null; // { name, start }
  const identBag = [];
  function pickIdent(prev) {
    if (!identBag.length) identBag.push(...Object.keys(IDENTS).sort(() => Math.random() - 0.5));
    if (identBag[identBag.length - 1] === prev && identBag.length > 1) identBag.unshift(identBag.pop());
    return identBag.pop();
  }
  function startIdent(name) {
    const ident = $("#ident");
    ident.classList.remove("word", "out");
    drawLayer.style.opacity = name === "draw" ? "1" : "0";
    drawLayer.style.clipPath = "none";
    if (name === "draw") drawStrokes(0);
    identRun = { name, start: performance.now() };
    sound.ident(name);
    return IDENTS[name].ms;
  }

  // ---------------------------------------------------------------- the signal: static, until the next show tunes in
  const snow = $("#snow").getContext("2d");
  const noise = snow.createImageData(384, 216);
  let roll = 0;
  function drawSnow() {
    const d = noise.data;
    roll = (roll + 7) % 216;
    for (let y = 0; y < 216; y++) {
      const band = Math.abs(y - roll) < 9 ? 60 : 0;
      for (let x = 0; x < 384; x++) {
        const v = Math.min(255, (Math.random() * 200) | 0) + band;
        const i = (y * 384 + x) * 4;
        d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
      }
    }
    snow.putImageData(noise, 0, 0);
  }

  // ---------------------------------------------------------------- the sound
  // Nothing here is made by the code: the music and every effect are recordings from free libraries (music/CREDITS.md).
  // An effect that hasn't been chosen yet has no file, and its cues stay silent.
  //
  // The music sets the break's clock. "Fun is Fun" (Aylex) moves in bars of 2.88 s, 83.3 beats a minute. It opens on
  // three quiet bars, rises at 9.115 s into a full section, winds down at 55.2 s into a quiet middle part, and rises
  // again at 63.835 s. The break plays it in two parts: from the intro's second bar, so the first rise falls on the
  // first show; then, cut under the last show's own five seconds, from the middle part, so the second rise falls on
  // «عدنا».
  const BEAT = 0.72, BAR = 4 * BEAT;
  const MUSIC = {
    src: "music/fun-is-fun.mp3",
    parts: [
      { at: 0, from: 3.355 }, // break second → track second: the rise (9.115) lands on 2 bars (5.76)
      { at: 12 * BAR, from: 58.075 }, // the second rise (63.835) lands on 14 bars (40.32)
    ],
  };
  // the effects, by role, each a recording from a free library (sfx/CREDITS.md); a role without one stays silent
  const SFX = {
    click: "sfx/pen-click.wav", // a ballpoint's click: the screen switching off and back on
    open: "sfx/map-open.wav", // the mark opening round a show: paper unfolding, its snap 0.75 s in, as the line opens
    close: "sfx/whoosh-close.wav", // a frame folding back into the mark: a whoosh that peaks 0.27 s in
    land: "sfx/book-land.wav", // the mark landing on the floor
    write: "sfx/pen-write.wav", // ballpoint on paper, while a name is written
    star: "sfx/chimes-star.wav", // his star being drawn
    logo: "sfx/xylophone-logo.wav", // the sonic logo: a wooden phrase whose last note, 1.89 s in, lands on the word
  };

  const sound = (() => {
    const AC = window.AudioContext || window.webkitAudioContext;
    // the context starts suspended and wakes on the first key; the files are fetched and decoded meanwhile
    const ctx = AC ? new AC() : null;
    const buffers = {};
    let out = null, live = null, music = null, muted = false, onRun = null;
    if (ctx) {
      out = ctx.createGain();
      out.connect(ctx.destination);
      ctx.onstatechange = () => { if (ctx.state === "running" && onRun) onRun(); };
      const load = (name, src) =>
        fetch(src).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).then((buf) => {
          buffers[name] = buf;
          if (name === "music" && music && !music.srcs.length) schedule(music);
        }).catch(() => {});
      load("music", MUSIC.src);
      Object.entries(SFX).forEach(([k, src]) => src && load(k, src));
    }
    const running = () => !!ctx && ctx.state === "running";
    function wake() {
      if (!ctx) return false;
      if (ctx.state === "suspended") ctx.resume();
      return true;
    }

    // the track's parts, each from its own second, crossfaded over 20 ms at a cut
    const XF = 0.02;
    function schedule(m) {
      const now = ctx.currentTime - m.t0;
      MUSIC.parts.forEach((p, i) => {
        const end = MUSIC.parts[i + 1]?.at ?? Infinity;
        if (now >= end) return;
        const lead = i > 0 ? XF : 0, start = Math.max(p.at - lead, now + 0.03), off = p.from + (start - p.at);
        if (off >= buffers.music.duration) return;
        const s = ctx.createBufferSource(), g = ctx.createGain();
        s.buffer = buffers.music;
        g.gain.setValueAtTime(lead && start < p.at ? 0 : 1, m.t0 + start);
        if (lead && start < p.at) g.gain.linearRampToValueAtTime(1, m.t0 + p.at);
        if (end !== Infinity) { g.gain.setValueAtTime(1, m.t0 + end - XF); g.gain.linearRampToValueAtTime(0, m.t0 + end); }
        s.connect(g).connect(m.gain);
        s.start(m.t0 + start, off, end === Infinity ? undefined : end - start + 0.01);
        m.srcs.push(s);
      });
    }
    function stopMusic() {
      if (!music) return;
      const m = music;
      music = null;
      m.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
      m.srcs.forEach((s) => { try { s.stop(ctx.currentTime + 0.25); } catch {} });
      setTimeout(() => m.gain.disconnect(), 400);
    }
    function startMusic(from) {
      stopMusic();
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(out);
      music = { t0: ctx.currentTime + 0.03 - from, gain, srcs: [] };
      if (buffers.music) schedule(music);
    }

    // an effect from its file, if it has one
    const fx = (bus, name, t, k = 1) => {
      if (!buffers[name]) return;
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = buffers[name];
      g.gain.value = k;
      s.connect(g).connect(bus);
      s.start(t);
    };
    function stop() {
      stopMusic();
      if (!live) return;
      const bus = live;
      live = null;
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
      setTimeout(() => bus.disconnect(), 300);
    }
    // a score is a list of cues in seconds from its start; joining late plays only what is still to come
    function play(score, from = 0) {
      if (live) { const bus = live; live = null; bus.gain.setTargetAtTime(0, ctx.currentTime, 0.03); setTimeout(() => bus.disconnect(), 300); }
      const bus = ctx.createGain();
      bus.connect(out);
      live = bus;
      const t0 = ctx.currentTime + 0.03 - from;
      score(bus, (t, fn) => { if (t >= from - 0.01) fn(t0 + t); });
    }

    // where each effect falls in the break, and how loud, measured against the music at its 0.3: the first landing
    // stands out of the quiet intro, the landings after each frame sit under the full section
    function breakCues(bus, at) {
      at(BK.off, (t) => fx(bus, "click", t, 0.8));
      at(BK.off + 0.84 * BK.first - 0.27, (t) => fx(bus, "close", t, 0.4)); // the whoosh peaks as the corners gather
      at(BK.land, (t) => fx(bus, "land", t, 0.7));
      Object.values(CARD).forEach((c) => {
        at(c.open, (t) => fx(bus, "open", t, 0.6));
        at(c.close + 0.29, (t) => fx(bus, "close", t, 0.4));
        at(c.close + 0.9, (t) => fx(bus, "land", t, 0.6));
      });
      Object.values(WRITE).forEach(([a]) => at(a, (t) => fx(bus, "write", t, 0.45)));
      at(BK.star[0], (t) => fx(bus, "star", t, 0.7));
      at(BK.home, (t) => fx(bus, "open", t, 0.6));
      at(BK.on, (t) => fx(bus, "click", t, 0.8));
    }
    // each ident lands its mark and ends on the sonic logo
    const identCues = (name) => (bus, at) => {
      if (name === "drop") DROP.hits.slice(0, 3).forEach((h, i) => at(h, (t) => fx(bus, "land", t, 0.8 / (i + 1))));
      at({ drop: 2.9, spin: 3.3, draw: 4.6 }[name] - 1.89, (t) => fx(bus, "logo", t, 0.8));
    };

    return {
      wake,
      stop,
      playing: () => !!live || !!music,
      ready: running,
      set onRun(fn) { onRun = fn; },
      break(from) { if (!running()) return; startMusic(from); play(breakCues, from); },
      ident(name) { if (running()) play(identCues(name)); },
      // the music's level, set every frame of the break
      level(v) { if (music) music.gain.gain.setTargetAtTime(v, ctx.currentTime, 0.08); },
      mute(on) { muted = on; if (out) out.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 0.02); },
      get muted() { return muted; },
      // for checking from outside: the music's level now, and where in the track it is
      get musicLevel() { return music ? music.gain.gain.value : 0; },
      get loaded() { return Object.keys(buffers); },
    };
  })();

  // ---------------------------------------------------------------- the break: his mark opens round each show
  // His mark is a frame folded up. Its two bowls split into the four corners he frames his exhibits with (the top bowl
  // gives the top corners, the lower bowl the bottom ones), and the Y, the slash and the stem gather in the middle.
  // A show switches off the way his reel's exhibits do: the picture goes white, the white closes to a line, the line to
  // the Y's point, and the corners fold back into the mark, in ink, then silver. Every show opens out of it the same
  // way. The pictures are YouTube's own, whole and untouched, and the corners stand outside them: nothing is ever laid
  // on a picture or on a player.
  const NIGHT = new T.Color("#070708");
  // The break is sixteen of the music's bars (46.08 s): two bars out, three for each of four shows, two back in
  const OPEN = 0.95, CLOSE = 1.05;
  const BK = {
    ms: 16 * BAR * 1000,
    shrink: [0, 1.2], // the player steps back to its small place, framed by his corners, as the floor comes up
    off: 2 * BEAT, // the player hides: white in its place, folding into the mark
    first: 1.6, // that first fold runs slower, so the mark lands on the second bar
    back: [BAR + 0.1, 2 * BAR - 0.16],
    backOn: 14 * BAR, // «عدنا», on the music's second rise: the floor comes back on, a step on each beat
  };
  BK.land = BK.off + 0.9 * BK.first; // the mark's first landing, on the second bar's downbeat
  BK.again = [BK.backOn + 0.15, BK.backOn + 2.4 * BEAT];
  BK.home = BK.backOn + 3 * BEAT; // the mark opens one last time, round the player's small place
  BK.on = BK.home + OPEN; // the player shows inside the corners
  BK.grow = [BK.on + 0.07, BK.on + 1.07];
  // each show, three bars from the music's first rise: the mark opens round it, its name is written, its five seconds
  // play, and it folds back into the mark, which lands on the third bar's last beat
  const FRAME = [120, 130, 960, 540], ONAIR = [96, 84, 1728, 972], SMALL = [560, 200, 800, 450];
  const CARD = Object.fromEntries(["next", "la", "lb", "promo"].map((k, i) => {
    const open = 2 * BAR + 3 * BAR * i, close = open + 7.02;
    return [k, { open, in: open + OPEN, clip: open + 2.0, close, out: close, rect: FRAME }];
  }));
  const SAY = Object.fromEntries(Object.entries(CARD).map(([k, c]) => [k, [c.open + 0.15, c.close - 0.1]]));
  // his hand writes each name once its picture is in, before its seconds play
  const WRITE = Object.fromEntries(Object.entries(CARD).map(([k, c]) => [k, [c.open + 1.05, c.open + 1.95]]));
  BK.star = [WRITE.promo[1] + 0.05, WRITE.promo[1] + 0.65];

  const breakSet = new T.Group();
  breakSet.visible = false;
  idScene.add(breakSet);

  // the mark stands on the floor between the shows, a little bigger than in the idents, swaying a little
  const MK = 1.25, MZ = 0.3;
  const squash = (t, at) => (t > at && t < at + 0.45 ? Math.sin((Math.PI * (t - at)) / 0.45) * (1 - (t - at) / 0.45) : 0);
  const LANDS = [BK.land, ...Object.values(CARD).map((c) => c.close + 0.9)];
  function poseMark(t) {
    const last = LANDS.filter((x) => x <= t).pop();
    const u = last == null ? 9 : t - last, drop = u < 0.15 ? 0.3 * (1 - ease.out3(u / 0.15)) : 0, q = squash(t, (last ?? -9) + 0.15);
    hero.scale.set(UNIT * MK * (1 + 0.12 * q), -UNIT * MK * (1 - 0.16 * q), UNIT * MK);
    hero.position.set(0, REST * MK * (1 - 0.16 * q) + drop, MZ);
    hero.rotation.set(PITCH, YAW + 0.08 * Math.sin(t * 0.6), 0);
    hero.updateMatrixWorld();
  }

  // the camera: back from the player to see the floor, a slow arc round the mark, and in again as the show comes back
  const CAM_D = 13.4, CAM_H = 2.4, CAM_LOOK = 3.3, CAM_NEAR = 9.2;
  function camAt(t) {
    let d = CAM_D;
    if (t < BK.shrink[1]) d = lerp(CAM_NEAR, CAM_D, ease.inOut(span(t, ...BK.shrink)));
    if (t >= BK.grow[0]) d = lerp(CAM_D, CAM_NEAR, ease.inOut(span(t, ...BK.grow)));
    const a = lerp(-0.07, 0.07, ease.inOut(span(t, 1.0, BK.home)));
    cam.position.set(Math.sin(a) * d, CAM_H, Math.cos(a) * d);
    cam.lookAt(0, CAM_LOOK, 0);
    cam.updateMatrixWorld();
  }

  // the floor: it goes out as the mark first lands (every bit a dim 0); each opening and landing sends a ring across
  // it; «عدنا» switches it back on, a step further on each beat
  const RINGS = [BK.land, ...Object.values(CARD).flatMap((c) => [c.open, c.close + 0.9]), BK.home].sort((a, b) => a - b);
  const ON_BEATS = [0, 1, 2, 3].map((b) => BK.backOn + b * BEAT), ON_STEP = [2.5, 4.5, 8, 40];
  function floorAt(t) {
    floorU.uLift.value = ease.out3(span(t, 0.15, 1.0));
    floorU.uFar.value = 60;
    floorU.uOffDim.value = 0.6;
    floorU.uCells.value = 2.4; // bigger bits than the idents', so they still read far off
    floorU.uOffO.value.set(0, MZ); floorU.uOnO.value.set(0, MZ); floorU.uWaveO.value.set(0, MZ);
    floorU.uOffR.value = t > BK.land ? (t - BK.land) * 8 : -1;
    floorU.uOnR.value = t < ON_BEATS[0] ? -1 : ON_BEATS.reduce((r, b, i) => r + ON_STEP[i] * ease.out3(span(t, b, b + 0.5)), 0);
    const past = RINGS.filter((x) => x <= t);
    floorU.uWave.value = past.length ? (t - past[past.length - 1]) * 6 : -1;
    floorU.uWave2.value = past.length > 1 ? (t - past[past.length - 2]) * 6 : -1;
    floorU.uShadow.value.set(0, MZ + 0.05);
    floorU.uShadowR.value = 1.25 * MK;
    floorU.uShadowK.value = hero.visible ? 1 : 0;
  }

  const v3 = new T.Vector3();
  const toPx = (x, y, z) => { v3.set(x, y, z).project(cam); return [(v3.x + 1) * 960, (1 - v3.y) * 540]; };
  // a point of the logo, on screen, as the silver mark stands: its front face
  const logoPx = ([u, v]) => {
    v3.set(u - MARK.w / 2, v - MARK.h / 2, MARK.depth / 2).applyMatrix4(hero.matrixWorld).project(cam);
    return [(v3.x + 1) * 960, (1 - v3.y) * 540];
  };
  const player = $("#player"), fade = $("#fade"), crt = $("#bk-crt"), star = $("#bk-star"), lines = $("#bk-lines");

  // the mark as lines: its two bowls split into four corners; the Y, the slash and the stem are the middle
  const PIECES = {
    tl: [[486, 900], [486, 119], [748, 119]],
    tr: [[748, 119], [1010, 119], [1329, 398], [1329, 606]],
    bl: [[446, 2180], [446, 2808], [711, 2808]],
    br: [[711, 2808], [976, 2808], [1320, 2489], [1320, 2138]],
    y: [[122, 710], [860, 1404], [1600, 712]],
    slash: [[1488, 1192], [446, 2180]],
    stem: [[855, 1780], [851, 2545]],
  };
  const VERTEX = [860, 1404], MIDDLE = new Set(["y", "slash", "stem"]), NAMES = Object.keys(PIECES);
  lines.innerHTML = NAMES.map((n) => `<path data-k="${n}"></path>`).join("");
  const linePath = Object.fromEntries(NAMES.map((n) => [n, lines.querySelector(`[data-k="${n}"]`)]));
  // the corners round a picture: a gap from it, legs, and the chamfer the right-hand ones have in the mark
  const GAP = 18, LEG = 96, CH = 30, LINE_W = 5;
  function cornersOf([x, y, w, h], leg = LEG) {
    return {
      tl: [[x - GAP, y + leg], [x - GAP, y - GAP], [x + leg, y - GAP]],
      tr: [[x + w - leg, y - GAP], [x + w + GAP - CH, y - GAP], [x + w + GAP, y - GAP + CH], [x + w + GAP, y + leg]],
      bl: [[x - GAP, y + h - leg], [x - GAP, y + h + GAP], [x + leg, y + h + GAP]],
      br: [[x + w - leg, y + h + GAP], [x + w + GAP - CH, y + h + GAP], [x + w + GAP, y + h + GAP - CH], [x + w + GAP, y + h - leg]],
    };
  }
  const lerpPts = (a, b, k) => a.map((p, i) => [lerp(p[0], b[i][0], k), lerp(p[1], b[i][1], k)]);
  const INK = [74, 124, 255], BONE = [236, 235, 230];
  const tint = (k) => `rgb(${INK.map((c, i) => Math.round(lerp(c, BONE[i], k))).join(",")})`;
  // the stroke the mark is drawn with, on screen: its ink fill is the logo's own width
  const fillW = () => (Math.hypot(...[0, 1].map((i) => logoPx([0, 0])[i] - logoPx([0, MARK.h])[i])) / MARK.h) * MARK.half * 2;
  // the lines at a moment: m unfolds the corners from the mark (0) to the frame (1); s gathers the middle into the Y's
  // point; go carries that point to the frame's middle; flat lays it out as the line a screen dies to
  function fold(rect, { m, s, go, flat, width, opacity, noMiddle = false }) {
    const mk = {};
    for (const [k, pts] of Object.entries(PIECES)) mk[k] = pts.map(logoPx);
    const fr = cornersOf(rect), pts = {};
    for (const k of ["tl", "tr", "bl", "br"]) pts[k] = lerpPts(mk[k], fr[k], m);
    const V = logoPx(VERTEX), [x, y, w, h] = rect, C = [x + w / 2, y + h / 2];
    const shift = [(C[0] - V[0]) * go, (C[1] - V[1]) * go];
    const gather = (ps, to) => ps.map(([px, py]) => [lerp(px, V[0], to) + shift[0], lerp(py, V[1], to) + shift[1]]);
    pts.y = gather(mk.y, 0.86 * s);
    if (flat > 0) pts.y = lerpPts(pts.y, [[C[0] - w / 2, C[1]], C, [C[0] + w / 2, C[1]]], flat);
    pts.slash = gather(mk.slash, s);
    pts.stem = gather(mk.stem, s);
    return { pts, fade: { slash: 1 - s, stem: 1 - s }, width, color: tint(m), opacity, noMiddle };
  }
  // white, the height of a line or of the whole picture, as a screen switches on or off
  const whiteRect = ([x, y, w, h], k) => { const hh = lerp(6, h, k); return [x, y + (h - hh) / 2, w, hh]; };
  const e = (x) => ease.inOut(x);
  function openAt(rect, p) {
    if (p >= 0.75) return { lines: fold(rect, { m: 1, s: 1, go: 1, flat: 1, width: LINE_W, opacity: 1, noMiddle: true }), white: whiteRect(rect, e(span(p, 0.75, OPEN))) };
    return {
      lines: fold(rect, { m: e(span(p, 0.15, 0.6)), s: e(span(p, 0.12, 0.42)), go: e(span(p, 0.3, 0.6)), flat: e(span(p, 0.6, 0.75)), width: lerp(fillW(), LINE_W, e(span(p, 0, 0.15))), opacity: span(p, 0, 0.06) }),
      mark: p < 0.08,
    };
  }
  function closeAt(rect, q, f = 1) {
    q /= f;
    return {
      lines: fold(rect, { m: 1 - e(span(q, 0.3, 0.75)), s: 1 - e(span(q, 0.45, 0.75)), go: 1 - e(span(q, 0.3, 0.6)), flat: 1 - e(span(q, 0.15, 0.3)), width: lerp(LINE_W, fillW(), e(span(q, 0.75, 0.9))), opacity: 1 - span(q, 0.9, CLOSE), noMiddle: q < 0.15 }),
      white: q < 0.15 ? whiteRect(rect, 1 - e(span(q, 0, 0.15))) : null,
      mark: q >= 0.9,
    };
  }
  // the player's place: it steps back to its small place at the start, and grows back to its on-air place at the end
  const playerRect = (t) => {
    const k = t < BK.on ? ease.inOut(span(t, ...BK.shrink)) : 1 - ease.inOut(span(t, ...BK.grow));
    return ONAIR.map((v, i) => Math.round(lerp(v, SMALL[i], k)));
  };
  // what the break shows at a moment: the corners round the player, a fold, a show's frame, or the mark standing
  function stateAt(t) {
    if (t < BK.off) return { corners: playerRect(t), leg: ease.out3(span(t, 0.2, 0.8)) };
    if (t < BK.off + CLOSE * BK.first) return closeAt(SMALL, t - BK.off, BK.first);
    for (const c of Object.values(CARD)) {
      if (t >= c.open && t < c.in) return openAt(c.rect, t - c.open);
      if (t >= c.in && t < c.close) return { corners: c.rect, leg: 1 };
      if (t >= c.close && t < c.close + CLOSE) return closeAt(c.rect, t - c.close);
    }
    if (t >= BK.home && t < BK.on) return openAt(SMALL, t - BK.home);
    if (t >= BK.on) return { corners: playerRect(t), leg: 1, opacity: 1 - span(t, BK.grow[1], BK.grow[1] + 0.4) };
    return { mark: true };
  }
  function linesAt(st) {
    let set = null, look = null;
    if (st.lines) { set = st.lines.pts; look = st.lines; }
    else if (st.corners) {
      set = cornersOf(st.corners, LEG * st.leg);
      look = { width: LINE_W, color: tint(1), opacity: (st.opacity ?? 1) * Math.min(1, st.leg * 3) };
    }
    lines.style.visibility = set && look.opacity > 0.001 ? "visible" : "hidden";
    if (!set) return;
    Object.assign(lines.style, { opacity: String(look.opacity), stroke: look.color, strokeWidth: String(look.width) });
    NAMES.forEach((n) => {
      const p = set[n], el = linePath[n], hide = !p || (look.noMiddle && MIDDLE.has(n));
      el.setAttribute("d", hide ? "" : "M" + p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L"));
      el.style.opacity = look.fade && n in look.fade ? String(look.fade[n]) : "";
    });
  }
  function whiteAt(r) {
    crt.style.visibility = r ? "visible" : "hidden";
    if (r) Object.assign(crt.style, { left: `${r[0].toFixed(1)}px`, top: `${r[1].toFixed(1)}px`, width: `${r[2].toFixed(1)}px`, height: `${r[3].toFixed(1)}px`, borderRadius: "0", opacity: "1" });
  }

  // the player: only its size and place change; it steps back, hides, and comes back the same way
  function playerAt(t) {
    const out = t >= BK.off && t < BK.on;
    tv.classList.toggle("dark", out);
    if (out) return;
    const r = playerRect(t);
    Object.assign(player.style, { transition: "none", left: `${r[0]}px`, top: `${r[1]}px`, width: `${r[2]}px`, height: `${r[3]}px` });
  }

  // a picture cuts in once its frame is open and white, and out as the frame starts to fold
  Object.entries(CARD).forEach(([key, c]) => {
    c.el = $(`#bk-${key}-pic`);
    const [l, tp, w, h] = c.rect;
    Object.assign(c.el.style, { left: `${l}px`, top: `${tp}px`, width: `${w}px`, height: `${h}px`, transform: "none" });
  });
  const cardAt = (c, t) => { c.el.style.visibility = t >= c.in && t < c.out ? "visible" : "hidden"; };
  // his hand writes a name from right to left, the way it is written
  const write = (el, [a, b], t) => { el.style.clipPath = `inset(0 0 0 ${((1 - ease.inOut(span(t, a, b))) * 100).toFixed(2)}%)`; };
  const showing = (el, a, b, t) => el.classList.toggle("on", t >= a && t < b);
  const say = { back: $("#bk-back"), next: $("#bk-next"), la: $("#bk-la"), lb: $("#bk-lb"), promo: $("#bk-promo") };

  // The clips' own player: one YouTube player, moved to each picture's place; only its size and place change, and it
  // plays only while it shows. Opened from disk, YouTube refuses to play (error 153: a file sends no referrer), so the
  // picture flips through YouTube's three stills of the same seconds instead, without sound. Served over http, the
  // show's own five seconds play with their sound.
  const LIVE = location.protocol.startsWith("http");
  const clipEl = () => document.getElementById("bk-clip");
  let yt = null, ytReady = false, clipOn = null;
  const clipLog = (window.vvClipLog = []);
  if (LIVE) {
    window.onYouTubeIframeAPIReady = () => {
      yt = new window.YT.Player("bk-clip", {
        host: "https://www.youtube-nocookie.com", width: 960, height: 540,
        playerVars: { controls: 0, disablekb: 1, rel: 0, playsinline: 1, iv_load_policy: 3, fs: 0 },
        events: {
          onReady: () => { ytReady = true; },
          // for checking by hand: vvClipLog lists the clip player's states (1 plays, 3 buffers) and errors, with times
          onStateChange: (e) => clipLog.push([Math.round(performance.now()), e.data]),
          onError: (e) => clipLog.push([Math.round(performance.now()), `error ${e.data}`]),
        },
      });
    };
    const api = document.createElement("script");
    api.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(api);
  }
  let cued = null;
  function clipOff() {
    if (clipOn && ytReady) yt.pauseVideo();
    clipOn = null;
    const el = clipEl();
    if (el) el.style.visibility = "hidden";
  }
  // returns whether the player shows the clip; if it isn't playing within a second and a half (an ad, a slow
  // network), it hides and the picture stays
  function clipAt(c, t) {
    if (!LIVE || !ytReady || frozen != null) { clipOff(); return false; }
    // while a picture waits for its seconds, its clip is cued in the hidden player (cued only, never playing)
    const soon = Object.values(CARD).find((x) => x.cut && t >= x.open && t < x.clip);
    if (!c && soon && cued !== soon) {
      clipOff();
      const [l, tp, w, h] = soon.rect;
      yt.setSize(w, h);
      Object.assign(clipEl().style, { left: `${l}px`, top: `${tp}px`, width: `${w}px`, height: `${h}px` });
      yt.cueVideoById({ videoId: soon.cut.v, startSeconds: soon.cut.s, endSeconds: soon.cut.s + CLIP_S });
      cued = soon;
      clipLog.push([Math.round(performance.now()), `cue ${soon.cut.v}`]);
    }
    if (!c) { clipOff(); return false; }
    if (!clipOn || clipOn.c !== c) {
      clipOff();
      const [l, tp, w, h] = c.rect;
      yt.setSize(w, h);
      Object.assign(clipEl().style, { left: `${l}px`, top: `${tp}px`, width: `${w}px`, height: `${h}px`, visibility: "visible" });
      const fromCue = cued === c;
      if (fromCue) yt.playVideo(); else yt.loadVideoById({ videoId: c.cut.v, startSeconds: c.cut.s, endSeconds: c.cut.s + CLIP_S });
      cued = null;
      if (sound.muted) yt.mute(); else { yt.unMute(); yt.setVolume(100); }
      clipOn = { c, failed: false };
      clipLog.push([Math.round(performance.now()), `${fromCue ? "play cued" : "load"} ${c.cut.v} at ${c.cut.s}`]);
    }
    if (!clipOn.failed && t - c.clip > 1.5 && yt.getPlayerState() !== 1) {
      yt.pauseVideo(); clipEl().style.visibility = "hidden"; clipOn.failed = true;
      clipLog.push([Math.round(performance.now()), `gave up in state ${yt.getPlayerState()}`]);
    }
    return !clipOn.failed;
  }
  // The music under the break, a little quieter under each show's own five seconds and gone before the show comes back
  function bgmAt(t, under) {
    const want = frozen != null || sound.muted ? 0 : (under ? 0.06 : 0.3) * span(t, 0, 1) * (1 - span(t, BK.home - BEAT, BK.on));
    sound.level(want);
  }

  let breakRun = null, breakNo = 0;
  function startBreak() {
    const nx = after(1), la = after(2), lb = after(3), named = new Set([nx.name, la.name, lb.name]);
    // the week's promo tells of a show this break hasn't named already
    let promo = PROMOS[breakNo++ % PROMOS.length];
    for (let i = 1; named.has(promo.name) && i < PROMOS.length; i++) promo = PROMOS[breakNo++ % PROMOS.length];
    [[CARD.next, nx], [CARD.la, la], [CARD.lb, lb], [CARD.promo, promo]].forEach(([c, x]) => {
      still(c.el, POSTER[x.name]);
      c.poster = c.el.dataset.src = c.el.src;
      c.cut = CLIP[x.name] || null;
    });
    [[say.next, nx], [say.la, la], [say.lb, lb]].forEach(([el, s]) => {
      el.querySelector(".hand").textContent = s.name;
      el.querySelector(".t").textContent = `الساعة ${s.at}`;
      el.querySelector(".c").textContent = `من قناة ${s.from} على يوتيوب`;
    });
    say.promo.querySelector(".k").textContent = promo.kick;
    say.promo.querySelector(".hand").textContent = promo.name;
    say.promo.querySelector(".d").textContent = promo.days;
    say.promo.querySelector(".t").textContent = `الساعة ${promo.at}`;
    say.promo.querySelector(".c").textContent = `من قناة ${promo.from} على يوتيوب`;
    star.style.display = promo.star ? "" : "none";
    $("#ident").classList.remove("word", "out");
    drawLayer.style.opacity = "0";
    breakSet.visible = true;
    floor.visible = true;
    idScene.background = NIGHT;
    fade.style.transition = "none";
    breakRun = { start: performance.now() };
    sound.break(0);
  }

  function breakFrame(t) {
    camAt(t);
    idScene.environmentRotation.set(0, 0.5 + 0.3 * Math.sin(t * 0.35), 0);
    poseMark(t);
    const st = stateAt(t);
    hero.visible = !!st.mark;
    floorAt(t);
    playerAt(t);
    whiteAt(st.white || null);
    linesAt(st);
    fade.style.opacity = String(span(t, BK.on + 0.35, BK.on + 1.15));
    Object.values(CARD).forEach((c) => cardAt(c, t));
    // each show's five seconds, one show at a time, in its picture's place
    const on = Object.values(CARD).find((c) => c.cut && t >= c.clip && t < c.clip + CLIP_S) || null;
    const live = clipAt(on, t);
    Object.values(CARD).forEach((c) => {
      const src = (c === on && !live && stillOf(c.cut, 1 + (Math.floor((t - c.clip) / 1.25) % 3))) || c.poster;
      if (src && c.el.dataset.src !== src) { c.el.dataset.src = src; c.el.src = src; }
      if (c === on && live) c.el.style.visibility = "hidden";
    });
    bgmAt(t, !!on);
    // the words: on the right, the first thing read; the names in his hand, written once the picture is in
    showing(say.back, ...BK.back, t);
    for (const k of ["next", "la", "lb", "promo"]) {
      showing(say[k], ...SAY[k], t);
      write(say[k].querySelector(".hand"), WRITE[k], t);
    }
    showing($("#bk-again"), ...BK.again, t);
    // his star, drawn beside the week's show, above its frame, never on the picture
    star.style.opacity = t >= BK.star[0] && t < SAY.promo[1] ? "1" : "0";
    const pen = String(1 - ease.inOut(span(t, ...BK.star)));
    star.querySelectorAll("path").forEach((p) => { p.style.strokeDashoffset = pen; });
  }
  function endBreak() {
    breakRun = null;
    sound.stop();
    breakSet.visible = false;
    floor.visible = true;
    idScene.background = NIGHT;
    floorU.uOffR.value = -1; floorU.uOnR.value = -1; floorU.uWaveO.value.set(0, 0); floorU.uShadowR.value = 1.25; floorU.uFar.value = 30; floorU.uOffDim.value = 0.28; floorU.uCells.value = 4.2;
    fade.style.transition = ""; fade.style.opacity = "";
    tv.classList.remove("dark");
    player.removeAttribute("style");
    crt.style.visibility = "hidden";
    lines.style.visibility = "hidden";
    clipOff();
    cued = null;
    Object.values(CARD).forEach((c) => { c.el.style.visibility = "hidden"; });
    document.querySelectorAll("#bk .on").forEach((el) => el.classList.remove("on"));
    hero.visible = true;
    hero.scale.set(UNIT, -UNIT, UNIT);
  }

  // a star the way a child's sticker has it, drawn round its outline by hand: a little uneven, ending past where it began
  function starPath(seed) {
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const pts = Array.from({ length: 10 }, (_, k) => {
      const a = ((-90 + k * 36 + (rnd() - 0.5) * 6) * Math.PI) / 180, r = (k % 2 ? 9 : 21) * (1 + (rnd() - 0.5) * 0.12);
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
    const end = [pts[0][0] + (pts[1][0] - pts[0][0]) * 0.3, pts[0][1] + (pts[1][1] - pts[0][1]) * 0.3];
    return "M" + [...pts, pts[0], end].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L");
  }
  star.innerHTML = `<path pathLength="1" stroke-dasharray="1 1" d="${starPath(11)}"/>`;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  // ---------------------------------------------------------------- the channel's running order
  const ORDER = ["onair", "break", "onair2", "next", "credits", "ident", "signal"];
  const LENGTH = { onair: 6000, break: BK.ms, onair2: 4500, next: 6500, credits: 7000, signal: 2700 };
  let step = 0, showIx = 0, timer = 0, playing = true, sceneStart = 0, lastIdent = null, frozen = null;
  const name = $("#now .name"), line = $("#now .line"), day = $("#clock .day"), time = $("#clock .time"), pic = $("#pic");
  const show = () => SHOWS[showIx % SHOWS.length];
  const after = (n) => SHOWS[(showIx + n) % SHOWS.length];

  function enter(i) {
    clearTimeout(timer);
    frozen = null;
    sound.stop();
    if (breakRun) endBreak();
    step = i;
    const key = ORDER[i], scene = key === "onair2" ? "onair" : key, s = show(), next = after(1);
    tv.dataset.scene = scene;
    tv.classList.remove("tuned");
    sceneStart = performance.now();
    day.textContent = "الاثنين";
    document.querySelectorAll("#remote [data-go]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.go === scene)));
    if (scene !== "signal") still(pic, s.yt);

    if (scene === "onair") { name.textContent = s.name; line.textContent = `${s.ep}، من قناة ${s.from} على يوتيوب`; time.textContent = plus(s.at, key === "onair" ? 6 : 17); }
    if (scene === "break") startBreak();
    if (scene === "next") { still($("#nextpic"), POSTER[next.name]); name.innerHTML = `<span class="next">التالي:</span> ${esc(next.name)}`; line.textContent = `الساعة ${next.at}`; time.textContent = plus(s.end, -1); }
    if (scene === "credits") {
      name.textContent = s.name; line.textContent = `${s.ep}، من قناة ${s.from} على يوتيوب`; time.textContent = s.end;
      still($("#nextcard .bigpic"), POSTER[next.name]);
      $("#nextcard .n").textContent = next.name;
      $("#nextcard .e").textContent = `${next.ep}، الساعة ${next.at}`;
      $("#nextcard .then").innerHTML = [after(2), after(3)].map((x) => `<span><img alt="" src="${small(POSTER[x.name])}"><span><b>${esc(x.name)}</b><em>${x.at}</em></span></span>`).join("");
    }
    if (scene === "ident") {
      lastIdent = pickIdent(lastIdent);
      const ms = startIdent(lastIdent);
      if (playing) timer = setTimeout(() => enter(ORDER.indexOf("signal")), ms);
      return;
    }
    identRun = null;
    if (scene === "signal") {
      showIx = (showIx + 1) % SHOWS.length;
      const n = show();
      name.textContent = n.name; line.textContent = `${n.ep}، من قناة ${n.from} على يوتيوب`; time.textContent = n.at;
      still(pic, n.yt);
      setTimeout(() => tv.classList.add("tuned"), 1500);
    }
    if (playing) timer = setTimeout(() => enter((i + 1) % ORDER.length), LENGTH[key]);
  }
  function go(scene) { enter(ORDER.indexOf(scene)); }

  // ---------------------------------------------------------------- the clock of frames
  const count = $("#count");
  let frameNo = 0, countN = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const t = now / 1000;
    frameNo++;
    if (frameNo % 2 === 0 && tv.dataset.scene !== "ident" && tv.dataset.scene !== "break") {
      bugMark.rotation.set(0, 0.42 * Math.sin(t * 0.55), 0);
      bugScene.environmentRotation.set(0, 0.6 * Math.sin(t * 0.21) + (t % 9 < 1.2 ? ease.inOut((t % 9) / 1.2) * 1.4 : 0), 0);
      bugR.render(bugScene, bugCam);
    }
    if (breakRun) {
      breakFrame(frozen ?? (now - breakRun.start) / 1000);
      floorU.uTime.value = t;
      floorU.uCam.value.copy(cam.position);
      idR.render(idScene, cam);
    }
    if (identRun) {
      const it = frozen ?? (now - identRun.start) / 1000;
      const state = IDENTS[identRun.name].frame(it);
      floorU.uTime.value = t;
      floorU.uCam.value.copy(cam.position);
      floorU.uShadow.value.set(hero.position.x, hero.position.z + 0.05);
      const id = $("#ident");
      id.classList.toggle("word", state.word);
      id.classList.toggle("out", state.out);
      idR.render(idScene, cam);
    }
    if (tv.dataset.scene === "signal" && !tv.classList.contains("tuned") && frameNo % 2 === 0) drawSnow();
    if (tv.dataset.scene === "next") {
      if (!countN) {
        count.textContent = "0".repeat(400);
        countN = Math.floor((count.clientWidth / count.scrollWidth) * 400);
      }
      const N = countN, k = Math.round(N * clamp01((now - sceneStart) / LENGTH.next));
      count.innerHTML = `<span class="on">${"1".repeat(k)}</span><span class="off">${"0".repeat(N - k)}</span>`;
    }
  }

  // ---------------------------------------------------------------- the remote, for looking at the mockup
  const remote = $("#remote");
  let idle = 0;
  const wake = () => { remote.classList.remove("hide"); clearTimeout(idle); idle = setTimeout(() => remote.classList.add("hide"), 2600); };
  addEventListener("mousemove", wake);
  const FONTS = ["Baloo Bhaijaan 2", "Readex Pro", "Noto Naskh Arabic"];
  let fontIx = 0;
  function nextFont() {
    fontIx = (fontIx + 1) % FONTS.length;
    document.documentElement.style.setProperty("--ar", `"${FONTS[fontIx]}"`);
    $("#font span").textContent = FONTS[fontIx];
  }
  remote.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "font") { nextFont(); return; }
    if (b.id === "sound") { toggleSound(); return; }
    if (b.id === "loop") { playing = !playing; b.setAttribute("aria-pressed", String(playing)); enter(step); return; }
    go(b.dataset.go);
  });
  addEventListener("keydown", (e) => {
    const scenes = ["onair", "break", "next", "credits", "ident", "signal"];
    if (e.key >= "1" && e.key <= "6") go(scenes[Number(e.key) - 1]);
    if (e.key === " ") { e.preventDefault(); $("#loop").click(); }
    if (e.key === "i" || e.key === "I") go("ident");
    if (e.key === "f" || e.key === "F") nextFont();
    if (e.key === "s" || e.key === "S") toggleSound();
    wake();
  });
  // a browser keeps sound off until a key or a click; the channel itself asks for one when it switches on
  function toggleSound() {
    sound.mute(!sound.muted);
    $("#sound").setAttribute("aria-pressed", String(!sound.muted));
  }
  // the first key wakes the sound; a break already running joins its music and cues at the second it has reached
  const join = () => {
    if (frozen == null && breakRun && !sound.playing()) sound.break((performance.now() - breakRun.start) / 1000);
  };
  sound.onRun = join;
  const unlock = () => { if (sound.wake()) join(); };
  addEventListener("pointerdown", unlock, true);
  addEventListener("keydown", unlock, true);
  // for checking a frame by hand: vvSeek("break", 14.8) holds the break at 14.8 s; vvSeek() lets it run again
  window.vvSeek = (scene, s) => {
    if (scene == null) { frozen = null; return; }
    playing = false;
    $("#loop").setAttribute("aria-pressed", "false");
    go(scene);
    frozen = s;
    sound.stop();
  };
  // the break's times, for checking it from outside
  window.vvBreak = { BEAT, BAR, BK, CARD, SAY, WRITE, MUSIC, sound };

  // ---------------------------------------------------------------- on air
  addEventListener("resize", fit);
  fit();
  Promise.all([
    document.fonts.load('500 112px "Funnel Sans"'), document.fonts.load('800 64px "Baloo Bhaijaan 2"'),
    document.fonts.load('600 24px "Baloo Bhaijaan 2"'), document.fonts.load('600 76px "Funnel Display"'), document.fonts.load('700 124px "Aref Ruqaa"'),
  ]).catch(() => {}).then(() => document.fonts.ready).then(() => {
    drawGlyphs();
    [...SHOWS, ...PROMOS].forEach((x) => { new Image().src = thumb(POSTER[x.name]); });
    Object.values(CLIP).forEach((cut) => [1, 2, 3].forEach((n) => { const u = stillOf(cut, n); if (u) new Image().src = u; }));
    breakSet.visible = true;
    idR.compile(idScene, cam);
    breakSet.visible = false;
    enter(0);
    wake();
    requestAnimationFrame(frame);
  });
})();
