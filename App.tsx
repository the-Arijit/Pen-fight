import { useEffect, useState } from "react";
import Arena from "./components/Arena";
import { PENS, type PenType } from "./game/penfight";

/* ── scroll reveal ────────────────────────────────────────────────────────── */
function useReveal() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll("[data-reveal]"));
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -6% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

/* ── the wordmark: a nib, drawn ───────────────────────────────────────────── */
function NibMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
      <path
        d="M22 3 L34 26 C34 34 29 39 22 41 C15 39 10 34 10 26 Z"
        fill="currentColor"
        opacity="0.14"
      />
      <path
        d="M22 3 L34 26 C34 34 29 39 22 41 C15 39 10 34 10 26 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M22 14 L22 33" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="22" cy="27" r="3.6" fill="currentColor" />
    </svg>
  );
}

function PenGlyph({ p }: { p: PenType }) {
  const dark = p.id === "mont";
  return (
    <svg viewBox="0 0 260 44" className="h-11 w-full" aria-hidden="true">
      <ellipse cx="134" cy="38" rx="112" ry="5" fill="#16233f" opacity="0.14" />
      <rect x="16" y="12" width="176" height="20" rx="9" fill={p.barrel} stroke="#16233f" strokeWidth="1.6" />
      <rect x="16" y="12" width="176" height="7" rx="3.5" fill="#ffffff" opacity={dark ? 0.22 : 0.65} />
      <rect x="166" y="12" width="26" height="20" rx="5" fill={p.trim} />
      <rect x="34" y="12" width="4" height="20" fill="#16233f" opacity="0.7" />
      <rect x="42" y="12" width="3" height="20" fill="#16233f" opacity="0.5" />
      <path d="M192 13 L232 19 L244 22 L232 25 L192 31 Z" fill="#cbced4" stroke="#16233f" strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="237" cy="22" r="3.4" fill={p.ink} />
      <path d="M60 18 H176" stroke="#16233f" strokeWidth="2" opacity="0.18" strokeLinecap="round" />
    </svg>
  );
}

function Bar({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-14 font-mono text-[10px] tracking-[0.16em] text-ink/55 uppercase">
        {label}
      </span>
      <span className="flex gap-[3px]">
        {Array.from({ length: 10 }).map((_, i) => (
          <span
            key={i}
            className={
              "h-3.5 w-1.5 " + (i < value ? "bg-ink" : "bg-ink/15")
            }
          />
        ))}
      </span>
      <span className="font-mono text-[10px] tabular-nums text-ink/45">{value}</span>
    </div>
  );
}

/* ── ladder data ──────────────────────────────────────────────────────────── */
const LADDER = [
  { rank: "01", handle: "inkbandit_", pen: "Meisterstück 149", ink: "41.2", wl: "27–4", streak: "W11", grade: "A+" },
  { rank: "02", handle: "graphitegoblin", pen: "Tombow Mono", ink: "12.9", wl: "24–8", streak: "W3", grade: "A" },
  { rank: "03", handle: "fourth_period", pen: "BIC Cristal", ink: "88.4", wl: "21–11", streak: "L1", grade: "A−" },
  { rank: "04", handle: "margin_note", pen: "BIC Cristal", ink: "63.7", wl: "19–12", streak: "W2", grade: "B+" },
  { rank: "05", handle: "blotter_88", pen: "Meisterstück 149", ink: "37.5", wl: "17–14", streak: "W1", grade: "B" },
  { rank: "06", handle: "tippex_terror", pen: "Tombow Mono", ink: "09.1", wl: "14–16", streak: "L4", grade: "B−" },
  { rank: "07", handle: "quietkid_quiet", pen: "BIC Cristal", ink: "52.0", wl: "12–18", streak: "L2", grade: "C+" },
  { rank: "08", handle: "lefty_lament", pen: "Tombow Mono", ink: "18.6", wl: "09–22", streak: "L6", grade: "C" },
];

