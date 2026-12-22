// =====================================================
// IMAGE TO SOUND + GENERATIVE AMBIENT SYNTHESIZER
// A spatial soundscape generated from the drawing
// p5.js 1.x / 2.x  –  sound via the Web Audio API
// (p5.sound is no longer needed, but may stay loaded)
// =====================================================

const DEFAULT_COLORS = [
  "#ff6e7d", "#ffc45a", "#fa8c46",
  "#be96ff", "#f5f5eb", "#1e325a",
  "#55c9b5", "#ff9ed2", "#8bc5ff",
  "#d5e36b", "#ed7950", "#aaaaaa"
];

let bgPicker;
let formSlider;
let drawingStarted = false;
let circleSlider;
let speedSlider;
let spacingSlider;
let spreadSlider;
let volumeSlider;
let intervalSlider;
let reverbSlider;
let glideSlider;

let paletteContainer;
let colorPickers = [];
let selectedColors = [];

let statusLabel;
let endlessCheckbox;
let steerCheckbox;
let steerSlider;
let pitchSelect;

// CURSOR STEERING
let cursorTarget = null;  // cursor position over the canvas, or null

// ENDLESS DRAWING
let fadeSlider;
let trail = [];         // every finished circle: its points, colour and time
const TRAIL_MAX = 2500; // safety limit of visible circles (performance)
const FADE_TIME = 2;    // seconds a circle takes to fade out
let videoButton;

// VIDEO RECORDING
let recorder = null;      // MediaRecorder while a video is being recorded
let recordedChunks = [];
let recordStart = 0;
let recordAutoStop = false; // stop by itself when the piece has faded out

let BG = [0, 0, 0];
let N = 220;
let formCount = 4;
let speed = 40;

const SEG = 120;

let pg;
let forms = [];


// =====================================================
// SOUND MOODS
// Each colour is its own instrument with its own character:
//
//   EMBER  warm, close, pulsing       – sawtooth pad with tremolo
//   LIGHT  bright, crystalline        – bells with overtones
//   DEEP   dark, slow, breathing      – bass pad with sub-octave
//   DREAM  floating, shimmering       – choir with vibrato & filter sweep
//   MIST   airy, noisy, distant       – filtered noise, almost all reverb
//
// All scales use the same set of notes (D major / B minor),
// so all forms fit together. Values = semitones above D.
//
// partials: oscillators of one voice (ratio = multiple of the pitch)
// sustain:  level kept after the swell (0 = rings out)
// glide:    factor for the "Glide" slider
// dry/reverb: direct share / reverb share
// spread:   random scatter in the stereo field
// tempo:    factor for the "Time between sounds" slider
// =====================================================

const ROOT = 146.83; // D3

const MOODS = {

  ember: {
    name: "Ember",
    scale: [0, 4, 7, 9, 12, 14, 16],
    octave: 0,
    partials: [
      { wave: "sawtooth", ratio: 1, gain: 0.3, detune: -9 },
      { wave: "sawtooth", ratio: 1, gain: 0.3, detune: 9 },
      { wave: "square", ratio: 0.5, gain: 0.1, detune: 0 }
    ],
    noise: 0,
    cutoff: 1100,
    q: 2.5,
    filterLfo: { rate: 0.08, depth: 0.4 },
    tremolo: { rate: 2.4, depth: 0.45 },   // clear pulsing
    vibrato: null,
    attack: 0.7,
    sustain: 0.75,
    release: 3,
    glide: 0.4,
    dry: 0.9,
    reverb: 0.3,                           // close and dry
    spread: 0,
    tempo: 0.9,
    amp: 1.3
  },

  light: {
    name: "Light",
    scale: [0, 4, 7, 11, 14, 16, 19],
    octave: 1,
    partials: [
      { wave: "sine", ratio: 1, gain: 0.5, detune: 0 },
      { wave: "sine", ratio: 2.76, gain: 0.18, detune: 0 },  // bell overtone
      { wave: "sine", ratio: 5.4, gain: 0.07, detune: 0 },
      { wave: "triangle", ratio: 2, gain: 0.1, detune: 3 }
    ],
    noise: 0,
    cutoff: 7000,
    q: 0.5,
    filterLfo: null,
    tremolo: null,
    vibrato: null,
    attack: 0.01,                          // instant strike
    sustain: 0.04,                         // rings out like a bell
    release: 4,
    glide: 0,                              // jumps, never glides
    dry: 0.7,
    reverb: 0.6,
    spread: 0.6,
    tempo: 0.4,                            // many small sparks
    amp: 0.9
  },

  deep: {
    name: "Deep",
    scale: [-3, 0, 2, 4, 7, 9],
    octave: -1,
    partials: [
      { wave: "sine", ratio: 1, gain: 0.55, detune: 0 },
      { wave: "sine", ratio: 0.5, gain: 0.4, detune: 0 },     // sub-octave
      { wave: "triangle", ratio: 2, gain: 0.15, detune: 4 }   // audible on laptops
    ],
    noise: 0,
    cutoff: 450,
    q: 0.7,
    filterLfo: { rate: 0.03, depth: 0.4 },
    tremolo: { rate: 0.12, depth: 0.3 },   // slow breathing
    vibrato: null,
    attack: 5,
    sustain: 0.9,
    release: 10,
    glide: 1.5,
    dry: 0.5,
    reverb: 0.75,
    spread: 0,
    tempo: 2.2,                            // very slow
    amp: 1.0
  },

  dream: {
    name: "Dream",
    scale: [2, 7, 9, 12, 14, 16, 21],
    octave: 0,
    partials: [
      { wave: "sawtooth", ratio: 1, gain: 0.22, detune: -16 },
      { wave: "sawtooth", ratio: 1, gain: 0.22, detune: 0 },
      { wave: "sawtooth", ratio: 1, gain: 0.22, detune: 16 },
      { wave: "sine", ratio: 2, gain: 0.12, detune: 0 }
    ],
    noise: 0,
    cutoff: 1400,
    q: 9,                                  // singing resonant filter
    filterLfo: { rate: 0.12, depth: 0.75 },// clear sweep
    tremolo: null,
    vibrato: { rate: 5, depth: 14 },       // floating vibrato (cents)
    attack: 2.5,
    sustain: 0.6,
    release: 7,
    glide: 2.2,                            // big pitch swoops
    dry: 0.2,
    reverb: 1.0,
    spread: 0.8,
    tempo: 1.3,
    amp: 1.1
  },

  mist: {
    name: "Mist",
    scale: [0, 7, 12, 19],
    octave: 0,
    partials: [
      { wave: "sine", ratio: 1, gain: 0.2, detune: 0 },
      { wave: "sine", ratio: 1.5, gain: 0.08, detune: 0 }
    ],
    noise: 1.0,                            // coloured noise
    cutoff: 2500,
    q: 0.3,
    filterLfo: { rate: 0.05, depth: 0.3 },
    tremolo: { rate: 0.3, depth: 0.35 },
    vibrato: null,
    attack: 7,
    sustain: 1,
    release: 14,
    glide: 3,
    dry: 0.1,                              // almost all reverb: distant
    reverb: 1.0,
    spread: 0.4,
    tempo: 3.5,
    amp: 2.2
  }
};


