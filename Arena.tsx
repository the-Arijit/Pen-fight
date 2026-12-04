import { useCallback, useEffect, useRef, useState } from "react";
import {
  BEST_OF,
  PENS,
  WH,
  WW,
  advance,
  createWorld,
  flick,
  render,
  startMatch,
  type AimState,
  type LogLine,
  type PenType,
  type World,
} from "../game/penfight";

type Hud = {
  phase: string;
  turn: "p" | "f";
  score: { p: number; f: number };
  round: number;
  message: string;
  messageSub: string;
  winner: "p" | "f" | null;
  log: LogLine[];
  power: number;
  pName: string;
  fName: string;
};

const initialHud: Hud = {
  phase: "aim",
  turn: "p",
  score: { p: 0, f: 0 },
  round: 1,
  message: "",
  messageSub: "",
  winner: null,
  log: [],
  power: 0,
  pName: PENS[0].name,
  fName: PENS[1].name,
};

function Pips({ n, tone }: { n: number; tone: "ball" | "rubric" }) {
  return (
    <span className="flex items-center gap-1.5">
      {Array.from({ length: BEST_OF }).map((_, i) => (
        <span
          key={i}
          className={
            "h-3 w-3 rounded-full border-2 transition-all duration-300 " +
            (i < n
              ? tone === "ball"
                ? "border-ball bg-ball"
                : "border-rubric bg-rubric"
              : "border-ink/35 bg-transparent")
          }
        />
      ))}
    </span>
  );
}

