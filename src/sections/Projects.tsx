import { useEffect, useRef, useState, type PointerEvent, type ReactNode, type RefObject } from "react";
import { Still } from "../components/Still";
import { dataCaseStudies, type CaseStudy } from "../data/content";
import { useCapabilities } from "../hooks/useCapabilities";
import type { ExhibitId, Exhibits } from "../three/exhibits";

type Engine = RefObject<Exhibits | null>;

/** One pressed-or-not choice in a row of choices. */
function Choices({ label, options, value, onPick }: { label: string; options: string[]; value: number; onPick: (i: number) => void }) {
  return (
    <div role="group" aria-label={label} className="choices">
      {options.map((o, i) => (
        <button key={o} type="button" aria-pressed={value === i} onClick={() => onPick(i)} className="choice">
          {o}
        </button>
      ))}
    </div>
  );
}

/* ---- the four things to play with ---- */

const VIEWS = [
  { who: "CEO", sees: "The whole company: every line stacked, stage by stage." },
  { who: "Sales Head", sees: "All five lines side by side, to see which one is slipping." },
  { who: "Department head", sees: "Their own line, and nothing else." },
];
function SalesPlay({ engine }: { engine: Engine }) {
  const [v, setV] = useState(0);
  return (
    <>
      <p className="play-title">Log in as</p>
      <Choices label="Log in as" options={VIEWS.map((x) => x.who)} value={v} onPick={(i) => (setV(i), engine.current?.set("sales", i))} />
      <p className="play-note" aria-live="polite">
        {VIEWS[v].sees} Point at or tap a bar to read it. Sample numbers.
      </p>
    </>
  );
}

function ReportPlay({ engine }: { engine: Engine }) {
  const [m, setM] = useState(480);
  const time = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
  const sent = m >= 600;
  return (
    <>
      <label className="block">
        <span className="play-title flex items-baseline justify-between">
          Drag the morning to 10:00 <span className="num text-3xl">{time}</span>
        </span>
        <input
          type="range"
          min={360}
          max={600}
          step={5}
          value={m}
          aria-valuetext={`${time} AM`}
          onChange={(e) => (setM(+e.target.value), engine.current?.set("report", +e.target.value))}
          className="slider"
        />
      </label>
      <p className="play-note" aria-live="polite">
        {sent ? "Sent. It's in leadership's inbox, and nobody had to build it." : "The day's numbers are still coming in."}
      </p>
    </>
  );
}

const ROLES = [
  { who: "Pet owner", gets: "Books a vet to the house and keeps the pet's ID and health records on their phone." },
  { who: "Vet", gets: "Has their own app for home visits and health records." },
  { who: "Rider", gets: "Delivers what owners order from the shops." },
  { who: "Shop", gets: "Sells pet supplies, with Khalti payments in test mode." },
  { who: "Care centre", gets: "Has its own account on the same platform." },
  { who: "Admin", gets: "Runs the whole thing from a web dashboard." },
];
function PetsPlay({ engine }: { engine: Engine }) {
  const [r, setR] = useState(0);
  const [fed, setFed] = useState(0);
  return (
    <>
      <p className="play-title">Six kinds of user, one platform</p>
      <Choices label="Choose a user" options={ROLES.map((x) => x.who)} value={r} onPick={(i) => (setR(i), engine.current?.set("pets", i))} />
      <p className="play-note" aria-live="polite">
        {ROLES[r].gets}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-sm" onClick={() => (setFed(fed + 1), engine.current?.feed("pets"))}>
          Feed the dog
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => engine.current?.poke("pets")}>
          Pet the dog
        </button>
      </div>
      <p className="mt-3 min-h-[1.5em]" aria-live="polite">
        {fed === 0 ? "" : fed < 5 ? `${fed} ${fed === 1 ? "biscuit" : "biscuits"} so far.` : `${fed} biscuits. Still says it's hungry.`}
      </p>
    </>
  );
}