// Pitch of a scale step in a mood
function freqFor(mood, deg) {
  const len = mood.scale.length;
  const semi =
    mood.scale[deg % len] +
    12 * floor(deg / len) +
    12 * mood.octave;
  return ROOT * pow(2, semi / 12);
}


// SOUND
let audio = null;     // master chain (context, reverb, echo, analyser)
let session = null;   // currently playing composition (voices, sequences)

let soundPlaying = false;
let tailUntil = 0;    // reverb tail keeps sounding until then


// =====================================================
// SETUP
// =====================================================

function setup() {
  const cnv = createCanvas(windowWidth, windowHeight);

  // Track the cursor only while it is over the canvas
  // (not over the control panel)
  const el = cnv.elt;
  el.addEventListener("mousemove", e => {
    cursorTarget = { x: e.offsetX, y: e.offsetY };
  });
  el.addEventListener("mouseleave", () => {
    cursorTarget = null;
  });
  el.addEventListener("touchmove", e => {
    const r = el.getBoundingClientRect();
    const t = e.touches[0];
    cursorTarget = { x: t.clientX - r.left, y: t.clientY - r.top };
  }, { passive: true });
  el.addEventListener("touchend", () => {
    cursorTarget = null;
  });
  pixelDensity(min(2, displayDensity()));

  createInterface();
  newDrawing();
}


// =====================================================
// INTERFACE
// =====================================================

function createInterface() {
  bgPicker = select("#bg-picker");
  formSlider = select("#form-slider");
  circleSlider = select("#circle-slider");
  speedSlider = select("#speed-slider");
  spacingSlider = select("#spacing-slider");
  spreadSlider = select("#spread-slider");
  volumeSlider = select("#volume-slider");
  intervalSlider = select("#interval-slider");
  reverbSlider = select("#reverb-slider");
  glideSlider = select("#glide-slider");
  fadeSlider = select("#fade-slider");
  steerSlider = select("#steer-slider");
  pitchSelect = select("#pitch-select");
  endlessCheckbox = select("#endless-checkbox");
  steerCheckbox = select("#steer-checkbox");
  paletteContainer = select("#palette-container");
  statusLabel = select("#status-label");
  videoButton = select("#video-button");

  const formLabel = select("#form-label");
  const circleLabel = select("#circle-label");
  const spacingLabel = select("#spacing-label");
  const spreadLabel = select("#spread-label");
  const fadeLabel = select("#fade-label");
  const intervalLabel = select("#interval-label");
  const reverbLabel = select("#reverb-label");
  const glideLabel = select("#glide-label");

  formSlider.input(() => formLabel.html(formSlider.value() + " forms"));
  formSlider.changed(updatePalette);
  circleSlider.input(() => circleLabel.html(circleSlider.value() + " circles"));
  spacingSlider.input(() => spacingLabel.html((spacingSlider.value() / 10).toFixed(1) + "×"));
  spreadSlider.input(() => spreadLabel.html((spreadSlider.value() / 10).toFixed(1) + "×"));
  fadeSlider.input(() => fadeLabel.html(fadeSlider.value() + " s"));
  intervalSlider.input(() => intervalLabel.html(intervalSlider.value() + " ms"));
  reverbSlider.input(() => reverbLabel.html(reverbSlider.value() + " s"));
  glideSlider.input(() => glideLabel.html((glideSlider.value() / 10).toFixed(1) + " s"));

  endlessCheckbox.changed(() => {
    statusLabel.html(
      endlessOn()
        ? "Endless drawing on – the forms keep drawing, old circles fade away"
        : "Endless drawing off – circles stay, the drawing stops at its end"
    );
    if (endlessOn() && drawingStarted) loop();
  });

  steerCheckbox.changed(() => {
    statusLabel.html(
      steerOn()
        ? "Cursor steering on – move the mouse over the drawing"
        : "Cursor steering off"
    );
  });

  pitchSelect.changed(() => {
    statusLabel.html("High notes at: " + pitchSelect.value());
  });

  volumeSlider.input(() => {
    if (audio) {
      audio.master.gain.setTargetAtTime(
        masterLevel(),
        audio.ctx.currentTime,
        0.1
      );
    }
  });

  reverbSlider.changed(() => {
    if (audio) buildImpulse();
  });

  select("#play-button").mousePressed(startLiveSound);
  select("#stop-button").mousePressed(stopDrawing);
  select("#export-png-button").mousePressed(exportDrawing);
  videoButton.mousePressed(toggleLiveVideo);

  updatePalette();
}


// =====================================================
// INDIVIDUAL COLOURS
// =====================================================

function readPalette() {
  for (let i = 0; i < colorPickers.length; i++) {
    selectedColors[i] = colorPickers[i].value();
  }
}


function updatePalette() {

  readPalette();

  formCount = formSlider.value();

  paletteContainer.html("");
  colorPickers = [];

  for (let i = 0; i < formCount; i++) {

    let row = createDiv();
    row.parent(paletteContainer);
    row.addClass("palette-item");

    let label = createDiv("");
    label.parent(row);
    label.addClass("palette-name");

    let picker = createColorPicker(
      selectedColors[i] ||
      DEFAULT_COLORS[i % DEFAULT_COLORS.length]
    );

    picker.parent(row);
  picker.addClass("palette-color");

    // Label shows the sound mood of the chosen colour
    const refreshLabel = () => {
      const mood = moodForColor(colorToRGB(picker.value()));
      label.html("FORM " + (i + 1) + "<br>" + mood.name);
    };

    refreshLabel();
    picker.input(refreshLabel);

    colorPickers.push(picker);
  }
}


// =====================================================
// DRAWING
// =====================================================

function paintBackground(g) {
  g.background(BG[0], BG[1], BG[2]);
}


