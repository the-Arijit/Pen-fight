// ─────────────────────────────────────────────────────────────────────────────
// PEN FIGHT: INK WARS — graph-paper arena physics
// Two rigid pens, one sheet of squared paper. Flick, spin, ring out.
// ─────────────────────────────────────────────────────────────────────────────

export const WW = 1120;
export const WH = 760;
export const PAPER = { x: 60, y: 60, w: 1000, h: 640 };
export const BEST_OF = 3;

export type Vec = { x: number; y: number };

export type PenType = {
  id: string;
  name: string;
  sub: string;
  blurb: string;
  mass: number;
  glide: number;
  bounce: number;
  barrel: string;
  trim: string;
  ink: string;
  bars: { weight: number; glide: number; bite: number };
};

export const PENS: PenType[] = [
  {
    id: "bic",
    name: "BIC Cristal",
    sub: "0.7 mm · hex barrel",
    blurb:
      "The people's blade. Honest weight, honest glide, forgives a sloppy release better than anything else in the pencil case.",
    mass: 1,
    glide: 1,
    bounce: 0.78,
    barrel: "#dfe9fb",
    trim: "#1b3fa0",
    ink: "#1b3fa0",
    bars: { weight: 5, glide: 5, bite: 6 },
  },
  {
    id: "mono",
    name: "Tombow Mono",
    sub: "0.5 mm · featherweight",
    blurb:
      "Zips across the sheet on almost no friction. Hits like a slap, stops on a coin — over-flick and you sail clean off the page.",
    mass: 0.7,
    glide: 1.42,
    bounce: 0.92,
    barrel: "#f2f2f0",
    trim: "#16233f",
    ink: "#16233f",
    bars: { weight: 2, glide: 9, bite: 4 },
  },
  {
    id: "mont",
    name: "Meisterstück 149",
    sub: "14 k nib · the heavyweight",
    blurb:
      "Fourteen grams of German resolve. Slow off the mark, brutal on contact, and it will shoulder a rival straight off the margin.",
    mass: 1.75,
    glide: 0.74,
    bounce: 0.6,
    barrel: "#1c1c1e",
    trim: "#c9a24a",
    ink: "#101a33",
    bars: { weight: 10, glide: 3, bite: 9 },
  },
];

export type Pen = {
  team: "p" | "f";
  type: PenType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  av: number;
  mass: number;
  I: number;
  glide: number;
  bounce: number;
  half: number;
  r: number;
  alive: boolean;
};

export type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  r: number;
  color: string;
  onPaper: boolean;
};

export type Splat = { x: number; y: number; r: number; color: string; seed: number };

export type GameEvent =
  | { type: "impact"; x: number; y: number; s: number }
  | { type: "out"; team: "p" | "f"; x: number; y: number };

export type LogLine = { id: number; text: string; kind: "you" | "rival" | "sys" };

export type Phase = "aim" | "sim" | "round" | "match";

export type AimState = {
  x: number;
  y: number;
  power: number;
  ux: number;
  uy: number;
  spin: number;
  active: boolean;
};

export type World = {
  pens: Pen[];
  phase: Phase;
  turn: "p" | "f";
  score: { p: number; f: number };
  round: number;
  phaseT: number;
  simT: number;
  settleT: number;
  aiTimer: number;
  resetTimer: number;
  message: string;
  messageSub: string;
  winner: "p" | "f" | null;
  events: GameEvent[];
  particles: Particle[];
  splats: Splat[];
  inkPath: Record<"p" | "f", Vec[]>;
  trail: Record<"p" | "f", Vec[]>;
  log: LogLine[];
  shake: number;
  seed: number;
  flash: number;
  lastHit: number;
};

// ── helpers ──────────────────────────────────────────────────────────────────

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
let logId = 1;

export function pushLog(w: World, text: string, kind: LogLine["kind"]) {
  w.log.unshift({ id: logId++, text, kind });
  if (w.log.length > 6) w.log.pop();
}

function makePen(team: "p" | "f", type: PenType, x: number, y: number, a: number): Pen {
  const len = 124;
  return {
    team,
    type,
    x,
    y,
    vx: 0,
    vy: 0,
    a,
    av: 0,
    mass: type.mass,
    I: type.mass * len * len * 0.75,
    glide: type.glide,
    bounce: type.bounce,
    half: len / 2,
    r: 8.5,
    alive: true,
  };
}