function TrafficPlay({ engine, onNight }: { engine: Engine; onNight: (n: boolean) => void }) {
  const [h, setH] = useState(8);
  const [rain, setRain] = useState(0);
  const go = (hour: number, wet: number) => {
    setH(hour);
    setRain(wet);
    engine.current?.set("traffic", hour, wet);
    onNight(hour < 6 || hour > 18);
  };
  const time = `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
  return (
    <>
      <label className="block">
        <span className="play-title flex items-baseline justify-between">
          Hour of the day <span className="num text-3xl">{time}</span>
        </span>
        <input type="range" min={0} max={23} value={h} aria-valuetext={time} onChange={(e) => go(+e.target.value, rain)} className="slider" />
      </label>
      <div className="mt-2">
        <Choices label="Weather" options={["Clear", "Rain"]} value={rain} onPick={(i) => go(h, i)} />
      </div>
      <p className="play-note">A sketch of the question, not the model's output.</p>
    </>
  );
}

const SHOW: Record<string, { ex: ExhibitId; field: string; alt: string }> = {
  "maw-vriddhi-sales-intelligence": { ex: "sales", field: "field-mint", alt: "3D bar chart of sales by stage. Drag to turn it." },
  "automated-executive-reporting": { ex: "report", field: "field-sky", alt: "3D alarm clock beside a report that fills up through the morning. Drag to turn it." },
  pawsewa: { ex: "pets", field: "field-red on-red", alt: "3D dog that follows the pointer. Click to pet it." },
  "traffic-prediction": { ex: "traffic", field: "field-mist", alt: "3D road with moving traffic. Drag to turn it." },
};

function Project({ study, engine, live, flip, detail }: { study: CaseStudy; engine: Engine; live: boolean; flip: boolean; detail: boolean }) {
  const show = SHOW[study.id];
  const view = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [night, setNight] = useState(false);
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null);
  const drag = useRef<{ x: number; moved: number } | null>(null);

  useEffect(() => {
    const cv = view.current, en = engine.current;
    if (!live || !cv || !en) return;
    en.attach(show.ex, cv, () => setReady(true));
    const ro = new ResizeObserver(() => en.resize(show.ex));
    const io = new IntersectionObserver(([e]) => en.show(show.ex, e.isIntersecting), { rootMargin: "200px" });
    ro.observe(cv);
    io.observe(cv);
    return () => {
      ro.disconnect();
      io.disconnect();
      setReady(false);
    };
  }, [live, engine, show.ex]);

  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - b.left, y = e.clientY - b.top;
    const text = engine.current?.point(show.ex, (x / b.width) * 2 - 1, 1 - (y / b.height) * 2, true) ?? "";
    setTip(text ? { text, x, y } : null);
    if (drag.current) {
      const dx = e.clientX - drag.current.x;
      drag.current.x = e.clientX;
      drag.current.moved += Math.abs(dx);
      engine.current?.drag(show.ex, dx * 0.007);
    }
  };

  const release = () => {
    engine.current?.point(show.ex, 0, 0, false);
    setTip(null);
  };

  let play: ReactNode = null;
  if (show.ex === "sales") play = <SalesPlay engine={engine} />;
  if (show.ex === "report") play = <ReportPlay engine={engine} />;
  if (show.ex === "pets") play = <PetsPlay engine={engine} />;
  if (show.ex === "traffic") play = <TrafficPlay engine={engine} onNight={setNight} />;

  return (
    <article id={study.id} className={`exhibit ${night ? "field-ink on-ink" : show.field}`}>
      <div className={`wrap exhibit-grid ${flip ? "exhibit-flip" : ""}`}>
        <div className="exhibit-view">
          {!ready && study.model && <Still name={study.model} width={900} height={760} className="absolute inset-0 h-full w-full object-contain p-[6%]" />}
          <canvas
            ref={view}
            role="img"
            aria-label={show.alt}
            className="absolute inset-0 h-full w-full cursor-grab touch-pan-y active:cursor-grabbing"
            onPointerDown={(e) => {
              drag.current = { x: e.clientX, moved: 0 };
              e.currentTarget.setPointerCapture(e.pointerId);
              move(e);
            }}
            onPointerMove={move}
            onPointerUp={() => {
              if (drag.current && drag.current.moved < 6) engine.current?.poke(show.ex);
              drag.current = null;
            }}
            onPointerCancel={() => (drag.current = null)}
            onPointerLeave={(e) => {
              // a tapped label stays until the next tap or control
              if (e.pointerType !== "touch") release();
            }}
          />
          {tip && (
            <p className="exhibit-tip" style={{ left: tip.x, top: tip.y }}>
              {tip.text}
            </p>
          )}
        </div>
        <div className="exhibit-copy">
          <h3 className="t-2">{study.title}</h3>
          {detail && <p className="mt-4">{study.problem}</p>}
          <p className="mt-4">{detail ? study.solution : study.short}</p>
          {detail && <p className="mt-4 font-semibold">{study.outcome}</p>}
          {live && <div className="play" onClick={release}>{play}</div>}
          <div className="mt-6 flex flex-wrap items-baseline gap-x-8 gap-y-2">
            {study.figures?.map((f) => (
              <p key={f.label}>
                <span className="num mr-2 text-2xl">{f.value}</span>
                {f.label}
              </p>
            ))}
          </div>
          {detail && <p className="mt-4">Built with {study.technology.join(", ")}.</p>}
          {study.href && (
            <a href={study.href} target="_blank" rel="noopener noreferrer" className="link mt-5 inline-block text-lg font-bold">
              {study.linkLabel ?? "Open the site"}
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

/** Each project is a live scene whose controls act out what the project does. */
export function Projects({ studies = dataCaseStudies, detail = false }: { studies?: CaseStudy[]; detail?: boolean }) {
  const { webgl, reducedMotion } = useCapabilities();
  const root = useRef<HTMLDivElement>(null);
  const engine = useRef<Exhibits | null>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (!webgl || reducedMotion || !root.current) return;
    let dead = false;
    const io = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting || engine.current) return;
        io.disconnect();
        const [{ Exhibits }] = await Promise.all([import("../three/exhibits"), document.fonts.load("800 40px 'Anek Latin'")]);
        if (dead) return;
        try {
          engine.current = new Exhibits();
          setLive(true);
        } catch {
          /* no WebGL: the stills stay */
        }
      },
      { rootMargin: "900px" },
    );
    io.observe(root.current);
    return () => {
      dead = true;
      io.disconnect();
      engine.current?.dispose();
      engine.current = null;
      setLive(false);
    };
  }, [webgl, reducedMotion]);

  return (
    <div ref={root}>
      {studies.map((s, i) => (
        <Project key={s.id} study={s} engine={engine} live={live} flip={i % 2 === 1} detail={detail} />
      ))}
    </div>
  );
}
