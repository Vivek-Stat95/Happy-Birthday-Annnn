(() => {
  'use strict';

  // --- DOM elements ---
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');
  const controlsEl = document.getElementById('controls');
  const btnReplay = document.getElementById('btn-replay');
  const btnSave = document.getElementById('btn-save');
  const btnSound = document.getElementById('btn-sound');
  const iconSound = document.getElementById('icon-sound');

  const SOUND_ON_PATH = 'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z';
  const SOUND_OFF_PATH = 'M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z';

  // --- Utilities ---
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smootherstep = (x) => {
    const t = clamp(x, 0, 1);
    return t * t * t * (t * (t * 6 - 15) + 10);
  };

  function makeRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // --- Single-stroke 4x6 drone font ---
  const GLYPH_O = [[1, 0], [3, 0], [4, 1], [4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0]];
  const GLYPH_P = [[0, 6], [0, 0], [3, 0], [4, 1], [4, 2], [3, 3], [0, 3]];
  const FONT_GLYPHS = {
    A: [[[0, 6], [2, 0], [4, 6]], [[0.7, 4], [3.3, 4]]],
    B: [GLYPH_P, [[3, 3], [4, 4], [4, 5], [3, 6], [0, 6]]],
    C: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5]]],
    D: [[[0, 0], [0, 6], [2.5, 6], [4, 4.5], [4, 1.5], [2.5, 0], [0, 0]]],
    E: [[[4, 0], [0, 0], [0, 6], [4, 6]], [[0, 3], [3, 3]]],
    F: [[[4, 0], [0, 0], [0, 6]], [[0, 3], [3, 3]]],
    G: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 3.5], [2.5, 3.5]]],
    H: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]],
    I: [[[1, 0], [3, 0]], [[2, 0], [2, 6]], [[1, 6], [3, 6]]],
    J: [[[4, 0], [4, 5], [3, 6], [1, 6], [0, 5]]],
    K: [[[0, 0], [0, 6]], [[4, 0], [0, 3.5]], [[1.3, 2.6], [4, 6]]],
    L: [[[0, 0], [0, 6], [4, 6]]],
    M: [[[0, 6], [0, 0], [2, 3], [4, 0], [4, 6]]],
    N: [[[0, 6], [0, 0], [4, 6], [4, 0]]],
    O: [GLYPH_O],
    P: [GLYPH_P],
    Q: [GLYPH_O, [[2.5, 4.5], [4, 6]]],
    R: [GLYPH_P, [[2, 3], [4, 6]]],
    S: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 2], [1, 3], [3, 3], [4, 4], [4, 5], [3, 6], [1, 6], [0, 5]]],
    T: [[[0, 0], [4, 0]], [[2, 0], [2, 6]]],
    U: [[[0, 0], [0, 5], [1, 6], [3, 6], [4, 5], [4, 0]]],
    V: [[[0, 0], [2, 6], [4, 0]]],
    W: [[[0, 0], [1, 6], [2, 3], [3, 6], [4, 0]]],
    X: [[[0, 0], [4, 6]], [[4, 0], [0, 6]]],
    Y: [[[0, 0], [2, 3], [4, 0]], [[2, 3], [2, 6]]],
    Z: [[[0, 0], [4, 0], [0, 6], [4, 6]]],
    0: [GLYPH_O],
    1: [[[1, 1], [2, 0], [2, 6]], [[1, 6], [3, 6]]],
    2: [[[0, 1], [1, 0], [3, 0], [4, 1], [4, 2], [0, 6], [4, 6]]],
    3: [[[0, 1], [1, 0], [3, 0], [4, 1], [4, 2], [3, 3], [1.5, 3]], [[3, 3], [4, 4], [4, 5], [3, 6], [1, 6], [0, 5]]],
    4: [[[3, 6], [3, 0], [0, 4], [4, 4]]],
    5: [[[4, 0], [0, 0], [0, 3], [3, 3], [4, 4], [4, 5], [3, 6], [0, 6]]],
    6: [[[4, 0.5], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]]],
    7: [[[0, 0], [4, 0], [1.5, 6]]],
    8: [[[1, 3], [0, 2], [0, 1], [1, 0], [3, 0], [4, 1], [4, 2], [3, 3], [1, 3], [0, 4], [0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [3, 3]]],
    9: [[[4, 3], [1, 3], [0, 2], [0, 1], [1, 0], [3, 0], [4, 1], [4, 5], [3, 6], [1, 6]]],
    '-': [[[1, 3], [3, 3]]],
    '!': [[[2, 0], [2, 4.2]], [[2, 6], [2, 6]]],
    '.': [[[2, 6], [2, 6]]],
    '\u2665': [[[2, 6], [0, 3], [0, 1], [1, 0], [2, 1], [3, 0], [4, 1], [4, 3], [2, 6]]],
  };

  // --- Application state ---
  const STORAGE_SOUND = 'droneShowSound';
  const DEFAULT_MESSAGE = 'HAPPY BIRTHDAY ANSHI';
  const LOOP_SECONDS = 27;
  const FIREWORK_PALETTES = [[0, 30], [45, 55], [120, 160], [190, 210], [280, 320], [330, 350]];

  const currentMessage = DEFAULT_MESSAGE;

  let W = 0;
  let H = 0;
  let dpr = 1;
  let horizon = 0;

  let skylineCanvas = document.createElement('canvas');
  let skylineCtx = skylineCanvas.getContext('2d');

  let layout = null;
  let drones = [];
  let droneRadius = 2.0;

  // Animation timers
  let showT = 0;
  let totalElapsed = 0;
  let lastTimestamp = 0;
  let burstTriggeredThisCycle = false;

  // Fireworks
  let rockets = [];
  let sparks = [];
  let flashes = [];
  let nextRocketTimer = 0.6;

  // UI auto-hide timer
  let hideUiTimer = null;

  // --- Web Audio API Synthesizer for Fireworks ---
  let audioCtx = null;
  let masterGain = null;
  let noiseBuffer = null;
  let soundWanted = localStorage.getItem(STORAGE_SOUND) === '1';

  function updateSoundIcon() {
    const active = soundWanted && audioCtx && audioCtx.state === 'running';
    iconSound.querySelector('path').setAttribute('d', active ? SOUND_ON_PATH : SOUND_OFF_PATH);
  }

  function ensureAudioReady() {
    if (!soundWanted) return false;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;

    if (!audioCtx) {
      audioCtx = new AudioCtor();
      const compressor = audioCtx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.ratio.value = 6;

      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.7;

      masterGain.connect(compressor);
      compressor.connect(audioCtx.destination);

      const length = audioCtx.sampleRate * 2;
      noiseBuffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
      const ch = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        ch[i] = Math.random() * 2 - 1;
      }
    }

    if (audioCtx.state === 'suspended') {
      audioCtx.resume().then(updateSoundIcon).catch(() => {});
    } else {
      updateSoundIcon();
    }
    return audioCtx.state === 'running';
  }

  function makePanner(x) {
    const pan = clamp((x / Math.max(1, W)) * 2 - 1, -1, 1);
    if (audioCtx.createStereoPanner) {
      const p = audioCtx.createStereoPanner();
      p.pan.value = pan;
      p.connect(masterGain);
      return p;
    }
    return masterGain;
  }

  function playLaunchSound(x, dur) {
    if (!ensureAudioReady()) return;
    const now = audioCtx.currentTime;
    const out = makePanner(x);

    if (Math.random() < 0.55) {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(700 + Math.random() * 300, now);
      osc.frequency.exponentialRampToValueAtTime(1800 + Math.random() * 900, now + dur);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.035, now + 0.05);
      g.gain.setValueAtTime(0.035, Math.max(now + 0.06, now + dur - 0.1));
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    const src = audioCtx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    const bp = audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.0;
    bp.frequency.setValueAtTime(2500, now);
    bp.frequency.exponentialRampToValueAtTime(5000, now + dur);

    const hg = audioCtx.createGain();
    hg.gain.setValueAtTime(0.0001, now);
    hg.gain.linearRampToValueAtTime(0.05, now + 0.04);
    hg.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(hg);
    hg.connect(out);
    src.start(now, Math.random() * 1.5);
    src.stop(now + dur + 0.02);
  }

  function toggleSound() {
    if (soundWanted && (!audioCtx || audioCtx.state !== 'running')) {
      ensureAudioReady();
      updateSoundIcon();
      return;
    }
    soundWanted = !soundWanted;
    localStorage.setItem(STORAGE_SOUND, soundWanted ? '1' : '0');
    if (soundWanted) {
      ensureAudioReady();
    } else if (audioCtx && audioCtx.state === 'running') {
      audioCtx.suspend().then(updateSoundIcon).catch(() => {});
    }
    updateSoundIcon();
  }

  // --- 1. Pre-render skyline ---
  function buildSkyline() {
    horizon = H * 0.965;
    skylineCanvas.width = Math.max(1, Math.round(W * dpr));
    skylineCanvas.height = Math.max(1, Math.round(H * dpr));
    skylineCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    skylineCtx.clearRect(0, 0, W, H);

    // Faint city glow behind buildings
    const glowGrad = skylineCtx.createLinearGradient(0, H * 0.80, 0, horizon);
    glowGrad.addColorStop(0, 'rgba(70, 35, 90, 0)');
    glowGrad.addColorStop(1, 'rgba(90, 45, 80, 0.45)');
    skylineCtx.fillStyle = glowGrad;
    skylineCtx.fillRect(0, H * 0.80, W, horizon - H * 0.80);

    const rng = makeRng(42197 + Math.round(W));
    const widthScale = clamp(W / 1100, 0.45, 1);
    const maxHeightFactor = W > H ? 0.10 : 0.07;

    let x = 0;
    while (x < W) {
      const bw = (18 + rng() * 55) * widthScale;
      const r = rng();
      const bh = H * (0.03 + r * r * maxHeightFactor);
      const by = horizon - bh;

      skylineCtx.fillStyle = '#030306';
      skylineCtx.fillRect(x, by, bw + 0.5, bh + 1);

      if (rng() < 0.12) {
        const ah = H * 0.025;
        skylineCtx.fillRect(x + bw * 0.5 - 1, by - ah, 2, ah + 1);
      }

      for (let wy = by + 4; wy < horizon - 4; wy += 7) {
        for (let wx = x + 3; wx < x + bw - 4; wx += 6) {
          if (rng() < 0.06) {
            const g = Math.round(190 + rng() * 50);
            const a = (0.25 + rng() * 0.35).toFixed(2);
            skylineCtx.fillStyle = `rgba(255, ${g}, 120, ${a})`;
            skylineCtx.fillRect(wx, wy, 2, 2);
          }
        }
      }

      x += bw;
    }

    skylineCtx.fillStyle = '#000000';
    skylineCtx.fillRect(0, horizon, W, H - horizon + 2);
  }

  // --- Split text cleanly into balanced lines ---
  function splitLines(msg) {
    const clean = (msg || DEFAULT_MESSAGE).trim().toUpperCase().replace(/\s+/g, ' ');
    if (!clean) return ['HAPPY', 'BIRTHDAY', 'ANSHI'];
    const words = clean.split(' ');
    if (words.length <= 3) return words;

    // Group longer phrases into up to 3 balanced lines
    const lines = [];
    const targetPerLine = Math.ceil(clean.length / 3);
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (!cur) {
        cur = w;
      } else if (cur.length + 1 + w.length <= targetPerLine + 2 && lines.length < 2) {
        cur += ' ' + w;
      } else {
        lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  // --- Build drones for "HAPPY BIRTHDAY ANSHI" + sphere + launch ---
  function buildShow() {
    drones = [];
    if (W <= 0 || H <= 0) {
      layout = null;
      return;
    }

    const lines = splitLines(currentMessage);
    const lineUnits = lines.map((line) => {
      const chars = Array.from(line);
      let tot = 0;
      for (let i = 0; i < chars.length; i++) {
        tot += (FONT_GLYPHS[chars[i]] ? 4 : 2.2) + (i < chars.length - 1 ? 1.6 : 0);
      }
      return Math.max(4, tot);
    });
    const maxUnits = Math.max(...lineUnits);

    // Fit lines nicely inside the upper/middle night sky above the skyline
    const availW = W * 0.84;
    const availH = horizon * 0.68;
    const nLines = lines.length;
    const lineGapUnits = 3.6;
    const totalHeightUnits = nLines * 6 + (nLines - 1) * lineGapUnits;

    const unit = Math.min(availW / maxUnits, availH / totalHeightUnits, Math.min(W, H) * 0.032);
    const lineH = 6 * unit;
    const lineGap = lineGapUnits * unit;
    const totalBlockH = nLines * lineH + (nLines - 1) * lineGap;
    const maxWidthPx = maxUnits * unit;

    const startTop = Math.max(H * 0.09, (horizon * 0.86 - totalBlockH) * 0.5);
    const centerX = W * 0.5;
    const centerY = startTop + totalBlockH * 0.5;

    layout = {
      left: centerX - maxWidthPx * 0.5,
      top: startTop,
      width: maxWidthPx,
      height: totalBlockH,
      globeCx: centerX,
      globeCy: centerY,
      globeR: 0.36 * Math.min(W * 0.92, horizon * 0.82),
    };

    // Sample strokes densely so both the sphere and the text look rich and crisp
    const stepUnits = 0.42;
    const stepPx = stepUnits * unit;
    const minDist = 0.68 * stepPx;
    const minDist2 = minDist * minDist;
    droneRadius = clamp(unit * 0.145, 1.5, 3.2);

    const lineColors = [
      [255, 212, 138], // Warm gold for "HAPPY"
      [255, 170, 198], // Soft celebratory rose for "BIRTHDAY"
      [255, 224, 152], // Bright champagne gold for "ANSHI"
    ];

    for (let lIdx = 0; lIdx < lines.length; lIdx++) {
      const line = lines[lIdx];
      const chars = Array.from(line);
      const lineW = lineUnits[lIdx] * unit;
      let cursorX = centerX - lineW * 0.5;
      const lineY = startTop + lIdx * (lineH + lineGap);

      const [colR, colG, colB] = lineColors[lIdx % lineColors.length];
      const ir = Math.round(colR + (255 - colR) * 0.72);
      const ig = Math.round(colG + (255 - colG) * 0.72);
      const ib = Math.round(colB + (255 - colB) * 0.72);
      const outerCss = `rgb(${colR},${colG},${colB})`;
      const innerCss = `rgb(${ir},${ig},${ib})`;

      const placedInLine = [];
      const pushPt = (sx, sy) => {
        for (let i = 0; i < placedInLine.length; i++) {
          const dx = placedInLine[i].x - sx;
          const dy = placedInLine[i].y - sy;
          if (dx * dx + dy * dy < minDist2) return;
        }
        placedInLine.push({ x: sx, y: sy });
        drones.push({
          tx: sx,
          ty: sy,
          outerCss,
          innerCss,
          phase: Math.random() * Math.PI * 2,
          burstFactor: 1.18 + Math.random() * 0.42,
        });
      };

      for (let cIdx = 0; cIdx < chars.length; cIdx++) {
        const ch = chars[cIdx];
        const strokes = FONT_GLYPHS[ch];
        const adv = strokes ? 4 : 2.2;

        if (strokes) {
          for (let s = 0; s < strokes.length; s++) {
            const pts = strokes[s];
            if (pts.length === 2 && pts[0][0] === pts[1][0] && pts[0][1] === pts[1][1]) {
              pushPt(cursorX + pts[0][0] * unit, lineY + pts[0][1] * unit);
              continue;
            }
            let polyLen = 0;
            const segLens = [];
            for (let i = 1; i < pts.length; i++) {
              const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
              segLens.push(l);
              polyLen += l;
            }
            const steps = Math.max(1, Math.round(polyLen / stepUnits));
            for (let k = 0; k <= steps; k++) {
              const targetD = (k / steps) * polyLen;
              let acc = 0;
              let ux = pts[0][0];
              let uy = pts[0][1];
              for (let i = 0; i < segLens.length; i++) {
                const sl = segLens[i];
                if (acc + sl >= targetD || i === segLens.length - 1) {
                  const frac = sl > 1e-6 ? clamp((targetD - acc) / sl, 0, 1) : 0;
                  ux = lerp(pts[i][0], pts[i + 1][0], frac);
                  uy = lerp(pts[i][1], pts[i + 1][1], frac);
                  break;
                }
                acc += sl;
              }
              pushPt(cursorX + ux * unit, lineY + uy * unit);
            }
          }
        }
        cursorX += (adv + 1.6) * unit;
      }
    }

    // Assign launch spots (10 rows behind skyline) & Fibonacci sphere coordinates
    const N = drones.length;
    if (!N) return;

    const byX = drones.map((_, i) => i).sort((a, b) => drones[a].tx - drones[b].tx);
    const cols = Math.max(1, Math.ceil(N / 10));
    for (let rank = 0; rank < N; rank++) {
      const d = drones[byX[rank]];
      const col = Math.floor(rank / 10);
      const row = rank % 10;
      d.lx = 0.06 * W + (cols > 1 ? col / (cols - 1) : 0.5) * 0.88 * W;
      d.ly = 0.975 * H + row * 0.0016 * H;
      d.stagger = Math.random() * 0.22;
    }

    const spherePts = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const gy = -1 + (2 * (i + 0.5)) / N;
      const r = Math.sqrt(Math.max(0, 1 - gy * gy));
      const theta = i * goldenAngle;
      spherePts.push({
        gx: Math.cos(theta) * r,
        gy,
        gz: Math.sin(theta) * r,
      });
    }

    // Pair picture positions with sphere positions by y-bands sorted by x
    const byY = drones.map((_, i) => i).sort((a, b) => drones[a].ty - drones[b].ty);
    const numBands = Math.max(1, Math.round(Math.sqrt(N) / 1.4));
    for (let b = 0; b < numBands; b++) {
      const start = Math.floor((b * N) / numBands);
      const end = Math.floor(((b + 1) * N) / numBands);
      const droneSlice = byY.slice(start, end).sort((a, b2) => drones[a].tx - drones[b2].tx);
      const sphereSlice = spherePts.slice(start, end).sort((a, b2) => a.gx - b2.gx);
      for (let j = 0; j < droneSlice.length; j++) {
        const d = drones[droneSlice[j]];
        const spPt = sphereSlice[j];
        d.gx = spPt.gx;
        d.gy = spPt.gy;
        d.gz = spPt.gz;
      }
    }
  }

  // --- Fireworks ---
  function pickFireworkTarget() {
    const pad = 0.08 * Math.min(W, H);
    const hasBox = layout !== null;
    const boxL = hasBox ? layout.left - pad : W * 0.2;
    const boxR = hasBox ? layout.left + layout.width + pad : W * 0.8;
    const boxT = hasBox ? layout.top - pad : H * 0.2;
    const boxB = hasBox ? layout.top + layout.height + pad : H * 0.7;

    let tx = W * 0.1;
    let ty = horizon * 0.25;
    for (let attempt = 0; attempt < 30; attempt++) {
      const cx = W * (0.04 + Math.random() * 0.92);
      const cy = horizon * (0.08 + Math.random() * 0.72);
      if (cx < boxL || cx > boxR || cy < boxT || cy > boxB) {
        tx = cx;
        ty = cy;
        break;
      }
      tx = cx;
      ty = cy;
    }
    return { tx, ty };
  }

  function hslToRgb(h, s, l) {
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const hp = h / 60;
    const x = c * (1 - Math.abs((hp % 2) - 1));
    let r = 0, g = 0, b = 0;
    if (hp < 1) { r = c; g = x; }
    else if (hp < 2) { r = x; g = c; }
    else if (hp < 3) { g = c; b = x; }
    else if (hp < 4) { g = x; b = c; }
    else if (hp < 5) { r = x; b = c; }
    else { r = c; b = x; }
    const m = l - c / 2;
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
  }

  function createBurstAt(x, y, silent, targetListSparks, targetListFlashes) {
    const count = 110 + Math.floor(Math.random() * 81);
    const baseSpeed = Math.min(W, H) * (0.20 + Math.random() * 0.12);
    const roll = Math.random();
    const isRing = roll < 0.30;
    const isWillow = !isRing && roll < 0.48;

    let colorStr = '';
    let drag = 1.1;
    let maxLifeBase = 1.3 + Math.random() * 0.9;

    if (isWillow) {
      colorStr = '255,200,120';
      drag = 1.6;
      maxLifeBase = 2.6 + Math.random() * 1.0;
    } else {
      const range = FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
      const h = range[0] + Math.random() * (range[1] - range[0]);
      const [r, g, b] = hslToRgb(h, 1.0, 0.64);
      colorStr = `${r},${g},${b}`;
    }

    const tilt = (Math.random() - 0.5) * 0.5;
    for (let i = 0; i < count; i++) {
      let vx, vy;
      if (isRing) {
        const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.04;
        vx = Math.cos(ang) * baseSpeed;
        vy = Math.sin(ang) * baseSpeed * (0.7 + 0.3 * Math.cos(tilt));
      } else {
        const ang = Math.random() * Math.PI * 2;
        const spd = baseSpeed * (0.25 + 0.75 * Math.sqrt(Math.random()));
        vx = Math.cos(ang) * spd;
        vy = Math.sin(ang) * spd;
      }

      targetListSparks.push({
        x,
        y,
        vx,
        vy,
        life: 0,
        maxLife: maxLifeBase * (0.85 + Math.random() * 0.3),
        drag,
        colorStr,
      });
    }

    targetListFlashes.push({
      x,
      y,
      age: 0,
      colorStr,
    });
  }

  function launchRocket() {
    const { tx, ty } = pickFireworkTarget();
    const sx = clamp(tx + (Math.random() - 0.5) * W * 0.12, W * 0.04, W * 0.96);
    const sy = horizon;
    const dur = 0.9 + Math.random() * 0.6;
    rockets.push({
      sx,
      sy,
      tx,
      ty,
      x: sx,
      y: sy,
      px: sx,
      py: sy,
      age: 0,
      dur,
    });
    playLaunchSound(sx, dur);
  }

  function stepFireworks(dt, activeT) {
    // Trigger an extra celebratory burst when the sphere bursts into the message
    if (activeT >= 4.8 && activeT < 5.4 && !burstTriggeredThisCycle && layout) {
      burstTriggeredThisCycle = true;
      createBurstAt(layout.globeCx, layout.globeCy, false, sparks, flashes);
    } else if (activeT < 4.5) {
      burstTriggeredThisCycle = false;
    }

    nextRocketTimer -= dt;
    if (nextRocketTimer <= 0) {
      launchRocket();
      const inReveal = activeT >= 6 && activeT <= 20;
      if (inReveal && Math.random() < 0.28) {
        launchRocket();
      }
      nextRocketTimer = inReveal
        ? 0.3 + Math.random() * 0.5
        : 0.9 + Math.random() * 1.3;
    }

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.age += dt;
      const p = clamp(r.age / r.dur, 0, 1);
      const ease = 1 - (1 - p) * (1 - p);
      r.px = r.x;
      r.py = r.y;
      r.x = lerp(r.sx, r.tx, ease);
      r.y = lerp(r.sy, r.ty, ease);
      if (p >= 1) {
        createBurstAt(r.tx, r.ty, false, sparks, flashes);
        rockets.splice(i, 1);
      }
    }

    stepParticles(dt, sparks, flashes);
  }

  function stepParticles(dt, sparkList, flashList) {
    const grav = H * 0.09;
    for (let i = sparkList.length - 1; i >= 0; i--) {
      const s = sparkList[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        sparkList.splice(i, 1);
        continue;
      }
      const damp = Math.exp(-s.drag * dt);
      s.vx *= damp;
      s.vy = s.vy * damp + grav * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }

    for (let i = flashList.length - 1; i >= 0; i--) {
      flashList[i].age += dt;
      if (flashList[i].age >= 0.6) {
        flashList.splice(i, 1);
      }
    }
  }

  function drawFireworks(rocketList, sparkList, flashList) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const flashRadius = 0.32 * Math.min(W, H);
    for (let i = 0; i < flashList.length; i++) {
      const f = flashList[i];
      const a = 0.22 * Math.max(0, 1 - f.age / 0.6);
      if (a <= 0.002) continue;
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, flashRadius);
      g.addColorStop(0, `rgba(${f.colorStr}, ${a.toFixed(3)})`);
      g.addColorStop(1, `rgba(${f.colorStr}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, flashRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255, 220, 180, 0.8)';
    for (let i = 0; i < rocketList.length; i++) {
      const r = rocketList[i];
      ctx.beginPath();
      ctx.moveTo(r.px, r.py);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();
    }

    ctx.lineWidth = 1.8;
    for (let i = 0; i < sparkList.length; i++) {
      const s = sparkList[i];
      const frac = s.life / s.maxLife;
      let alpha = Math.pow(Math.max(0, 1 - frac), 1.5);
      if (frac > 0.6) {
        alpha *= 0.6 + 0.4 * Math.sin(40 * s.life);
      }
      if (alpha <= 0.005) continue;
      ctx.strokeStyle = `rgba(${s.colorStr}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(s.x - s.vx * 0.07, s.y - s.vy * 0.07);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
    }

    ctx.restore();
  }

  // --- Drawing the drones ---
  function drawDroneDot(x, y, alpha, outerCss, innerCss) {
    if (alpha <= 0.005) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = outerCss;
    ctx.beginPath();
    ctx.arc(x, y, droneRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = innerCss;
    ctx.beginPath();
    ctx.arc(x, y, droneRadius * 0.58, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawDrones(t, clockT) {
    if (!layout || !drones.length) return;

    const globeAngle =
      2 * Math.PI * (smootherstep(clamp((t - 1.5) / 6.5, 0, 1)) + smootherstep(clamp((t - 19.6) / 6.5, 0, 1)));
    const cosA = Math.cos(globeAngle);
    const sinA = Math.sin(globeAngle);

    // Subtle gentle float while holding the birthday message
    const floatPhase = Math.sin((2 * Math.PI * clockT) / 4.8);
    const floatScale = 1 + 0.007 * floatPhase;
    const floatLift = -0.004 * layout.height * floatPhase;

    const fadeOut = t >= 26.0 ? 1 - smootherstep((t - 26.0) / 1.0) : 1.0;

    ctx.save();
    for (let i = 0; i < drones.length; i++) {
      const d = drones[i];

      const ptx = layout.globeCx + (d.tx - layout.globeCx) * floatScale;
      const pty = layout.globeCy + (d.ty - layout.globeCy) * floatScale + floatLift;

      // Globe projection
      const rx = d.gx * cosA + d.gz * sinA;
      const rz = -d.gx * sinA + d.gz * cosA;
      const persp = 1 / (1.6 - rz * 0.5);
      const glX = layout.globeCx + rx * layout.globeR * 1.25 * persp;
      const glY = layout.globeCy + d.gy * layout.globeR * 1.25 * persp;
      const glAlpha = 0.35 + 0.65 * (rz + 1) * 0.5;

      let x = d.lx;
      let y = d.ly;
      let alpha = 0;

      if (t < 1.2) {
        alpha = 0.5 * smootherstep((t - d.stagger * 2.5) / 0.5);
      } else if (t < 4.0) {
        const q = smootherstep(((t - 1.2) / 2.8 - d.stagger) / (1 - d.stagger));
        x = lerp(d.lx, glX, q);
        y = lerp(d.ly, glY, q);
        alpha = lerp(0.5, glAlpha, q);
      } else if (t < 4.8) {
        x = glX;
        y = glY;
        alpha = glAlpha;
      } else if (t < 8.3) {
        // Sphere bursts outward smoothly and flies into "HAPPY BIRTHDAY ANSHI"
        const q = smootherstep(((t - 4.8) / 3.5 - d.stagger) / (1 - d.stagger));
        const burstArc = Math.sin(Math.PI * q) * 0.35;
        const burstX = layout.globeCx + (glX - layout.globeCx) * d.burstFactor;
        const burstY = layout.globeCy + (glY - layout.globeCy) * d.burstFactor;
        x = lerp(glX, ptx, q) + (burstX - glX) * burstArc;
        y = lerp(glY, pty, q) + (burstY - glY) * burstArc;
        alpha = lerp(glAlpha, 1.0, q);
      } else if (t < 19.3) {
        x = ptx;
        y = pty;
        alpha = 0.88 + 0.12 * Math.sin(clockT * 2.6 + d.phase);
      } else if (t < 22.8) {
        const q = smootherstep(((t - 19.3) / 3.5 - d.stagger) / (1 - d.stagger));
        x = lerp(ptx, glX, q);
        y = lerp(pty, glY, q);
        alpha = lerp(1.0, glAlpha, q);
      } else {
        const q = smootherstep(((t - 22.8) / 3.4 - d.stagger) / (1 - d.stagger));
        x = lerp(glX, d.lx, q);
        y = lerp(glY, d.ly, q);
        alpha = lerp(glAlpha, 0.5, q);
      }

      alpha *= fadeOut;
      drawDroneDot(x, y, alpha, d.outerCss, d.innerCss);
    }
    ctx.restore();
  }

  // --- Frame rendering ---
  function drawSky() {
    const grad = ctx.createLinearGradient(0, 0, 0, horizon);
    grad.addColorStop(0, '#010207');
    grad.addColorStop(1, '#0a0b1a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  function renderFrame(t, clockT) {
    drawSky();
    drawFireworks(rockets, sparks, flashes);
    drawDrones(t, clockT);
    ctx.drawImage(skylineCanvas, 0, 0, W, H);
  }

  function tick(now) {
    if (!lastTimestamp) lastTimestamp = now;
    const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
    lastTimestamp = now;

    totalElapsed += dt;
    showT = (showT + dt) % LOOP_SECONDS;

    stepFireworks(dt, showT);
    renderFrame(showT, totalElapsed);
    requestAnimationFrame(tick);
  }

  // --- Save snapshot ---
  function saveSnapshot() {
    if (!layout || !drones.length) return;

    const snapSparks = [];
    const snapFlashes = [];
    const cx = W * 0.5;
    const cy = layout.top + layout.height * 0.5;
    const pad = 0.08 * Math.min(W, H);
    const rx = Math.max(layout.width * 0.5 + pad * 1.2, Math.min(W * 0.42, layout.width * 0.65 + 60));
    const ry = Math.max(layout.height * 0.5 + pad, Math.min(horizon * 0.40, layout.height * 0.65 + 50));

    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 - Math.PI / 6;
      const bx = clamp(cx + Math.cos(ang) * rx, W * 0.06, W * 0.94);
      const by = clamp(cy + Math.sin(ang) * ry, horizon * 0.09, horizon * 0.80);
      createBurstAt(bx, by, true, snapSparks, snapFlashes);
    }

    for (let s = 0; s < 34; s++) {
      stepParticles(0.016, snapSparks, snapFlashes);
    }

    drawSky();
    drawFireworks([], snapSparks, snapFlashes);
    drawDrones(14, 14);
    ctx.drawImage(skylineCanvas, 0, 0, W, H);

    const slug = (currentMessage || 'happy-birthday-anshi')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'drone-show';
    const filename = `${slug}-drone-show.png`;

    const link = document.createElement('a');
    link.download = filename;
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    renderFrame(showT, totalElapsed);
  }

  // --- UI handlers ---
  function resetHideUiTimer() {
    controlsEl.classList.remove('faded');
    if (hideUiTimer) clearTimeout(hideUiTimer);
    hideUiTimer = setTimeout(() => {
      controlsEl.classList.add('faded');
    }, 2800);
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildSkyline();
    buildShow();
  }

  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', resetHideUiTimer, { passive: true });
  window.addEventListener('touchstart', resetHideUiTimer, { passive: true });
  window.addEventListener('pointerdown', (e) => {
    resetHideUiTimer();
    if (e.target && e.target.closest && e.target.closest('#btn-sound')) return;
    if (soundWanted && (!audioCtx || audioCtx.state === 'suspended')) {
      ensureAudioReady();
    }
  });

  canvas.addEventListener('click', () => {
    showT = 4.8;
  });

  btnReplay.addEventListener('click', () => {
    showT = 0;
  });
  btnSave.addEventListener('click', saveSnapshot);
  btnSound.addEventListener('click', toggleSound);

  window.addEventListener('keydown', (e) => {
    if (soundWanted && (!audioCtx || audioCtx.state === 'suspended')) {
      ensureAudioReady();
    }
    const key = e.key.toLowerCase();
    if (key === 'r') showT = 0;
    else if (key === 's') { e.preventDefault(); saveSnapshot(); }
    else if (key === 'm') toggleSound();
  });

  // --- Boot ---
  resize();
  updateSoundIcon();
  resetHideUiTimer();
  requestAnimationFrame(tick);
})();