export function createWorld(pType: PenType, fType: PenType): World {
  const w: World = {
    pens: [],
    phase: "aim",
    turn: "p",
    score: { p: 0, f: 0 },
    round: 1,
    phaseT: 0,
    simT: 0,
    settleT: 0,
    aiTimer: 0,
    resetTimer: 0,
    message: "",
    messageSub: "",
    winner: null,
    events: [],
    particles: [],
    splats: [],
    inkPath: { p: [], f: [] },
    trail: { p: [], f: [] },
    log: [],
    shake: 0,
    seed: Math.random() * 1000,
    flash: 0,
    lastHit: 0,
  };
  w.pens = [
    makePen("p", pType, PAPER.x + 235, PAPER.y + 292, -0.32),
    makePen("f", fType, PAPER.x + 765, PAPER.y + 348, Math.PI + 0.32),
  ];
  pushLog(w, "Bell rings. Two pens on the sheet.", "sys");
  pushLog(w, "Drag back from your pen, release to flick.", "sys");
  return w;
}

function resetPositions(w: World) {
  const [p, f] = w.pens;
  p.x = PAPER.x + 235;
  p.y = PAPER.y + 292;
  p.a = -0.32;
  f.x = PAPER.x + 765;
  f.y = PAPER.y + 348;
  f.a = Math.PI + 0.32;
  for (const pen of w.pens) {
    pen.vx = 0;
    pen.vy = 0;
    pen.av = 0;
    pen.alive = true;
  }
  w.inkPath = { p: [], f: [] };
  w.trail = { p: [], f: [] };
}

export function startMatch(w: World) {
  w.score = { p: 0, f: 0 };
  w.round = 1;
  w.phase = "aim";
  w.turn = "p";
  w.phaseT = 0;
  w.winner = null;
  w.message = "";
  w.splats = [];
  w.particles = [];
  resetPositions(w);
  pushLog(w, "Round 1 — your serve.", "sys");
}

// ── geometry ─────────────────────────────────────────────────────────────────

function segSeg(a: Pen, b: Pen) {
  const a1 = { x: a.x - Math.cos(a.a) * a.half, y: a.y - Math.sin(a.a) * a.half };
  const a2 = { x: a.x + Math.cos(a.a) * a.half, y: a.y + Math.sin(a.a) * a.half };
  const b1 = { x: b.x - Math.cos(b.a) * b.half, y: b.y - Math.sin(b.a) * b.half };
  const b2 = { x: b.x + Math.cos(b.a) * b.half, y: b.y + Math.sin(b.a) * b.half };

  const ux = a2.x - a1.x;
  const uy = a2.y - a1.y;
  const vx = b2.x - b1.x;
  const vy = b2.y - b1.y;
  const wx = a1.x - b1.x;
  const wy = a1.y - b1.y;
  const A = ux * ux + uy * uy;
  const B = ux * vx + uy * vy;
  const C = vx * vx + vy * vy;
  const D = ux * wx + uy * wy;
  const E = vx * wx + vy * wy;
  const den = A * C - B * B;
  let s = 0;
  let t = 0;
  if (den < 1e-8) {
    s = clamp(-D / (A || 1), 0, 1);
    t = clamp(E / (C || 1), 0, 1);
  } else {
    s = clamp((B * E - C * D) / den, 0, 1);
    t = clamp((A * E - B * D) / den, 0, 1);
    // refine once after clamping (closest points on the clamped pair)
    t = clamp((B * s + E) / (C || 1), 0, 1);
    s = clamp((B * t - D) / (A || 1), 0, 1);
  }
  const p = { x: a1.x + ux * s, y: a1.y + uy * s };
  const q = { x: b1.x + vx * t, y: b1.y + vy * t };
  return { p, q };
}

function insidePaper(x: number, y: number) {
  return x > PAPER.x && x < PAPER.x + PAPER.w && y > PAPER.y && y < PAPER.y + PAPER.h;
}

function rayToEdge(x: number, y: number, ux: number, uy: number) {
  let best = 1e9;
  if (ux > 1e-6) best = Math.min(best, (PAPER.x + PAPER.w - x) / ux);
  if (ux < -1e-6) best = Math.min(best, (PAPER.x - x) / ux);
  if (uy > 1e-6) best = Math.min(best, (PAPER.y + PAPER.h - y) / uy);
  if (uy < -1e-6) best = Math.min(best, (PAPER.y - y) / uy);
  return best;
}

// ── fx ───────────────────────────────────────────────────────────────────────

function addSplat(w: World, x: number, y: number, r: number, color: string) {
  if (w.splats.length > 170) w.splats.shift();
  w.splats.push({ x, y, r, color, seed: Math.random() * 1000 });
}