function makeForm(S, ink, cx, cy, scale, spread = 1) {
  return {
    ink,
    cx, cy,
    turns: random([1, 2, 2, 3]),
    a0: random(0.12, 0.2) * S * scale * spread,
    a1: random(0.05, 0.12) * S * scale * spread,
    r0: random(0.2, 0.28) * S * scale,
    r1: random(0.12, 0.2) * S * scale,
    sq: random(0.75, 1),
    rot: random(TWO_PI),
    drift: random(0.02, 0.06) * S * scale * spread,
    driftDir: random(TWO_PI),
    wob: random(0.02, 0.08),
    wobF: floor(random(2, 6)),
    dir: random([1, -1]),
    idx: 0,
    seg: 0
  };
}


// New random forms around the centre, one per ink colour
function makeForms(inks) {

  const S = min(width, height);
  const base = random(TWO_PI);
  const count = inks.length;
  const result = [];

  for (let i = 0; i < count; i++) {

    const a = base +
      (i * TWO_PI) / count +
      random(-0.4, 0.4);

    // FORM SPACING slider: 0.5× – 3× the distance from the centre
    const spacing = spacingSlider ? spacingSlider.value() / 10 : 1;
    const spread = spreadSlider ? spreadSlider.value() / 10 : 1;

    const d = random(0.08, 0.17) * S * spacing;

    result.push(
      makeForm(
        S,
        inks[i],
        // keep the centre of each form on the canvas
        constrain(width / 2 + cos(a) * d, width * 0.1, width * 0.9),
        constrain(height / 2 + sin(a) * d, height * 0.1, height * 0.9),
        random(0.65, 0.95),
        spread
      )
    );
  }

  return result;
}


function endlessOn() {
  return endlessCheckbox && endlessCheckbox.checked();
}