export default function Arena({
  pen,
  onPenChange,
}: {
  pen: PenType;
  onPenChange: (p: PenType) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<World | null>(null);
  const aimRef = useRef<AimState | null>(null);
  const texRef = useRef<HTMLImageElement | null>(null);
  const startedRef = useRef(false);
  const powerRef = useRef(0);
  const hudKeyRef = useRef("");
  const penRef = useRef(pen);
  penRef.current = pen;

  const [hud, setHud] = useState<Hud>(initialHud);
  const [started, setStarted] = useState(false);

  // world boot
  useEffect(() => {
    const w = createWorld(penRef.current, PENS[1]);
    worldRef.current = w;
    const img = new Image();
    img.src = "images/paper.jpg";
    img.onload = () => {
      texRef.current = img;
    };
  }, []);

  const beginMatch = useCallback(() => {
    const p = penRef.current;
    const r = PENS[(PENS.findIndex((x) => x.id === p.id) + 1) % PENS.length];
    const w = createWorld(p, r);
    worldRef.current = w;
    startMatch(w);
    startedRef.current = true;
    hudKeyRef.current = "";
    setStarted(true);
    aimRef.current = null;
    powerRef.current = 0;
  }, []);

  // main loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const canvas = canvasRef.current;
      const w = worldRef.current;
      if (!canvas || !w) return;
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;

      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = Math.max(1, Math.round(rect.width * dpr));
      const ch = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }

      if (startedRef.current && !document.hidden) advance(w, dt);

      const g = canvas.getContext("2d");
      if (g) {
        g.setTransform(cw / WW, 0, 0, ch / WH, 0, 0);
        render(g, w, aimRef.current, texRef.current);
      }

      // mirror HUD state only when something actually changed
      const power = aimRef.current?.active ? aimRef.current.power : 0;
      const key = [
        w.phase,
        w.turn,
        w.score.p,
        w.score.f,
        w.round,
        w.message,
        w.winner,
        w.log.length,
        Math.round(power * 24),
        w.pens[0].type.id,
        w.pens[1].type.id,
      ].join("|");
      if (key !== hudKeyRef.current) {
        hudKeyRef.current = key;
        setHud({
          phase: w.phase,
          turn: w.turn,
          score: { p: w.score.p, f: w.score.f },
          round: w.round,
          message: w.message,
          messageSub: w.messageSub,
          winner: w.winner,
          log: w.log.slice(0, 5),
          power,
          pName: w.pens[0].type.name,
          fName: w.pens[1].type.name,
        });
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // pointer aiming
  const toWorld = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * WW,
      y: ((e.clientY - r.top) / r.height) * WH,
    };
  };

  const updateAim = (x: number, y: number) => {
    const w = worldRef.current;
    if (!w) return;
    const pen0 = w.pens[0];
    const dx = pen0.x - x;
    const dy = pen0.y - y;
    const d = Math.hypot(dx, dy) || 1;
    const pull = Math.min(190, d);
    aimRef.current = {
      x,
      y,
      power: Math.max(0.08, pull / 190),
      ux: dx / d,
      uy: dy / d,
      spin: y > pen0.y ? 1 : -1,
      active: true,
    };
    powerRef.current = aimRef.current.power;
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const w = worldRef.current;
    if (!startedRef.current || !w || w.phase !== "aim" || w.turn !== "p") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = toWorld(e);
    updateAim(p.x, p.y);
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!aimRef.current?.active) return;
    const p = toWorld(e);
    updateAim(p.x, p.y);
  };

  const onUp = useCallback(() => {
    const w = worldRef.current;
    const aim = aimRef.current;
    if (!w || !aim || !aim.active) return;
    aimRef.current = null;
    powerRef.current = 0;
    if (w.phase !== "aim" || w.turn !== "p") return;
    flick(w, "p", aim.ux, aim.uy, aim.power, aim.spin);
  }, []);

  // safety net: release anywhere on the page still completes the flick
  useEffect(() => {
    const up = () => onUp();
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [onUp]);

  // choosing a new pen from the roster puts it straight in your hand
  const firstPen = useRef(true);
  useEffect(() => {
    if (firstPen.current) {
      firstPen.current = false;
      return;
    }
    if (startedRef.current) beginMatch();
  }, [pen.id, beginMatch]);

  const yourTurn = started && hud.phase === "aim" && hud.turn === "p";
  const aiming = yourTurn && hud.power > 0;

  return (
    <div ref={wrapRef} className="relative">
      {/* ── the sheet ─────────────────────────────────────────────── */}
      <div className="sheet relative mx-auto w-full max-w-[1180px] rounded-[3px]">
        <div className="relative z-10 flex">
          {/* red margin rail */}
          <div className="relative hidden w-14 shrink-0 border-r-2 border-rubric/55 sm:block">
            <div className="absolute inset-y-0 left-0 flex w-14 items-center justify-center">
              <span className="vertical-title font-display text-[13px] tracking-[0.34em] text-rubric/85 uppercase">
                Pen Fight · Ink Wars
              </span>
            </div>
          </div>

          <div className="min-w-0 flex-1 p-3 sm:p-4">
            {/* HUD top */}
            <div className="mb-3 flex items-end justify-between gap-3 border-b-2 border-ink/15 pb-3">
              <div className="min-w-0">
                <div className="font-mono text-[10px] tracking-[0.28em] text-ball uppercase">
                  You
                </div>
                <div className="truncate font-display text-lg leading-none tracking-wide text-ink uppercase sm:text-2xl">
                  {hud.pName}
                </div>
                <div className="mt-1.5">
                  <Pips n={hud.score.p} tone="ball" />
                </div>
              </div>

              <div className="shrink-0 text-center">
                <div className="font-mono text-[10px] tracking-[0.24em] text-ink/55 uppercase">
                  Best of {BEST_OF}
                </div>
                <div className="font-display text-xl leading-none text-ink uppercase sm:text-3xl">
                  Round {hud.round}
                </div>
                <div
                  className={
                    "mt-1 font-mono text-[10px] tracking-[0.2em] uppercase " +
                    (hud.phase === "sim" ? "text-rubric" : "text-ink/55")
                  }
                >
                  {hud.phase === "sim"
                    ? "sliding…"
                    : hud.turn === "p"
                      ? "your serve"
                      : "rival's serve"}
                </div>
              </div>

              <div className="min-w-0 text-right">
                <div className="font-mono text-[10px] tracking-[0.28em] text-rubric uppercase">
                  Rival
                </div>
                <div className="truncate font-display text-lg leading-none tracking-wide text-ink uppercase sm:text-2xl">
                  {hud.fName}
                </div>
                <div className="mt-1.5 flex justify-end">
                  <Pips n={hud.score.f} tone="rubric" />
                </div>
              </div>
            </div>

            {/* canvas */}
            <div className="relative">
              <canvas
                ref={canvasRef}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                className="mx-auto block w-full cursor-crosshair border-2 border-ink/70 shadow-[0_14px_34px_-16px_rgba(0,0,0,0.9)] touch-none select-none"
                style={{ aspectRatio: `${WW} / ${WH}`, maxWidth: "min(100%, calc(70vh * 1.4737))" }}
                aria-label="Pen fight arena: drag back from your blue pen and release to flick it at the rival"
              />

              {/* round / match stamp */}
              {hud.message && hud.phase === "round" && (
                <div
                  key={hud.message + hud.round}
                  className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
                >
                  <div
                    className={
                      "ink-in -rotate-3 border-4 px-6 py-2 text-center backdrop-blur-[1px] " +
                      (hud.message === "RING OUT!"
                        ? "border-ball bg-paper/85 text-ball"
                        : "border-rubric bg-paper/85 text-rubric")
                    }
                  >
                    <div className="font-display text-3xl leading-none tracking-wide uppercase sm:text-5xl">
                      {hud.message}
                    </div>
                    <div className="mt-1 font-mono text-[10px] tracking-[0.2em] uppercase opacity-80">
                      {hud.messageSub}
                    </div>
                  </div>
                </div>
              )}

              {/* start card */}
              {!started && (
                <div className="absolute inset-0 flex items-center justify-center bg-desk-deep/55 p-4 backdrop-blur-[2px]">
                  <div className="sheet w-full max-w-md rounded-[2px] p-5 text-center sm:p-6">
                    <div className="font-mono text-[10px] tracking-[0.3em] text-rubric uppercase">
                      Fourth period · the desk is yours
                    </div>
                    <h3 className="mt-1 font-display text-3xl leading-none text-ink uppercase sm:text-4xl">
                      Pick your pen
                    </h3>
                    <p className="mx-auto mt-2 max-w-xs font-hand text-lg leading-tight text-ink/75">
                      heavier pens hit harder, lighter pens slide further — pick a temperament
                    </p>
                    <div className="mt-4 grid gap-2">
                      {PENS.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => onPenChange(p)}
                          className={
                            "group flex items-center justify-between gap-3 border-2 px-3 py-2 text-left transition " +
                            (p.id === pen.id
                              ? "border-ball bg-ball/10"
                              : "border-ink/20 hover:border-ink/60 hover:bg-highlight/30")
                          }
                        >
                          <span className="min-w-0">
                            <span className="block font-display text-base leading-none tracking-wide text-ink uppercase">
                              {p.name}
                            </span>
                            <span className="block font-mono text-[10px] tracking-[0.16em] text-ink/55 uppercase">
                              {p.sub}
                            </span>
                          </span>
                          <span
                            className="h-6 w-6 shrink-0 rounded-full border-2 border-ink/40"
                            style={{ background: p.ink }}
                          />
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={beginMatch}
                      className="mt-4 w-full bg-ink px-5 py-3 font-display text-lg tracking-[0.14em] text-paper uppercase transition hover:bg-ball focus:outline-none focus-visible:ring-4 focus-visible:ring-highlight"
                    >
                      Start the match ▸
                    </button>
                  </div>
                </div>
              )}

              {/* match over */}
              {started && hud.phase === "match" && (
                <div className="absolute inset-0 flex items-center justify-center bg-desk-deep/60 p-4 backdrop-blur-[2px]">
                  <div className="sheet max-w-md rounded-[2px] p-6 text-center">
                    <div
                      className={
                        "font-display text-4xl leading-none uppercase sm:text-5xl " +
                        (hud.winner === "p" ? "text-ball" : "text-rubric")
                      }
                    >
                      {hud.winner === "p" ? "You own the desk" : "Rival takes it"}
                    </div>
                    <div className="mt-2 font-mono text-sm tracking-[0.2em] text-ink/70">
                      {hud.score.p} — {hud.score.f}
                    </div>
                    <p className="mt-3 font-hand text-xl leading-tight text-ink/80">
                      {hud.winner === "p"
                        ? "three rounds, no erasers, no excuses. sign the page."
                        : "the ink is still wet. run it back."}
                    </p>
                    <button
                      onClick={beginMatch}
                      className="mt-4 w-full bg-rubric px-5 py-3 font-display text-lg tracking-[0.14em] text-paper uppercase transition hover:bg-ink focus:outline-none focus-visible:ring-4 focus-visible:ring-highlight"
                    >
                      Rematch ▸
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* HUD bottom */}
            <div className="mt-3 flex items-center gap-4 border-t-2 border-ink/15 pt-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between">
                  <span className="font-mono text-[10px] tracking-[0.24em] text-ink/55 uppercase">
                    Flick power
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-ink">
                    {String(Math.round(hud.power * 100)).padStart(3, "0")}%
                  </span>
                </div>
                <div className="mt-1 h-3 w-full border-2 border-ink/30 bg-paper-deep/60">
                  <div
                    className={
                      "h-full transition-[width] duration-75 " +
                      (hud.power > 0.85 ? "bg-rubric" : "bg-ball")
                    }
                    style={{ width: `${Math.round(hud.power * 100)}%` }}
                  />
                </div>
              </div>
              <div className="hidden max-w-[46%] text-right font-hand text-lg leading-tight text-rubric sm:block">
                {yourTurn
                  ? aiming
                    ? "let it go —"
                    : "drag back from your pen, then release"
                  : hud.phase === "sim"
                    ? "watch the ink fly…"
                    : hud.phase === "match"
                      ? "match over — rematch?"
                      : "rival is lining it up…"}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── referee's log ─────────────────────────────────────────── */}
      <div className="mx-auto mt-5 w-full max-w-[1180px]">
        <div className="flex items-center gap-3">
          <span className="font-mono text-[10px] tracking-[0.3em] text-highlight uppercase">
            Referee's log
          </span>
          <span className="h-px flex-1 bg-highlight/30" />
        </div>
        <ul className="mt-2 grid gap-1">
          {hud.log.length === 0 && (
            <li className="font-hand text-lg text-paper/55">nothing called yet — first flick pending</li>
          )}
          {hud.log.map((l, i) => (
            <li
              key={l.id}
              className={
                "font-hand text-lg leading-snug transition-opacity " +
                (i === 0 ? "opacity-100" : "opacity-55") +
                (l.kind === "you"
                  ? " text-highlight"
                  : l.kind === "rival"
                    ? " text-[#ff9a8f]"
                    : " text-paper/75")
              }
            >
              <span className="mr-2 font-mono text-[10px] tracking-widest opacity-60">
                {String(hud.log.length - i).padStart(2, "0")}
              </span>
              {l.text}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