function burst(w: World, x: number, y: number, s: number, colors: string[]) {
  const n = clamp(Math.round(s / 34), 4, 18);
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2;
    const sp = rand(40, 90 + s * 1.6);
    w.particles.push({
      x,
      y,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp - rand(0, 90),
      life: rand(0.35, 0.9),
      max: 0.9,
      r: rand(1.4, 4.6),
      color: colors[(Math.random() * colors.length) | 0],
      onPaper: insidePaper(x, y),
    });
  }
  if (w.particles.length > 320) w.particles.splice(0, w.particles.length - 320);
}

// ── physics ──────────────────────────────────────────────────────────────────

function collide(a: Pen, b: Pen, w: World) {
  const { p, q } = segSeg(a, b);
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  let d = Math.hypot(dx, dy);
  const minD = a.r + b.r;
  if (d >= minD) return;

  let nx = 1;
  let ny = 0;
  if (d > 1e-5) {
    nx = dx / d;
    ny = dy / d;
  } else {
    d = 1e-5;
  }

  const r1x = p.x - a.x;
  const r1y = p.y - a.y;
  const r2x = q.x - b.x;
  const r2y = q.y - b.y;

  const v1x = a.vx - a.av * r1y;
  const v1y = a.vy + a.av * r1x;
  const v2x = b.vx - b.av * r2y;
  const v2y = b.vy + b.av * r2x;
  const rvx = v2x - v1x;
  const rvy = v2y - v1y;
  const vn = rvx * nx + rvy * ny;

  const pen = minD - d;
  const push = pen * 0.55;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;

  if (vn >= 0) return;

  const rn1 = r1x * ny - r1y * nx;
  const rn2 = r2x * ny - r2y * nx;
  const e = Math.min(a.bounce, b.bounce);
  const invM = 1 / a.mass + 1 / b.mass;
  const invI = (rn1 * rn1) / a.I + (rn2 * rn2) / b.I;
  const j = (-(1 + e) * vn) / (invM + invI);

  a.vx -= (j * nx) / a.mass;
  a.vy -= (j * ny) / a.mass;
  a.av -= (r1x * j * ny - r1y * j * nx) / a.I;
  b.vx += (j * nx) / b.mass;
  b.vy += (j * ny) / b.mass;
  b.av += (r2x * j * ny - r2y * j * nx) / b.I;

  const strength = -vn;
  if (strength > 55) {
    w.events.push({ type: "impact", x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, s: strength });
    w.shake = Math.min(16, w.shake + strength / 42);
    w.lastHit = strength;
    const cx = (p.x + q.x) / 2;
    const cy = (p.y + q.y) / 2;
    burst(w, cx, cy, strength, [a.type.ink, b.type.ink, "#0d1322"]);
    if (Math.random() < 0.7) addSplat(w, cx + rand(-16, 16), cy + rand(-16, 16), rand(3, 8), Math.random() < 0.5 ? a.type.ink : b.type.ink);
  }
}

function checkOut(w: World) {
  const out: Pen[] = [];
  for (const pen of w.pens) {
    if (!pen.alive) continue;
    if (
      pen.x < PAPER.x ||
      pen.x > PAPER.x + PAPER.w ||
      pen.y < PAPER.y ||
      pen.y > PAPER.y + PAPER.h
    ) {
      pen.alive = false;
      out.push(pen);
    }
  }
  if (!out.length) return;

  for (const pen of out) {
    w.events.push({ type: "out", team: pen.team, x: pen.x, y: pen.y });
    burst(w, pen.x, pen.y, 220, [pen.type.ink]);
    addSplat(w, clamp(pen.x, PAPER.x, PAPER.x + PAPER.w), clamp(pen.y, PAPER.y, PAPER.y + PAPER.h), 13, pen.type.ink);
  }

  if (out.length === 2) {
    w.message = "DOUBLE OUT";
    w.messageSub = "nobody scores — fresh page";
    pushLog(w, "Both pens off the sheet. No point.", "sys");
  } else {
    const loser = out[0].team;
    const winner: "p" | "f" = loser === "p" ? "f" : "p";
    w.score[winner] += 1;
    w.message = winner === "p" ? "RING OUT!" : "YOU'RE OFF THE PAGE";
    w.messageSub =
      winner === "p" ? `round ${w.round} — you take it` : `round ${w.round} — rival takes it`;
    pushLog(
      w,
      winner === "p"
        ? `Knocked the rival clean off the sheet. ${w.score.p}–${w.score.f}.`
        : `Your pen went over the edge. ${w.score.p}–${w.score.f}.`,
      winner === "p" ? "you" : "rival",
    );
  }
  w.phase = "round";
  w.resetTimer = 2.1;
  w.phaseT = 0;
  w.trail = { p: [], f: [] };
}