// Endless mode: redraw the canvas from the trail every frame.
// Each circle stays fully visible for FADE AFTER seconds, then fades
// out over FADE_TIME seconds and is removed – the oldest go first.
function renderTrail() {

  const now = millis() / 1000;
  const life = fadeSlider.value();

  // Remove circles that have faded out completely
  while (trail.length > 0 && now - trail[0].t0 > life + FADE_TIME) {
    trail.shift();
  }

  // Safety limit: very fast drawing would create too many circles
  while (trail.length > TRAIL_MAX) trail.shift();

  paintBackground(pg);

  const ctx = pg.drawingContext;
  ctx.lineWidth = 0.8;

  for (const c of trail) {

    const age = now - c.t0;
    const fade = age < life ? 1 : 1 - (age - life) / FADE_TIME;
    if (fade <= 0) continue;

    ctx.strokeStyle =
      "rgba(" + c.ink[0] + "," + c.ink[1] + "," + c.ink[2] + "," +
      (140 / 255) * fade + ")";

    const p = c.pts;
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    for (let k = 2; k < p.length; k += 2) ctx.lineTo(p[k], p[k + 1]);
    ctx.stroke();
  }

  // The circles being drawn right now, up to the pen
  for (const f of forms) {

    if (!f.curC || f.seg === 0) continue;

    ctx.strokeStyle =
      "rgba(" + f.ink[0] + "," + f.ink[1] + "," + f.ink[2] + "," +
      (140 / 255) + ")";

    ctx.beginPath();
    const [x0, y0] = penPoint(f, f.curC, 0);
    ctx.moveTo(x0, y0);
    for (let s = 1; s <= f.seg; s++) {
      const [x, y] = penPoint(f, f.curC, s);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}


// Store a finished circle as points (every 2nd segment is enough)
function addToTrail(f, c) {

  const pts = new Float32Array((SEG / 2 + 1) * 2);
  let k = 0;

  for (let s = 0; s <= SEG; s += 2) {
    const [x, y] = penPoint(f, c, s);
    pts[k++] = x;
    pts[k++] = y;
  }

  trail.push({ pts, ink: f.ink, t0: millis() / 1000 });
}


function steerOn() {
  return steerCheckbox && steerCheckbox.checked();
}


// All forms move together toward the cursor, keeping their
// distances to each other (FORM SPACING stays visible).
// Only the circles still to come follow – drawn lines stay put.
function steerTowardCursor() {

  if (!steerOn() || !cursorTarget) return;

  const active = forms.filter(f => !done(f));
  if (active.length === 0) return;

  // Centre of the group
  let gx = 0, gy = 0;
  for (const f of active) {
    gx += f.cx;
    gy += f.cy;
  }
  gx /= active.length;
  gy /= active.length;

  // STEERING STRENGTH 1–10 -> 0.4 % – 4 % of the way per frame
  const k = steerSlider.value() * 0.004;

  const dx = (cursorTarget.x - gx) * k;
  const dy = (cursorTarget.y - gy) * k;

  for (const f of active) {
    f.cx = constrain(f.cx + dx, 0, width);
    f.cy = constrain(f.cy + dy, 0, height);
  }
}


function newDrawing() {

  stopPixelSound();
  drawingStarted = false;

  if (pg) pg.remove();

  N = circleSlider.value();
  formCount = formSlider.value();

  BG = colorToRGB(bgPicker.value());

  readPalette();

  pg = createGraphics(width, height);
  pg.pixelDensity(pixelDensity());

  paintBackground(pg);
  background(BG[0], BG[1], BG[2]);

  const inks = [];
  for (let i = 0; i < formCount; i++) {
    inks.push(colorToRGB(colorPickers[i].value()));
  }

  forms = makeForms(inks);
  trail = [];

  statusLabel.html("Ready to play");
  noLoop();
}


function circleAt(f, i) {

  const t = i / N;

  // Beyond the last circle (endless mode) the spiral swings back:
  // inward 0 -> 1, outward 1 -> 2, inward again … while it keeps turning
  const p = t % 2;
  const tp = p <= 1 ? p : 2 - p;

  const e = tp * tp * (3 - 2 * tp);

  const th = f.dir * t * f.turns * TWO_PI;

  const a = lerp(f.a0, f.a1, e);

  const r = lerp(f.r0, f.r1, e) *
    (1 + f.wob * sin(t * f.wobF * TWO_PI));

  const ox = f.cx +
    cos(f.driftDir) * f.drift * (e - 0.5);

  const oy = f.cy +
    sin(f.driftDir) * f.drift * (e - 0.5);

  return {
    x: ox + cos(th) * a,
    y: oy + sin(th) * a,
    r,
    start: th
  };
}


function penPoint(f, c, s) {

  const ang = c.start + f.dir * (s / SEG) * TWO_PI;

  const px = cos(ang) * c.r;
  const py = sin(ang) * c.r * f.sq;

  return [
    c.x + px * cos(f.rot) - py * sin(f.rot),
    c.y + px * sin(f.rot) + py * cos(f.rot)
  ];
}


function done(f) {
  // In endless mode a form never finishes
  return !endlessOn() && f.idx >= N;
}


function advance(steps) {

  pg.strokeWeight(0.8);

  for (const f of forms) {

    pg.stroke(
      f.ink[0],
      f.ink[1],
      f.ink[2],
      140
    );

    for (let k = 0; k < steps && !done(f); k++) {

      // The circle's position is fixed when it starts, so circles
      // stay closed even while the cursor steers the form
      if (f.seg === 0 || !f.curC) f.curC = circleAt(f, f.idx);
      const c = f.curC;

      // In endless mode the canvas is redrawn from the trail instead
      if (!endlessOn()) {
        const [x0, y0] = penPoint(f, c, f.seg);
        const [x1, y1] = penPoint(f, c, f.seg + 1);
        pg.line(x0, y0, x1, y1);
      }

      f.seg++;

      if (f.seg >= SEG) {
        addToTrail(f, c);

        f.seg = 0;
        f.idx++;

        // Live mode: the circle just finished may sound
        onCircleComplete(f, f.idx - 1);
      }
    }
  }
}


function finishDrawing() {

  advance(Infinity);

  image(pg, 0, 0, width, height);

  statusLabel.html("Drawing finished – ready for sound");

  redraw();
}


// =====================================================
// COLOUR ANALYSIS
// =====================================================

function colorToRGB(value) {
  const c = color(value);
  return [red(c), green(c), blue(c)];
}


// Compute the RGB hue
function rgbToHue(r, g, b) {

  r /= 255;
  g /= 255;
  b /= 255;

  const maxVal = Math.max(r, g, b);
  const minVal = Math.min(r, g, b);
  const delta = maxVal - minVal;

  if (delta === 0) return 0;

  let h;

  if (maxVal === r) {
    h = 60 * (((g - b) / delta) % 6);
  } else if (maxVal === g) {
    h = 60 * ((b - r) / delta + 2);
  } else {
    h = 60 * ((r - g) / delta + 4);
  }

  return (h + 360) % 360;
}


function saturationOf(r, g, b) {
  const maxVal = Math.max(r, g, b);
  const minVal = Math.min(r, g, b);
  return maxVal === 0 ? 0 : (maxVal - minVal) / maxVal;
}


// Colour -> musical mood
function moodForColor(rgb) {

  const [r, g, b] = rgb;
  const sat = saturationOf(r, g, b);
  const hueDeg = rgbToHue(r, g, b);

  if (sat < 0.18) return MOODS.mist;

  if (hueDeg < 50 || hueDeg >= 340) return MOODS.ember;
  if (hueDeg < 150) return MOODS.light;
  if (hueDeg < 255) return MOODS.deep;

  return MOODS.dream;
}


// =====================================================
// PIXEL SONIFICATION
// Each form becomes its own voice.
// Its circles are sampled one after another:
//   vertical position    -> pitch in the colour's scale
//   horizontal position  -> stereo position
//   line density (pixels) -> volume + filter brightness
//   circle radius        -> length of swell and pause
// =====================================================

// Works with p5.js 1.x (array) and 2.x (array or p5.Color)
function readPixel(x, y) {
  const p = pg.get(x, y);
  if (p && typeof p[0] === "number") return p;
  return [red(p), green(p), blue(p)];
}


// HIGH NOTES AT: direction in which the pitch rises.
// x = right, y = down (screen coordinates). "centre" and
// "edges" use the distance from the middle of the canvas.
const PITCH_DIRECTIONS = {
  "top": [0, -1],
  "top-right": [1, -1],
  "right": [1, 0],
  "bottom-right": [1, 1],
  "bottom": [0, 1],
  "bottom-left": [-1, 1],
  "left": [-1, 0],
  "top-left": [-1, -1],
  "centre": "centre",
  "edges": "edges"
};


// A point on the canvas -> 0 (lowest note) … 1 (highest note)
function pitchPosition(x, y) {

  const choice = pitchSelect ? pitchSelect.value() : "top";
  const dir = PITCH_DIRECTIONS[choice] || PITCH_DIRECTIONS.top;

  // -0.5 … 0.5 across the canvas
  const u = constrain(x / width, 0, 1) - 0.5;
  const v = constrain(y / height, 0, 1) - 0.5;

  if (dir === "centre" || dir === "edges") {
    const d = Math.sqrt(u * u + v * v) / Math.SQRT1_2; // 0 middle … 1 corner
    return constrain(dir === "centre" ? 1 - d : d, 0, 1);
  }

  const [dx, dy] = dir;
  const proj = u * dx + v * dy;
  return constrain(proj / (Math.abs(dx) + Math.abs(dy)) + 0.5, 0, 1);
}


// Turn a single circle into a sound
function noteFromCircle(f, c, mood) {

  const len = mood.scale.length;

  const rMin = Math.min(f.r0, f.r1) * 0.9;
  const rMax = Math.max(f.r0, f.r1) * 1.1;

  // Sample pixels along the circle
  let tr = 0, tg = 0, tb = 0, n = 0;

  for (let j = 0; j < 8; j++) {

    const [px, py] = penPoint(f, c, (j * SEG) / 8);

    const x = constrain(round(px), 0, width - 1);
    const y = constrain(round(py), 0, height - 1);

    const p = readPixel(x, y);

    tr += p[0];
    tg += p[1];
    tb += p[2];
    n++;
  }

  const r = tr / n;
  const g = tg / n;
  const b = tb / n;

  const contrast = dist(r, g, b, BG[0], BG[1], BG[2]);
  const density = constrain(contrast / 90, 0, 1);

  // Rests: empty spots and occasional "breathing"
  if (density < 0.04 || random() < 0.12) {
    return { rest: true };
  }

  // Pitch from the vertical position (top = high), over 2 octaves
  // Position on the canvas -> 0 (lowest) … 1 (highest),
  // depending on the HIGH NOTES AT setting
  const pitchPos = pitchPosition(c.x, c.y);
  const deg = min(floor(pitchPos * len * 2), len * 2 - 1);

  const freq = freqFor(mood, deg);

  const mixedSat = saturationOf(r, g, b);

  const sizeMul = constrain(
    map(c.r, rMin, rMax, 0.7, 1.5),
    0.7, 1.5
  );

  return {
    rest: false,
    freq,
    amp: mood.amp * map(density, 0, 1, 0.45, 1),
    pan: map(c.x, 0, width, -0.85, 0.85),
    bright: map(density, 0, 1, 0.6, 1.7) * (1 + 0.3 * mixedSat),
    sizeMul,
    c
  };
}


// Finished drawing: selected circles of a form as a note sequence
function buildLayerSequence(f, mood) {

  const seq = [];
  const count = constrain(floor(N / 7), 18, 56);

  for (let k = 0; k < count; k++) {
    const i = floor(k * (N - 1) / (count - 1));
    seq.push(noteFromCircle(f, circleAt(f, i), mood));
  }

  return seq;
}


// =====================================================
// SOUND ENGINE (Web Audio)
// =====================================================

// Continue automation smoothly from the current value
function masterLevel() {
  return (volumeSlider.value() / 100) * 1.6;
}


function holdParam(param, t) {
  if (param.cancelAndHoldAtTime) {
    param.cancelAndHoldAtTime(t);
  } else {
    const v = param.value;
    param.cancelScheduledValues(t);
    param.setValueAtTime(v, t);
  }
}


function initAudio() {

  if (audio) return;

  let ctx;

  // If p5.sound is loaded, share its audio context
  if (typeof getAudioContext === "function") {
    ctx = getAudioContext();
    if (typeof userStartAudio === "function") userStartAudio();
  } else {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
  }

  console.log("Audio context:", ctx.state, ctx.sampleRate + " Hz");

  // Master -> compressor -> analyser -> output
  const master = ctx.createGain();
  master.gain.value = masterLevel();

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.knee.value = 20;
  comp.ratio.value = 4;
  comp.attack.value = 0.05;
  comp.release.value = 0.8;

  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.85;

  master.connect(comp);
  comp.connect(analyser);
  analyser.connect(ctx.destination);

  // Dry signal
  const dry = ctx.createGain();
  dry.gain.value = 0.5;
  dry.connect(master);

  // Long reverb: pre-delay -> convolution reverb
  const reverbIn = ctx.createGain();

  const preDelay = ctx.createDelay(1);
  preDelay.delayTime.value = 0.045;

  const convolver = ctx.createConvolver();

  const wet = ctx.createGain();
  wet.gain.value = 0.95;

  reverbIn.connect(preDelay);
  preDelay.connect(convolver);
  convolver.connect(wet);
  wet.connect(master);

  // Dark echo that feeds into the reverb
  const echoSend = ctx.createGain();
  echoSend.gain.value = 0.35;

  const echo = ctx.createDelay(4);
  echo.delayTime.value = 0.75;

  const echoTone = ctx.createBiquadFilter();
  echoTone.type = "lowpass";
  echoTone.frequency.value = 1800;

  const echoFb = ctx.createGain();
  echoFb.gain.value = 0.4;

  const echoOut = ctx.createGain();
  echoOut.gain.value = 0.2;

  reverbIn.connect(echoSend);
  echoSend.connect(echo);
  echo.connect(echoTone);
  echoTone.connect(echoFb);
  echoFb.connect(echo);
  echoTone.connect(convolver);
  echoTone.connect(echoOut);
  echoOut.connect(master);

  audio = {
    ctx,
    master,
    analyser,
    freqData: new Uint8Array(analyser.frequencyBinCount),
    dry,
    reverbIn,
    convolver,
    noiseBuf: makeNoiseBuffer(ctx)
  };

  buildImpulse();
}


function makeNoiseBuffer(ctx) {
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}


// Synthetic reverb: noise that decays slowly,
// with highs fading faster -> a soft, dark room
function buildImpulse() {

  const ctx = audio.ctx;
  const seconds = reverbSlider.value();
  const rate = ctx.sampleRate;
  const length = floor(rate * seconds);

  const buffer = ctx.createBuffer(2, length, rate);

  for (let ch = 0; ch < 2; ch++) {

    const data = buffer.getChannelData(ch);
    let lp = 0;

    for (let i = 0; i < length; i++) {

      const t = i / length;
      const nz = Math.random() * 2 - 1;

      // Highs fade over time
      const k = 0.9 - 0.78 * t;
      lp += k * (nz - lp);

      const fadeIn = Math.min(1, i / (rate * 0.05));
      const decay = Math.pow(1 - t, 2.6);

      data[i] = lp * decay * fadeIn * 0.6;
    }
  }

  audio.convolver.buffer = buffer;
}


// One voice built from its mood's recipe:
// oscillators (+ noise) -> lowpass (with LFO) -> tremolo
// -> envelope -> panner -> dry + reverb
function createVoice(mood, send) {

  const ctx = audio.ctx;
  const now = ctx.currentTime;

  const stoppables = [];

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = mood.cutoff;
  lowpass.Q.value = mood.q;

  // Vibrato: an LFO slightly detunes all oscillators
  let vibGain = null;

  if (mood.vibrato) {
    const vib = ctx.createOscillator();
    vib.frequency.value = mood.vibrato.rate * random(0.85, 1.15);
    vibGain = ctx.createGain();
    vibGain.gain.value = mood.vibrato.depth;
    vib.connect(vibGain);
    vib.start(now);
    stoppables.push(vib);
  }

  // Tonal partials
  const tonal = [];

  for (const pt of mood.partials) {

    const osc = ctx.createOscillator();
    osc.type = pt.wave;
    osc.frequency.value = ROOT * pt.ratio;
    osc.detune.value = pt.detune;

    const g = ctx.createGain();
    g.gain.value = pt.gain;

    osc.connect(g);
    g.connect(lowpass);

    if (vibGain) vibGain.connect(osc.detune);

    osc.start(now);
    stoppables.push(osc);
    tonal.push({ osc, ratio: pt.ratio });
  }

  // Noise filtered around the pitch
  let noiseBP = null;

  if (mood.noise > 0) {

    const src = ctx.createBufferSource();
    src.buffer = audio.noiseBuf;
    src.loop = true;

    noiseBP = ctx.createBiquadFilter();
    noiseBP.type = "bandpass";
    noiseBP.frequency.value = ROOT * 2;
    noiseBP.Q.value = 18;

    const ng = ctx.createGain();
    ng.gain.value = mood.noise * 2.5; // bandpass removes a lot of level

    src.connect(noiseBP);
    noiseBP.connect(ng);
    ng.connect(lowpass);

    src.start(now);
    stoppables.push(src);
  }

  // Slow movement of the tone colour
  if (mood.filterLfo) {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = mood.filterLfo.rate * random(0.7, 1.3);
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = mood.cutoff * mood.filterLfo.depth;
    lfo.connect(lfoGain);
    lfoGain.connect(lowpass.frequency);
    lfo.start(now);
    stoppables.push(lfo);
  }

  // Tremolo: pulsing volume
  const trem = ctx.createGain();
  trem.gain.value = 1;

  if (mood.tremolo) {
    trem.gain.value = 1 - mood.tremolo.depth;
    const tl = ctx.createOscillator();
    tl.frequency.value = mood.tremolo.rate * random(0.9, 1.1);
    const tg = ctx.createGain();
    tg.gain.value = mood.tremolo.depth;
    tl.connect(tg);
    tg.connect(trem.gain);
    tl.start(now);
    stoppables.push(tl);
  }

  const amp = ctx.createGain();
  amp.gain.value = 0;

  lowpass.connect(trem);
  trem.connect(amp);

  const pan = ctx.createStereoPanner
    ? ctx.createStereoPanner()
    : null;

  if (pan) amp.connect(pan);

  const out = pan || amp;

  const dryGain = ctx.createGain();
  dryGain.gain.value = mood.dry;

  out.connect(dryGain);
  dryGain.connect(audio.dry);
  out.connect(send);

  return {
    tonal,
    noiseBP,
    stoppables,
    filter: lowpass,
    amp,
    pan,
    out,
    dryGain,
    freq: null
  };
}


// Short preview of a mood (button next to the colour picker)
async function previewMood(mood) {

  initAudio();
  if (audio.ctx.state !== "running") await audio.ctx.resume();
  if (audio.ctx.state !== "running") return;

  const send = audio.ctx.createGain();
  send.gain.value = mood.reverb;
  send.connect(audio.reverbIn);

  const layer = {
    mood,
    voices: [createVoice(mood, send), createVoice(mood, send)],
    vi: 0,
    voiceGain: 0.35
  };

  const preview = { layers: [layer], drone: [], sends: [send] };

  const degrees = [0, 2, 4, 3];
  const gap = constrain(500 * mood.tempo, 300, 1600);

  degrees.forEach((deg, k) => {
    setTimeout(() => {
      playLayerNote(layer, {
        freq: freqFor(mood, deg + mood.scale.length),
        amp: mood.amp,
        pan: map(k, 0, degrees.length - 1, -0.5, 0.5),
        bright: 1.2,
        sizeMul: 1
      });
    }, k * gap);
  });

  statusLabel.html("Preview: " + mood.name);

  setTimeout(
    () => releaseSession(preview, 2),
    degrees.length * gap + mood.attack * 1000 + 1500
  );
}


async function startPixelSound() {
  try {
    await startPixelSoundInner(false);
  } catch (err) {
    console.error(err);
    statusLabel.html("Sound error: " + err.message);
  }
}


// Start a new drawing – the sound is made while drawing
async function startLiveSound() {
  try {
    await startPixelSoundInner(true);
  } catch (err) {
    console.error(err);
    statusLabel.html("Sound error: " + err.message);
  }
}


// Short, bright bell tone confirming that audio works
function playStartChime() {

  const ctx = audio.ctx;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.value = ROOT * 4; // D5

  const g = ctx.createGain();
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(0.25, now + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);

  osc.connect(g);
  g.connect(audio.dry);
  g.connect(audio.reverbIn);

  osc.start(now);
  osc.stop(now + 2.6);
}


async function startPixelSoundInner(live) {

  // Unlock audio FIRST – directly in the click,
  // before the drawing is computed
  initAudio();

  if (audio.ctx.state !== "running") {
    await audio.ctx.resume();
  }

  if (audio.ctx.state !== "running") {
    statusLabel.html(
      "Audio is blocked (" + audio.ctx.state + ").<br>" +
      "Please click PLAY again."
    );
    return;
  }

  playStartChime();

  if (live) {
    // New composition, still to be drawn
    newDrawing();
    drawingStarted = true;
  } else {
    // Finish the drawing automatically
    finishDrawing();
  }

  // Fade out the running composition
  if (session) {
    releaseSession(session, 1.5);
    session = null;
  }

  const ctx = audio.ctx;
  const t = millis();
  const base = intervalSlider.value();

  session = {
    mode: live ? "live" : "playback",
    layers: [],
    drone: [],
    sends: [],
    voiceGain: 0,
    total: 0,
    played: 0
  };

  // Each form = its own sound layer with two voices
  // that crossfade while they glide into each other
  forms.forEach((f, i) => {

    const mood = moodForColor(f.ink);

    const send = ctx.createGain();
    send.gain.value = mood.reverb;
    send.connect(audio.reverbIn);
    session.sends.push(send);

    const seq = live ? [] : buildLayerSequence(f, mood);
    session.total += seq.length;

    const layer = {
      form: f,
      mood,
      seq,
      idx: 0,
      ended: false,
      voices: [createVoice(mood, send), createVoice(mood, send)],
      vi: 0,
      // Voices enter one after another -> the sound cloud unfolds
      nextAt: live
        ? t + i * base * 0.4
        : t + 200 + i * base * 0.9 + random(0, base * 0.5),
      glow: null
    };

    f._layer = layer;
    session.layers.push(layer);
  });

  session.voiceGain = 0.6 / Math.sqrt(session.layers.length);
  session.layers.forEach(l => (l.voiceGain = session.voiceGain));

  startDrone();

  soundPlaying = true;

  const moodNames = [...new Set(
    session.layers.map(l => l.mood.name)
  )].join(", ");

  statusLabel.html(
    (live ? "Live: sound is made while drawing – " : "Sound cloud forming – ") +
    session.layers.length + " voices<br>" +
    "Moods: " + moodNames
  );

  loop();
}


// Quiet drone from the background colour – the "floor"
function startDrone() {

  const ctx = audio.ctx;
  const now = ctx.currentTime;

  const bgMood = moodForColor(BG);

  const droneMood = Object.assign({}, MOODS.mist, {
    partials: [
      { wave: "sine", ratio: 1, gain: 0.6, detune: 0 },
      { wave: "sine", ratio: 2, gain: 0.08, detune: 3 }
    ],
    noise: 0,
    vibrato: null,
    tremolo: { rate: 0.07, depth: 0.3 },
    cutoff: min(2000, bgMood.cutoff * 0.6),
    dry: 0.6
  });

  const send = ctx.createGain();
  send.gain.value = 0.8;
  send.connect(audio.reverbIn);
  session.sends.push(send);

  const freqs = [ROOT, ROOT * 1.5];

  freqs.forEach((fr, i) => {

    const v = createVoice(droneMood, send);

    v.tonal.forEach(t => t.osc.frequency.setValueAtTime(fr * t.ratio, now));

    if (v.pan) v.pan.pan.setValueAtTime(i === 0 ? -0.3 : 0.3, now);

    v.amp.gain.setTargetAtTime(0.08, now, 1.5);

    session.drone.push(v);
  });
}


// Play a single note of a layer
function playLayerNote(layer, note) {

  const ctx = audio.ctx;
  const now = ctx.currentTime;
  const m = layer.mood;

  const glide = (glideSlider.value() / 10) * m.glide;
  const attack = m.attack * note.sizeMul;

  const v = layer.voices[layer.vi];
  const other = layer.voices[1 - layer.vi];

  layer.vi = 1 - layer.vi;

  // Frequency: glide from this voice's last note
  // (how much depends on the mood – Light jumps)
  const setFreq = (param, target) => {
    holdParam(param, now);
    if (v.freq === null || glide < 0.02) {
      param.setValueAtTime(target, now);
    } else {
      param.setTargetAtTime(target, now, glide / 3);
    }
  };

  for (const t of v.tonal) setFreq(t.osc.frequency, note.freq * t.ratio);
  if (v.noiseBP) setFreq(v.noiseBP.frequency, note.freq * 2);

  v.freq = note.freq;

  // Tone colour opens up
  holdParam(v.filter.frequency, now);
  v.filter.frequency.setTargetAtTime(
    m.cutoff * note.bright,
    now,
    max(0.01, attack / 2)
  );

  // Movement in space (+ scatter depending on the mood)
  if (v.pan) {
    const p = constrain(
      note.pan + random(-m.spread, m.spread),
      -0.95, 0.95
    );
    holdParam(v.pan.pan, now);
    v.pan.pan.setTargetAtTime(p, now, m.glide > 0 ? 1.5 : 0.01);
  }

  // Envelope: swell, then hold or ring out
  const peak = note.amp * layer.voiceGain;

  holdParam(v.amp.gain, now);
  v.amp.gain.setTargetAtTime(peak, now, max(0.003, attack / 3));
  v.amp.gain.setTargetAtTime(peak * m.sustain, now + attack, m.release / 3);

  // The other voice fades -> crossfade
  holdParam(other.amp.gain, now);
  other.amp.gain.setTargetAtTime(0, now, m.release / 3);
}


function releaseLayer(layer) {

  const now = audio.ctx.currentTime;

  for (const v of layer.voices) {
    holdParam(v.amp.gain, now);
    v.amp.gain.setTargetAtTime(0, now, layer.mood.release / 3);
  }
}


// Called as soon as a circle has been drawn
function onCircleComplete(f, i) {

  if (!soundPlaying || !session || session.mode !== "live") return;

  const layer = f._layer;
  if (!layer || layer.ended) return;

  const t = millis();

  // Not every circle sounds: the gap between sounds
  // depends on the slider and the colour's mood
  if (t < layer.nextAt) return;

  const c = circleAt(f, i);
  const note = noteFromCircle(f, c, layer.mood);

  let wait = intervalSlider.value() *
    layer.mood.tempo *
    random(0.7, 1.4);

  if (note.rest) {
    wait *= 0.6;
  } else if (Number.isFinite(note.freq) && Number.isFinite(note.amp)) {
    playLayerNote(layer, note);
    wait *= note.sizeMul;
    layer.glow = { c, t0: t };
    session.played++;
  }

  layer.nextAt = t + wait;
}


function updateLiveSound() {

  // The sounding note moves through space with the pen
  if (frameCount % 6 === 0) {

    const now = audio.ctx.currentTime;

    for (const layer of session.layers) {

      const f = layer.form;
      if (done(f)) continue;

      const v = layer.voices[1 - layer.vi];
      if (!v.pan) continue;

      const [x] = penPoint(f, f.curC || circleAt(f, f.idx), f.seg);

      holdParam(v.pan.pan, now);
      v.pan.pan.setTargetAtTime(
        map(constrain(x, 0, width), 0, width, -0.85, 0.85),
        now,
        0.6
      );
    }
  }

  const drawn = forms.reduce((sum, f) => sum + f.idx, 0);
  const total = max(1, forms.length * N);

  if (forms.every(f => done(f)) && !endlessOn()) {

    soundPlaying = false;

    releaseSession(session, 8);
    tailUntil = millis() + 16000;

    statusLabel.html("Drawing finished – sound fading out");

  } else {

    statusLabel.html(
      (endlessOn()
        ? "Live (endless): " + trail.length + " circles visible, "
        : "Live: " + Math.round(100 * drawn / total) + " % drawn, ") +
      session.played + " sounds"
    );
  }
}


function updatePixelSound() {

  if (!soundPlaying || !session) return;

  if (session.mode === "live") {
    updateLiveSound();
    return;
  }

  const t = millis();
  let allEnded = true;

  for (const layer of session.layers) {

    if (layer.ended) continue;

    allEnded = false;

    if (t < layer.nextAt) continue;

    if (layer.idx >= layer.seq.length) {
      releaseLayer(layer);
      layer.ended = true;
      continue;
    }

    const note = layer.seq[layer.idx++];
    session.played++;

    let wait = intervalSlider.value() *
      layer.mood.tempo *
      random(0.7, 1.4);

    if (note.rest) {
      wait *= 0.6;
    } else if (Number.isFinite(note.freq) && Number.isFinite(note.amp)) {
      playLayerNote(layer, note);
      wait *= note.sizeMul;

      layer.glow = { c: note.c, t0: t };
    }

    layer.nextAt = t + wait;
  }

  if (allEnded) {

    soundPlaying = false;

    // Long fade of drone and reverb
    releaseSession(session, 8);
    tailUntil = millis() + 16000;

    statusLabel.html("Sound cloud fading – composition complete");

  } else {

    statusLabel.html(
      "Sound cloud: " +
      Math.round(100 * session.played / max(1, session.total)) +
      " %"
    );
  }
}


// Fade out all voices and clean up afterwards
function releaseSession(s, seconds) {

  if (!audio || !s) return;

  const now = audio.ctx.currentTime;

  const voices = s.drone.concat(
    ...s.layers.map(l => l.voices)
  );

  for (const v of voices) {
    holdParam(v.amp.gain, now);
    v.amp.gain.setTargetAtTime(0, now, seconds / 3);
  }

  setTimeout(() => {

    for (const v of voices) {
      v.stoppables.forEach(o => {
        try { o.stop(); } catch (e) {}
      });
      try { v.out.disconnect(); } catch (e) {}
    }

    for (const send of s.sends) {
      try { send.disconnect(); } catch (e) {}
    }

    if (session === s) session = null;

  }, seconds * 2000 + 500);
}


function stopPixelSound() {

  const wasActive = soundPlaying || session;

  soundPlaying = false;

  if (session) {
    releaseSession(session, 1.5);
    session = null;
  }

  if (wasActive) tailUntil = millis() + 3000;

  if (statusLabel) {
    statusLabel.html("Sound stopped");
  }
}


function stopDrawing() {
  drawingStarted = false;
  stopPixelSound();
  if (recorder) stopRecording();
  noLoop();

  if (statusLabel) {
    statusLabel.html("Drawing and sound stopped");
  }
}


// =====================================================
// VISUALISATION
// =====================================================

// Circles that are sounding glow in their colour
function drawGlows() {

  if (!session) return;

  const t = millis();

  for (const layer of session.layers) {

    const g = layer.glow;
    if (!g) continue;

    const age = (t - g.t0) / 1000;
    const life = layer.mood.attack + layer.mood.release * 0.6;

    const fade = constrain(1 - age / life, 0, 1);
    if (fade <= 0) continue;

    const swell = min(1, age / (layer.mood.attack * 0.6 + 0.01));
    const glowAlpha = fade * swell;

    const ink = layer.form.ink;

    noFill();
    stroke(ink[0], ink[1], ink[2], 210 * glowAlpha);
    strokeWeight(1.6);

    beginShape();
    for (let s = 0; s < 48; s++) {
      const [x, y] = penPoint(layer.form, g.c, (s * SEG) / 48);
      vertex(x, y);
    }
    endShape(CLOSE);

    noStroke();
    fill(ink[0], ink[1], ink[2], 50 * glowAlpha);
    circle(g.c.x, g.c.y, g.c.r * 0.35);
  }
}


// =====================================================
// DRAW
// =====================================================

function draw() {

  if (!pg) return;

  if (!drawingStarted && !session) {
    image(pg, 0, 0, width, height);
    return;
  }

  speed = speedSlider.value();

  // Cursor steering: move the forms toward the cursor
  steerTowardCursor();

  // Continue the drawing
  const running = forms.filter(f => !done(f));

  if (running.length > 0) {
    advance(speed);
  }

  // Endless: redraw with the oldest circles fading away
  if (endlessOn()) renderTrail();

  image(pg, 0, 0, width, height);

  // Pen tips
  noStroke();

  for (const f of forms) {

    if (done(f)) continue;

    const [x, y] = penPoint(
      f,
      f.curC || circleAt(f, f.idx),
      f.seg
    );

    fill(255, 255, 255, 220);
    circle(x, y, 7);

    fill(f.ink[0], f.ink[1], f.ink[2]);
    circle(x, y, 4);
  }

  // Develop the sound cloud
  updatePixelSound();

  // Sounding circles
  drawGlows();

  // Stop the animation when everything is done and has faded
  const allDone = forms.every(f => done(f));

  // Recording status (and keep drawing frames while recording)
  if (recorder) {
    const secs = floor((millis() - recordStart) / 1000);
    videoButton.html(
      "STOP & SAVE VIDEO ● " + floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0")
    );

    // Drawing done and sound faded out -> save the video by itself
    if (recordAutoStop && allDone && !soundPlaying && millis() > tailUntil) {
      stopRecording();
    }
  }

  if (allDone && !soundPlaying && !recorder && millis() > tailUntil) {
    noLoop();
  }
}


// =====================================================
// EXPORT
// =====================================================

// File name with date and time, e.g. circle-plotter-2026-11-17-10-52-03
function exportName() {
  const d = new Date();
  const two = n => String(n).padStart(2, "0");
  return "circle-plotter-" +
    d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()) +
    "-" + two(d.getHours()) + "-" + two(d.getMinutes()) + "-" + two(d.getSeconds());
}


function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}