const RULES = [
  {
    n: "01",
    t: "The flick",
    b: "Drag back from your own pen and let go. The length of the pull sets power; the direction sets the line. Pull from below the barrel and the pen leaves spinning clockwise — spin is how you carve around a guard.",
  },
  {
    n: "02",
    t: "The sheet",
    b: "The squared page is the ring. There are no walls to bounce off — cross the margin, the header rule, or the far edge and you are off the page. Over-flick and you will send yourself over on the first shot.",
  },
  {
    n: "03",
    t: "The clack",
    b: "On contact the pens trade momentum. Hit a rival square and it slides; hit it off-centre and translation becomes rotation, which is how a glancing blow walks a pen sideways toward the edge.",
  },
  {
    n: "04",
    t: "The serve",
    b: "You open every round. Miss, and the rival gets a clean run at you while you are still drifting. The first flick of a round is worth more than the last.",
  },
  {
    n: "05",
    t: "The count",
    b: "First to three rounds takes the match. Both pens off together is a double ring-out: nobody scores, the page is wiped, and you go again.",
  },
];

const MARQUEE = [
  "Ink wars",
  "No erasers",
  "Three rounds, no mercy",
  "Respect the margin",
  "Sign the page",
  "Fourth period",
];

export default function App() {
  useReveal();
  const [pen, setPen] = useState<PenType>(PENS[0]);

  return (
    <div className="desk-surface min-h-screen text-ink">
      {/* ── masthead ───────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-highlight/25 bg-desk-deep/92 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6">
          <a href="#top" className="group flex items-center gap-2.5">
            <NibMark className="h-7 w-7 text-highlight" />
            <span className="font-display text-lg leading-none tracking-[0.06em] text-paper uppercase">
              Pen Fight
              <span className="ml-2 text-[#ff8f83]">Ink Wars</span>
            </span>
          </a>
          <nav className="flex items-center gap-4 sm:gap-6">
            {[
              ["Arena", "#arena"],
              ["Roster", "#roster"],
              ["Rules", "#rules"],
              ["Ladder", "#ladder"],
            ].map(([label, href]) => (
              <a
                key={href}
                href={href}
                className="font-mono text-[11px] tracking-[0.18em] text-paper/70 uppercase transition hover:text-highlight focus:outline-none focus-visible:text-highlight"
              >
                {label}
              </a>
            ))}
            <span className="hidden font-mono text-[11px] tracking-[0.18em] text-highlight/70 uppercase md:inline">
              Recess in 04:12
            </span>
          </nav>
        </div>
      </header>

      {/* ── hero ───────────────────────────────────────────────────── */}
      <section id="top" className="relative overflow-hidden px-4 pt-10 pb-14 sm:px-6 sm:pt-16">
        <div className="mx-auto grid max-w-[1400px] items-start gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-0">
          {/* type sheet */}
          <div
            data-reveal
            className="sheet relative z-10 rounded-[3px] px-6 pt-8 pb-9 sm:px-10 sm:pt-10 lg:py-12 lg:pr-16"
          >
            <div className="absolute top-0 bottom-0 left-8 hidden w-px bg-rubric/50 lg:block" />
            <div className="lg:pl-10">
              <p className="font-mono text-[10px] tracking-[0.3em] text-rubric uppercase sm:text-[11px]">
                Graph-paper arena · est. fourth period · no erasers
              </p>
              <h1 className="mt-3 font-display leading-[0.82] tracking-[0.01em] uppercase">
                <span className="block text-[clamp(56px,11vw,132px)] text-ink">Pen Fight</span>
                <span
                  className="block text-[clamp(56px,11vw,132px)] text-transparent"
                  style={{ WebkitTextStroke: "3px #b3261e" }}
                >
                  Ink Wars
                </span>
              </h1>
              <div className="mt-6 max-w-md border-t-2 border-ink/15 pt-5">
                <p className="text-[17px] leading-relaxed text-ink/80 sm:text-lg">
                  Two pens. One sheet. No mercy. Drag back, release, and send your rival clean
                  off the margin — then defend the page on their serve.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <a
                    href="#arena"
                    className="bg-ink px-6 py-3.5 font-display text-lg tracking-[0.12em] text-paper uppercase transition hover:bg-ball focus:outline-none focus-visible:ring-4 focus-visible:ring-highlight"
                  >
                    Take the desk ▸
                  </a>
                  <a
                    href="#rules"
                    className="font-mono text-[11px] tracking-[0.2em] text-ink/70 uppercase underline decoration-rubric decoration-2 underline-offset-4 transition hover:text-rubric"
                  >
                    Read the house rules
                  </a>
                </div>

                <div className="mt-7 hidden items-center gap-2 sm:flex">
                  <p className="note text-2xl -rotate-1">aim back, let go, watch it spin</p>
                  <svg
                    viewBox="0 0 190 74"
                    className="h-14 w-36 shrink-0 text-rubric"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 8 C64 4 126 20 168 54"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                    <path
                      d="M150 52 L172 58 L164 36"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-3 border-t-2 border-dashed border-ink/25 pt-5">
                  {[
                    ["3", "pens in the case"],
                    ["Best of 3", "rounds to the match"],
                    ["1", "sheet, no walls"],
                  ].map(([k, v]) => (
                    <div key={v}>
                      <dt className="font-display text-2xl leading-none text-ball uppercase">
                        {k}
                      </dt>
                      <dd className="mt-1 font-mono text-[10px] tracking-[0.16em] text-ink/55 uppercase">
                        {v}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>

          {/* taped photograph */}
          <div data-reveal className="relative lg:-ml-12 lg:mt-14">
            <div className="tape -top-4 left-8 -rotate-6" />
            <div className="tape -bottom-4 right-10 rotate-3" />
            <figure className="relative rotate-[-1.4deg] bg-desk-deep p-2 shadow-[0_30px_60px_-24px_rgba(0,0,0,0.85)]">
              <div
                className="aspect-[3/2] w-full overflow-hidden"
                style={{ background: "linear-gradient(135deg,#e9e0cb,#cfc4a8)" }}
              >
                <img
                  src="images/hero-clash.jpg"
                  alt="Two ballpoint pens clashing on graph paper amid splatters of blue and red ink"
                  className="h-full w-full object-cover"
                  loading="eager"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = "none";
                  }}
                />
              </div>
              <figcaption className="flex items-baseline justify-between gap-3 px-1 pt-2 pb-1">
                <span className="font-hand text-lg text-paper/85">
                  contact point, round two — the blue one held
                </span>
                <span className="font-mono text-[10px] tracking-[0.18em] text-highlight/80 uppercase">
                  fig. 01
                </span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* ── marquee band ───────────────────────────────────────────── */}
      <div className="relative overflow-hidden border-y-2 border-ink/40 bg-highlight py-2.5">
        <div className="marquee-track">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center">
              {MARQUEE.map((m) => (
                <span
                  key={m + k}
                  className="flex items-center font-display text-2xl tracking-[0.08em] text-ink uppercase sm:text-3xl"
                >
                  {m}
                  <span className="mx-6 text-rubric">★</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ── arena ──────────────────────────────────────────────────── */}
      <section id="arena" className="px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-[1180px]">
          <div data-reveal className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[10px] tracking-[0.3em] text-highlight uppercase">
                01 — the arena
              </p>
              <h2 className="font-display text-[clamp(38px,6vw,74px)] leading-[0.9] text-paper uppercase">
                The desk
              </h2>
            </div>
            <p className="max-w-sm font-hand text-2xl leading-tight text-highlight">
              drag back from your blue pen and release — power, angle, then spin
            </p>
          </div>
          <div data-reveal>
            <Arena pen={pen} onPenChange={setPen} />
          </div>
        </div>
      </section>

      {/* ── roster ─────────────────────────────────────────────────── */}
      <section id="roster" className="px-4 pb-16 sm:px-6">
        <div className="mx-auto max-w-[1180px]">
          <div data-reveal className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[10px] tracking-[0.3em] text-highlight uppercase">
                02 — the pencil case
              </p>
              <h2 className="font-display text-[clamp(38px,6vw,74px)] leading-[0.9] text-paper uppercase">
                Choose your weapon
              </h2>
            </div>
            <p className="max-w-sm font-hand text-2xl leading-tight text-paper/70">
              weight decides the clack, glide decides how far you drift
            </p>
          </div>

          <div data-reveal className="sheet rounded-[3px] px-5 py-6 sm:px-9 sm:py-8">
            <div className="absolute top-0 bottom-0 left-6 hidden w-px bg-rubric/45 sm:block" />
            <div className="divide-y-2 divide-dashed divide-ink/20 sm:pl-6">
              {PENS.map((p) => {
                const on = p.id === pen.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => setPen(p)}
                    aria-pressed={on}
                    className={
                      "group grid w-full grid-cols-1 items-center gap-5 px-2 py-6 text-left transition focus:outline-none focus-visible:ring-4 focus-visible:ring-highlight sm:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] " +
                      (on ? "bg-highlight/35" : "hover:bg-highlight/20")
                    }
                  >
                    <div className="relative">
                      <div className="flex items-baseline gap-3">
                        <h3 className="font-display text-[clamp(26px,3.4vw,42px)] leading-none text-ink uppercase">
                          {p.name}
                        </h3>
                        {on && (
                          <span className="rotate-[-4deg] border-2 border-rubric px-2 py-0.5 font-mono text-[10px] tracking-[0.16em] text-rubric uppercase">
                            in hand
                          </span>
                        )}
                      </div>
                      <p className="mt-1 font-mono text-[10px] tracking-[0.2em] text-ink/55 uppercase">
                        {p.sub}
                      </p>
                      <div className="mt-4 max-w-[300px]">
                        <PenGlyph p={p} />
                      </div>
                    </div>

                    <div>
                      <p className="max-w-md text-[15px] leading-relaxed text-ink/75">{p.blurb}</p>
                      <div className="mt-4 grid gap-2">
                        <Bar label="weight" value={p.bars.weight} />
                        <Bar label="glide" value={p.bars.glide} />
                        <Bar label="bite" value={p.bars.bite} />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="mt-5 pl-2 font-mono text-[10px] tracking-[0.2em] text-ink/50 uppercase sm:pl-6">
              Selected: <span className="text-ball">{pen.name}</span> — your rival counters with{" "}
              {PENS[(PENS.findIndex((x) => x.id === pen.id) + 1) % PENS.length].name}
            </p>
          </div>
        </div>
      </section>

      {/* ── rules ──────────────────────────────────────────────────── */}
      <section id="rules" className="px-4 pb-16 sm:px-6">
        <div className="mx-auto max-w-[1180px]">
          <div data-reveal className="mb-6">
            <p className="font-mono text-[10px] tracking-[0.3em] text-highlight uppercase">
              03 — written in the margin
            </p>
            <h2 className="font-display text-[clamp(38px,6vw,74px)] leading-[0.9] text-paper uppercase">
              House rules
            </h2>
          </div>

          <div data-reveal className="sheet rounded-[3px] px-5 py-8 sm:px-10 sm:py-10">
            <div className="absolute top-0 bottom-0 left-6 hidden w-px bg-rubric/45 sm:block" />
            <ol className="gap-x-12 sm:columns-2 sm:pl-6">
              {RULES.map((r) => (
                <li key={r.n} className="mb-8 break-inside-avoid">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[3px] border-rubric font-display text-lg text-rubric">
                      {r.n}
                    </span>
                    <div>
                      <h3 className="font-display text-2xl leading-none tracking-wide text-ink uppercase">
                        {r.t}
                      </h3>
                      <p className="mt-2 text-[15px] leading-relaxed text-ink/75">{r.b}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-2 border-t-2 border-dashed border-ink/25 pt-5 font-hand text-2xl text-rubric sm:pl-6">
              break rule six and you owe the winner a new cartridge.
            </p>
          </div>
        </div>
      </section>

      {/* ── ladder ─────────────────────────────────────────────────── */}
      <section id="ladder" className="px-4 pb-20 sm:px-6">
        <div className="mx-auto max-w-[1180px]">
          <div data-reveal className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[10px] tracking-[0.3em] text-highlight uppercase">
                04 — gradebook
              </p>
              <h2 className="font-display text-[clamp(38px,6vw,74px)] leading-[0.9] text-paper uppercase">
                The ladder
              </h2>
            </div>
            <p className="font-mono text-[11px] tracking-[0.18em] text-paper/60 uppercase">
              resets every friday · ink measured in millilitres
            </p>
          </div>

          <div data-reveal className="sheet grid-paper overflow-hidden rounded-[3px]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left">
                <thead>
                  <tr className="border-b-2 border-ink/40 bg-paper-deep/70">
                    {["Rank", "Handle", "Pen", "Ink spent", "W–L", "Streak", "Grade"].map((h, i) => (
                      <th
                        key={h}
                        className={
                          "px-3 py-3 font-mono text-[10px] tracking-[0.2em] text-ink/70 uppercase " +
                          (i > 2 ? "text-right" : "")
                        }
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {LADDER.map((r) => (
                    <tr
                      key={r.handle}
                      className="ladder-row border-b border-ink/15 transition-colors last:border-0"
                    >
                      <td className="px-3 py-3 font-display text-xl tabular-nums text-rubric">
                        {r.rank}
                      </td>
                      <td className="px-3 py-3">
                        <span className="font-display text-lg tracking-wide text-ink uppercase">
                          {r.handle}
                        </span>
                      </td>
                      <td className="px-3 py-3 font-mono text-[12px] text-ink/70">{r.pen}</td>
                      <td className="px-3 py-3 text-right font-mono text-[13px] tabular-nums text-ink/80">
                        {r.ink} ml
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-[13px] tabular-nums text-ink">
                        {r.wl}
                      </td>
                      <td
                        className={
                          "px-3 py-3 text-right font-mono text-[13px] tabular-nums " +
                          (r.streak.startsWith("W") ? "text-ball" : "text-rubric")
                        }
                      >
                        {r.streak}
                      </td>
                      <td className="px-3 py-3 text-right font-display text-lg text-ink">
                        {r.grade}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <p className="mt-4 font-hand text-2xl text-highlight">
            your row is waiting — take the desk and write it yourself.
          </p>
        </div>
      </section>

      {/* ── footer ─────────────────────────────────────────────────── */}
      <footer className="border-t border-highlight/20 bg-desk-deep/70 px-4 py-10 sm:px-6">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-3">
            <NibMark className="h-9 w-9 shrink-0 text-highlight" />
            <div>
              <p className="font-display text-xl leading-none tracking-wide text-paper uppercase">
                Pen Fight <span className="text-[#ff8f83]">Ink Wars</span>
              </p>
              <p className="mt-2 max-w-md font-hand text-xl leading-tight text-paper/70">
                drawn on the back of a maths test, fourth period, by someone who should have been
                paying attention.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {[
              ["Arena", "#arena"],
              ["Roster", "#roster"],
              ["Rules", "#rules"],
              ["Ladder", "#ladder"],
            ].map(([l, h]) => (
              <a
                key={h}
                href={h}
                className="font-mono text-[11px] tracking-[0.18em] text-paper/60 uppercase transition hover:text-highlight"
              >
                {l}
              </a>
            ))}
            <span className="font-mono text-[11px] tracking-[0.18em] text-paper/35 uppercase">
              © no. 4 period
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