function stepPhysics(w: World, h: number) {
  for (const pen of w.pens) {
    pen.x += pen.vx * h;
    pen.y += pen.vy * h;
    pen.a += pen.av * h;

    const onPaper = insidePaper(pen.x, pen.y);
    const k = onPaper ? 1.05 / pen.glide : 2.9 / pen.glide;
    const f = Math.exp(-k * h);
    pen.vx *= f;
    pen.vy *= f;
    pen.av *= Math.exp(-(onPaper ? 1.45 : 2.7) * h);

    const sp = Math.hypot(pen.vx, pen.vy);
    if (sp < 5) {
      pen.vx = 0;
      pen.vy = 0;
    }
    if (Math.abs(pen.av) < 0.05) pen.av = 0;
  }

  if (w.pens[0].alive && w.pens[1].alive) collide(w.pens[0], w.pens[1], w);
  checkOut(w);

  // ink trail of the nib
  for (const pen of w.pens) {
    if (!pen.alive) continue;
    const sp = Math.hypot(pen.vx, pen.vy);
    if (sp < 26) continue;
    const arr = w.trail[pen.team];
    const tipX = pen.x + Math.cos(pen.a) * pen.half;
    const tipY = pen.y + Math.sin(pen.a) * pen.half;
    const last = arr[arr.length - 1];
    if (!last || Math.hypot(last.x - tipX, last.y - tipY) > 5) arr.push({ x: tipX, y: tipY });
    if (arr.length > 110) arr.shift();
    const path = w.inkPath[pen.team];
    const c = { x: pen.x, y: pen.y };
    const l = path[path.length - 1];
    if (!l || Math.hypot(l.x - c.x, l.y - c.y) > 9) path.push(c);
    if (path.length > 400) path.shift();
  }
}

function stepParticles(w: World, h: number) {
  for (let i = w.particles.length - 1; i >= 0; i--) {
    const p = w.particles[i];
    p.life -= h;
    p.vy += 620 * h;
    p.x += p.vx * h;
    p.y += p.vy * h;
    if (p.life <= 0) {
      if (p.onPaper && insidePaper(p.x, p.y)) addSplat(w, p.x, p.y, p.r * 0.9, p.color);
      w.particles.splice(i, 1);
    }
  }
  for (const key of ["p", "f"] as const) {
    const t = w.trail[key];
    if (t.length && w.phase !== "sim") {
      // let motion trails settle away between turns
      if (Math.random() < 0.04) t.shift();
    }
  }
}

// ── turns ────────────────────────────────────────────────────────────────────

export function flick(w: World, team: "p" | "f", ux: number, uy: number, power: number, spin: number) {
  const pen = team === "p" ? w.pens[0] : w.pens[1];
  if (!pen.alive || w.phase !== "aim") return;
  const d = Math.hypot(ux, uy) || 1;
  const speed = 140 + clamp(power, 0.08, 1) * 900;
  pen.vx = (ux / d) * speed;
  pen.vy = (uy / d) * speed;
  pen.av = spin * (4.5 + 13 * clamp(power, 0.08, 1)) * rand(0.75, 1.25);
  w.phase = "sim";
  w.phaseT = 0;
  w.simT = 0;
  w.settleT = 0;
  w.trail = { p: [], f: [] };
  const pct = Math.round(clamp(power, 0.08, 1) * 100);
  pushLog(
    w,
    team === "p"
      ? `You flick — ${pct}% power, ${spin > 0 ? "clockwise" : "anti-clockwise"} spin.`
      : `Rival flicks — ${pct}% power.`,
    team === "p" ? "you" : "rival",
  );
}