// Save the drawing as a PNG (only the lines – no pen tips
// or glows). Works while drawing, too.
function exportDrawing() {

  if (!pg) return;

  const canvasEl = pg.elt || pg.canvas;

  canvasEl.toBlob(blob => {
    if (!blob) {
      statusLabel.html("Export failed – could not create the image");
      return;
    }
    downloadBlob(blob, exportName() + ".png");
    statusLabel.html("Drawing exported as PNG");
  }, "image/png");
}


// Pick a video format the browser can record
function pickVideoFormat() {
  const options = [
    { type: "video/webm;codecs=vp9,opus", ext: "webm" },
    { type: "video/webm;codecs=vp8,opus", ext: "webm" },
    { type: "video/webm", ext: "webm" },
    { type: "video/mp4", ext: "mp4" }
  ];
  for (const o of options) {
    if (MediaRecorder.isTypeSupported(o.type)) return o;
  }
  return null;
}


// One click: start a new live drawing with sound and record it.
// The video is saved by itself when the drawing is finished and the
// sound has faded out. Clicking again stops early and saves.
async function toggleLiveVideo() {

  if (recorder) {
    // Stop early: fade out the sound, then save
    stopPixelSound();
    stopRecording();
    return;
  }

  const started = await startRecording();
  if (!started) return;

  await startLiveSound();

  recordAutoStop = true;
  statusLabel.html(
    "Recording live drawing with sound – the video is saved " +
    "when the drawing is finished and the sound has faded"
  );
}


// Start recording the canvas + sound. Returns false if not possible.
async function startRecording() {

  if (typeof MediaRecorder === "undefined") {
    statusLabel.html("This browser cannot record video");
    return false;
  }

  const format = pickVideoFormat();
  if (!format) {
    statusLabel.html("This browser cannot record video");
    return false;
  }

  // Picture: the p5 canvas (the panel is not included)
  const canvasEl = document.querySelector("canvas");
  const videoStream = canvasEl.captureStream(60);

  // Sound: a copy of everything you hear
  initAudio();
  if (audio.ctx.state !== "running") await audio.ctx.resume();

  if (!audio.recordDest) {
    audio.recordDest = audio.ctx.createMediaStreamDestination();
    audio.analyser.connect(audio.recordDest);
  }

  const stream = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...audio.recordDest.stream.getAudioTracks()
  ]);

  recordedChunks = [];
  recordAutoStop = false;

  recorder = new MediaRecorder(stream, {
    mimeType: format.type,
    videoBitsPerSecond: 8000000
  });

  recorder.ondataavailable = e => {
    if (e.data && e.data.size > 0) recordedChunks.push(e.data);
  };

  recorder.onstop = () => {
    const blob = new Blob(recordedChunks, { type: format.type });
    downloadBlob(blob, exportName() + "." + format.ext);

    videoStream.getTracks().forEach(t => t.stop());
    recorder = null;
    recordedChunks = [];
    recordAutoStop = false;

    videoButton.html("EXPORT VIDEO");
    statusLabel.html("Video exported (" + format.ext.toUpperCase() + ")");
  };

  recorder.start(1000);
  recordStart = millis();

  videoButton.html("STOP & SAVE VIDEO ●");

  return true;
}


function stopRecording() {
  if (recorder && recorder.state !== "inactive") {
    recordAutoStop = false;
    recorder.stop();
  }
}


// =====================================================
// RESIZE
// =====================================================

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  newDrawing();
}