function aiTurn(w: World) {
  const me = w.pens[1];
  const foe = w.pens[0];
  if (!me.alive || !foe.alive) return;

  // push the rival toward whichever edge they are closest to
  const dLeft = foe.x - PAPER.x;
  const dRight = PAPER.x + PAPER.w - foe.x;
  const dTop = foe.y - PAPER.y;
  const dBot = PAPER.y + PAPER.h - foe.y;
  const minD = Math.min(dLeft, dRight, dTop, dBot);
  let tx = foe.x;
  let ty = foe.y;
  if (minD === dLeft) tx -= 55;
  else if (minD === dRight) tx += 55;
  else if (minD === dTop) ty -= 55;
  else ty += 55;

  let ang = Math.atan2(ty - me.y, tx - me.x);
  ang += rand(-0.055, 0.055);
  const ux = Math.cos(ang);
  const uy = Math.sin(ang);

  const dist = Math.hypot(tx - me.x, ty - me.y);
  let power = clamp(0.36 + dist / 780, 0.42, 0.96);

  // never flick ourselves off the sheet — but allow overshoot into the clash
  const edge = rayToEdge(me.x, me.y, ux, uy);
  const hitDist = Math.hypot(foe.x - me.x, foe.y - me.y);
  const limit = Math.min(edge, hitDist + 320);
  const glideK = 1.05 / me.glide;
  const reach = (140 + power * 900) / glideK;
  if (reach > limit * 0.96) {
    const target = limit * 0.9;
    const speedNeeded = target * glideK;
    power = clamp((speedNeeded - 140) / 900, 0.16, 1);
  }
  // temperament: some rounds the rival just winds up
  if (Math.random() < 0.25) power = clamp(power * 1.18, 0.16, 0.98);

  flick(w, "f", ux, uy, power, Math.random() < 0.5 ? -1 : 1);
}

function endTurn(w: World) {
  if (w.turn === "p") {
    w.turn = "f";
    w.aiTimer = rand(0.7, 1.15);
  } else {
    w.turn = "p";
    pushLog(w, "Your serve. Aim it.", "sys");
  }
  w.phase = "aim";
  w.phaseT = 0;
  w.trail = { p: [], f: [] };
}

function nextRound(w: World) {
  if (w.score.p >= BEST_OF || w.score.f >= BEST_OF) {
    w.phase = "match";
    w.winner = w.score.p >= BEST_OF ? "p" : "f";
    w.message = w.winner === "p" ? "MATCH TO YOU" : "MATCH TO THE RIVAL";
    w.messageSub =
      w.winner === "p" ? "the desk is yours" : "rematch? loser buys the ink";
    pushLog(
      w,
      w.winner === "p" ? "Match. You own the desk." : "Match to the rival. Rematch?",
      w.winner === "p" ? "you" : "rival",
    );
    return;
  }
  w.round += 1;
  w.splats = w.splats.slice(-40);
  resetPositions(w);
  w.phase = "aim";
  w.turn = "p";
  w.phaseT = 0;
  w.message = "";
  pushLog(w, `Round ${w.round}. Fresh positions, same grudge.`, "sys");
}

export function advance(w: World, dt: number) {
  const d = Math.min(dt, 0.05);
  w.phaseT += d;
  w.shake = Math.max(0, w.shake - d * 34);
  w.flash = Math.max(0, w.flash - d * 3);

  if (w.phase === "sim") {
    const n = Math.min(8, Math.max(1, Math.ceil(d * 240)));
    const h = d / n;
    for (let i = 0; i < n && w.phase === "sim"; i++) stepPhysics(w, h);
    stepParticles(w, d);
    if (w.phase === "sim") {
      w.simT += d;
      let moving = false;
      for (const pen of w.pens) {
        if (!pen.alive) continue;
        if (Math.hypot(pen.vx, pen.vy) > 20 || Math.abs(pen.av) > 0.3) moving = true;
      }
      w.settleT = moving ? 0 : w.settleT + d;
      if (w.settleT > 0.45 || w.simT > 7.5) endTurn(w);
    }
  } else if (w.phase === "aim") {
    stepParticles(w, d);
    if (w.turn === "f") {
      w.aiTimer -= d;
      if (w.aiTimer <= 0) aiTurn(w);
    }
  } else if (w.phase === "round") {
    stepParticles(w, d);
    w.resetTimer -= d;
    if (w.resetTimer <= 0) nextRound(w);
  } else {
    stepParticles(w, d);
  }
}

// ── drawing ──────────────────────────────────────────────────────────────────

// ── roundRect polyfill (Safari < 16) ────────────────────────────────────────
const CTP: any =
  typeof CanvasRenderingContext2D !== "undefined" ? CanvasRenderingContext2D.prototype : null;
if (CTP && typeof CTP.roundRect !== "function") {
  CTP.roundRect = function (
    x: number,
    y: number,
    w: number,
    h: number,
    r: number | number[] = 0,
  ) {
    const raw = Array.isArray(r) ? (r[0] ?? 0) : r;
    const rad = Math.max(0, Math.min(raw, Math.abs(w) / 2, Math.abs(h) / 2));
    this.moveTo(x + rad, y);
    this.arcTo(x + w, y, x + w, y + h, rad);
    this.arcTo(x + w, y + h, x, y + h, rad);
    this.arcTo(x, y + h, x, y, rad);
    this.arcTo(x, y, x + w, y, rad);
    this.closePath();
  };
}

let deskCache: HTMLCanvasElement | null = null;

function makeDesk() {
  const c = document.createElement("canvas");
  c.width = WW;
  c.height = WH;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, WH);
  grad.addColorStop(0, "#4b5147");
  grad.addColorStop(0.5, "#3f443b");
  grad.addColorStop(1, "#2f332c");
  g.fillStyle = grad;
  g.fillRect(0, 0, WW, WH);
  for (let i = 0; i < 260; i++) {
    const y = Math.random() * WH;
    g.strokeStyle = Math.random() < 0.5 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.035)";
    g.lineWidth = rand(0.5, 2.4);
    g.beginPath();
    g.moveTo(-20, y);
    g.bezierCurveTo(WW * 0.3, y + rand(-16, 16), WW * 0.7, y + rand(-16, 16), WW + 20, y + rand(-10, 10));
    g.stroke();
  }
  const vig = g.createRadialGradient(WW / 2, WH * 0.35, WH * 0.2, WW / 2, WH / 2, WH * 1.1);
  vig.addColorStop(0, "rgba(255,244,214,0.10)");
  vig.addColorStop(1, "rgba(0,0,0,0.42)");
  g.fillStyle = vig;
  g.fillRect(0, 0, WW, WH);
  return c;
}

function drawPaper(g: CanvasRenderingContext2D, tex: HTMLImageElement | null) {
  g.save();
  g.shadowColor = "rgba(0,0,0,0.55)";
  g.shadowBlur = 34;
  g.shadowOffsetY = 16;
  g.fillStyle = "#f6f1e3";
  g.fillRect(PAPER.x, PAPER.y, PAPER.w, PAPER.h);
  g.restore();

  g.save();
  g.beginPath();
  g.rect(PAPER.x, PAPER.y, PAPER.w, PAPER.h);
  g.clip();

  if (tex && tex.complete && tex.naturalWidth > 0) {
    g.globalAlpha = 0.55;
    g.globalCompositeOperation = "multiply";
    g.drawImage(tex, PAPER.x, PAPER.y, PAPER.w, PAPER.h);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
  }

  // squared grid
  g.strokeStyle = "rgba(94,133,180,0.30)";
  g.lineWidth = 1;
  g.beginPath();
  for (let x = PAPER.x; x <= PAPER.x + PAPER.w; x += 25.6) {
    g.moveTo(Math.round(x) + 0.5, PAPER.y);
    g.lineTo(Math.round(x) + 0.5, PAPER.y + PAPER.h);
  }
  for (let y = PAPER.y; y <= PAPER.y + PAPER.h; y += 25.6) {
    g.moveTo(PAPER.x, Math.round(y) + 0.5);
    g.lineTo(PAPER.x + PAPER.w, Math.round(y) + 0.5);
  }
  g.stroke();

  g.strokeStyle = "rgba(94,133,180,0.45)";
  g.lineWidth = 1.4;
  g.beginPath();
  for (let x = PAPER.x; x <= PAPER.x + PAPER.w; x += 128) {
    g.moveTo(Math.round(x) + 0.5, PAPER.y);
    g.lineTo(Math.round(x) + 0.5, PAPER.y + PAPER.h);
  }
  g.stroke();

  // red margin rules
  g.strokeStyle = "rgba(179,38,30,0.55)";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(PAPER.x + 74.5, PAPER.y);
  g.lineTo(PAPER.x + 74.5, PAPER.y + PAPER.h);
  g.moveTo(PAPER.x, PAPER.y + 44.5);
  g.lineTo(PAPER.x + PAPER.w, PAPER.y + 44.5);
  g.stroke();

  // page shading
  const sh = g.createLinearGradient(PAPER.x, PAPER.y, PAPER.x + PAPER.w, PAPER.y + PAPER.h);
  sh.addColorStop(0, "rgba(255,255,255,0.30)");
  sh.addColorStop(0.55, "rgba(255,255,255,0)");
  sh.addColorStop(1, "rgba(120,96,52,0.16)");
  g.fillStyle = sh;
  g.fillRect(PAPER.x, PAPER.y, PAPER.w, PAPER.h);
  g.restore();

  g.strokeStyle = "rgba(60,44,20,0.35)";
  g.lineWidth = 1.5;
  g.strokeRect(PAPER.x + 0.5, PAPER.y + 0.5, PAPER.w - 1, PAPER.h - 1);
}

function inkPath(g: CanvasRenderingContext2D, pts: Vec[], color: string) {
  if (pts.length < 2) return;
  g.save();
  g.strokeStyle = color;
  g.globalAlpha = 0.3;
  g.lineWidth = 3.5;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  g.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
  g.stroke();
  g.restore();
}

function drawSplat(g: CanvasRenderingContext2D, s: Splat) {
  g.save();
  g.globalAlpha = 0.75;
  g.fillStyle = s.color;
  const r1 = s.seed % 100;
  g.beginPath();
  g.ellipse(s.x, s.y, s.r * (0.8 + (r1 % 7) * 0.07), s.r * (0.7 + (r1 % 5) * 0.09), r1, 0, Math.PI * 2);
  g.fill();
  for (let i = 0; i < 3; i++) {
    const a = (r1 * (i + 1)) % 6.283;
    const d = s.r * (1.1 + ((r1 >> (i + 2)) % 5) * 0.35);
    g.beginPath();
    g.arc(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, s.r * 0.24, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

function drawPen(g: CanvasRenderingContext2D, pen: Pen, dim: boolean) {
  const { x, y, a, half } = pen;
  g.save();
  g.translate(x, y);
  g.rotate(a);

  // shadow on the sheet
  g.save();
  g.translate(6, 9);
  g.fillStyle = "rgba(20,16,8,0.30)";
  g.beginPath();
  g.roundRect(-half, -8, half * 2, 16, 8);
  g.fill();
  g.restore();

  const bodyGrad = g.createLinearGradient(0, -9, 0, 9);
  bodyGrad.addColorStop(0, pen.type.barrel);
  bodyGrad.addColorStop(0.45, pen.type.barrel);
  bodyGrad.addColorStop(1, "rgba(0,0,0,0.35)");

  // barrel
  g.fillStyle = bodyGrad;
  g.strokeStyle = "rgba(12,14,20,0.75)";
  g.lineWidth = 1.6;
  g.beginPath();
  g.roundRect(-half, -8.5, half * 2, 17, 7);
  g.fill();
  g.stroke();

  // trim band / cap
  g.fillStyle = pen.type.trim;
  g.beginPath();
  g.roundRect(half - 34, -8.5, 20, 17, 4);
  g.fill();

  // grip ring
  g.fillStyle = "rgba(0,0,0,0.45)";
  g.fillRect(-half + 14, -8.5, 3, 17);
  g.fillRect(-half + 20, -8.5, 2, 17);

  // highlight
  g.fillStyle = "rgba(255,255,255,0.55)";
  g.beginPath();
  g.roundRect(-half + 6, -6, half * 2 - 44, 3.4, 2);
  g.fill();

  // nib
  g.fillStyle = "#c9ccd2";
  g.strokeStyle = "rgba(10,12,18,0.8)";
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(half - 6, -7);
  g.lineTo(half + 16, -2.4);
  g.lineTo(half + 21, 0);
  g.lineTo(half + 16, 2.4);
  g.lineTo(half - 6, 7);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = pen.type.ink;
  g.beginPath();
  g.arc(half + 17, 0, 2.6, 0, Math.PI * 2);
  g.fill();

  if (dim) {
    // a pen that fell off the sheet lies on the desk, dulled and dusty
    g.fillStyle = "rgba(74,78,66,0.38)";
    g.beginPath();
    g.roundRect(-half - 6, -13, half * 2 + 14, 26, 12);
    g.fill();
  }

  g.restore();
}

function drawAim(g: CanvasRenderingContext2D, w: World, aim: AimState) {
  const pen = w.pens[0];
  if (!pen.alive) return;
  const pull = Math.min(190, Math.hypot(aim.x - pen.x, aim.y - pen.y));
  const power = clamp(pull / 190, 0.08, 1);

  // rubber band from both barrel ends to the pointer
  const e1 = { x: pen.x + Math.cos(pen.a) * pen.half, y: pen.y + Math.sin(pen.a) * pen.half };
  const e2 = { x: pen.x - Math.cos(pen.a) * pen.half, y: pen.y - Math.sin(pen.a) * pen.half };
  g.save();
  g.strokeStyle = "rgba(22,35,63,0.55)";
  g.lineWidth = 2;
  g.setLineDash([7, 6]);
  g.beginPath();
  g.moveTo(e1.x, e1.y);
  g.lineTo(aim.x, aim.y);
  g.lineTo(e2.x, e2.y);
  g.stroke();
  g.setLineDash([]);

  // shot ray
  const ux = aim.ux;
  const uy = aim.uy;
  const len = 70 + power * 300;
  g.strokeStyle = "rgba(179,38,30,0.85)";
  g.lineWidth = 3;
  g.setLineDash([12, 9]);
  g.beginPath();
  g.moveTo(pen.x + ux * 46, pen.y + uy * 46);
  g.lineTo(pen.x + ux * len, pen.y + uy * len);
  g.stroke();
  g.setLineDash([]);

  // arrow head
  const ax = pen.x + ux * len;
  const ay = pen.y + uy * len;
  const ang = Math.atan2(uy, ux);
  g.fillStyle = "rgba(179,38,30,0.95)";
  g.beginPath();
  g.moveTo(ax + Math.cos(ang) * 13, ay + Math.sin(ang) * 13);
  g.lineTo(ax + Math.cos(ang + 2.5) * 15, ay + Math.sin(ang + 2.5) * 15);
  g.lineTo(ax + Math.cos(ang - 2.5) * 15, ay + Math.sin(ang - 2.5) * 15);
  g.closePath();
  g.fill();

  // power ring
  g.strokeStyle = "rgba(22,35,63,0.22)";
  g.lineWidth = 7;
  g.beginPath();
  g.arc(pen.x, pen.y, 46, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = power > 0.85 ? "#b3261e" : "#1b3fa0";
  g.lineWidth = 7;
  g.lineCap = "round";
  g.beginPath();
  g.arc(pen.x, pen.y, 46, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * power);
  g.stroke();

  // pull marker
  g.fillStyle = "rgba(22,35,63,0.9)";
  g.beginPath();
  g.arc(aim.x, aim.y, 7, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

export function render(
  g: CanvasRenderingContext2D,
  w: World,
  aim: AimState | null,
  tex: HTMLImageElement | null,
) {
  if (!deskCache) deskCache = makeDesk();
  g.save();
  if (w.shake > 0.2) g.translate(rand(-w.shake, w.shake) * 0.6, rand(-w.shake, w.shake) * 0.6);

  g.drawImage(deskCache, 0, 0);
  drawPaper(g, tex);

  g.save();
  g.beginPath();
  g.rect(PAPER.x, PAPER.y, PAPER.w, PAPER.h);
  g.clip();
  inkPath(g, w.inkPath.p, w.pens[0].type.ink);
  inkPath(g, w.inkPath.f, w.pens[1].type.ink);

  // motion trails
  for (const pen of w.pens) {
    const t = w.trail[pen.team];
    if (t.length < 2) continue;
    g.save();
    g.lineCap = "round";
    for (let i = 1; i < t.length; i++) {
      const f = i / t.length;
      g.strokeStyle = pen.type.ink;
      g.globalAlpha = f * 0.55;
      g.lineWidth = 2 + f * 7;
      g.beginPath();
      g.moveTo(t[i - 1].x, t[i - 1].y);
      g.lineTo(t[i].x, t[i].y);
      g.stroke();
    }
    g.restore();
  }

  for (const s of w.splats) drawSplat(g, s);

  for (const pen of w.pens) {
    if (!pen.alive) continue;
    drawPen(g, pen, false);
  }
  g.restore();

  // fallen pens land on the desk, ringed in red pen
  for (const pen of w.pens) {
    if (pen.alive) continue;
    drawPen(g, pen, true);
    g.save();
    g.strokeStyle = "rgba(179,38,30,0.9)";
    g.lineWidth = 3;
    g.setLineDash([9, 7]);
    g.beginPath();
    g.ellipse(pen.x, pen.y, 78, 34, pen.a, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }

  // particles
  for (const p of w.particles) {
    const a = clamp(p.life / p.max, 0, 1);
    g.globalAlpha = a;
    g.fillStyle = p.color;
    g.beginPath();
    g.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  // aim guide when idle
  if (w.phase === "aim" && w.turn === "p" && !aim?.active) {
    const p0 = w.pens[0];
    const p1 = w.pens[1];
    if (p0.alive && p1.alive) {
      g.save();
      g.strokeStyle = "rgba(22,35,63,0.28)";
      g.lineWidth = 2;
      g.setLineDash([5, 10]);
      g.beginPath();
      g.moveTo(p0.x, p0.y);
      g.lineTo(p1.x, p1.y);
      g.stroke();
      g.restore();
    }
  }

  if (w.phase === "aim" && w.turn === "f") {
    const foe = w.pens[1];
    if (foe.alive) {
      g.save();
      const pulse = 0.35 + Math.sin(w.phaseT * 7) * 0.2;
      g.strokeStyle = `rgba(179,38,30,${pulse})`;
      g.lineWidth = 3;
      g.setLineDash([6, 8]);
      g.beginPath();
      g.arc(foe.x, foe.y, 54, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }
  }

  if (aim && aim.active && w.phase === "aim" && w.turn === "p") drawAim(g, w, aim);

  g.restore();
}
