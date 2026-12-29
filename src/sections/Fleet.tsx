import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Still } from "../components/Still";
import { useCapabilities } from "../hooks/useCapabilities";
import type { MachineId } from "../three/machines";
import type { Turntable } from "../three/turntable";

const FLEET: { id: MachineId; brand: string; kind: string }[] = [
  { id: "hatch", brand: "Dongfeng", kind: "Electric hatchbacks" },
  { id: "tractor", brand: "John Deere", kind: "Tractors" },
  { id: "offroader", brand: "MHero", kind: "Electric off-roaders" },
  { id: "suv", brand: "Mahindra & Mahindra", kind: "SUVs and pickups" },
  { id: "excavator", brand: "TATA Hitachi", kind: "Excavators" },
  { id: "crossover", brand: "Forthing", kind: "Electric SUVs" },
  { id: "tipper", brand: "HYVA", kind: "Tippers" },
  { id: "bike", brand: "Revolt EV", kind: "Electric motorcycles" },
  { id: "tyre", brand: "BKT Tyres", kind: "Off-highway tyres" },
];

function Arrow({ label, flip = false, onClick }: { label: string; flip?: boolean; onClick: () => void }) {
  return (
    <button type="button" className="btn btn-ghost shrink-0 !px-5" aria-label={label} onClick={onClick}>
      <svg viewBox="0 0 28 20" width="28" height="20" aria-hidden className={flip ? "-scale-x-100" : undefined}>
        <path d="M2 10h22M16 2.500 24 10l-8 7.500" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </button>
  );
}

export function Fleet() {
  const { webgl } = useCapabilities();
  const [active, setActive] = useState<MachineId>("offroader");
  const [ready, setReady] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const table = useRef<Turntable>();
  const activeRef = useRef(active);
  const lastX = useRef<number | null>(null);

  useEffect(() => {
    const cv = canvas.current;
    if (!webgl || !cv) return;
    let dead = false;
    let started = false;
    let near = false;
    const ro = new ResizeObserver(() => table.current?.resize(cv.clientWidth, cv.clientHeight));
    const io = new IntersectionObserver(
      async ([e]) => {
        near = e.isIntersecting;
        if (near && !started) {
          started = true;
          const { Turntable } = await import("../three/turntable");
          if (dead) return;
          let t: Turntable;
          try {
            t = new Turntable(cv, false);
          } catch {
            return; // no WebGL: the still stays
          }
          t.resize(cv.clientWidth, cv.clientHeight);
          t.show(activeRef.current);
          await t.warm();
          if (dead) return t.dispose();
          t.show(activeRef.current);
          table.current = t;
          setReady(true);
        }
        table.current?.run(near);
      },
      { rootMargin: "150px" },
    );
    ro.observe(cv);
    io.observe(cv);
    return () => {
      dead = true;
      ro.disconnect();
      io.disconnect();
      table.current?.dispose();
      table.current = undefined;
      setReady(false);
    };
  }, [webgl]);

  const pick = (id: MachineId, dir: 1 | -1 = 1) => {
    setActive(id);
    activeRef.current = id;
    table.current?.show(id, dir);
  };
  const step = (dir: 1 | -1) => {
    const i = FLEET.findIndex((f) => f.id === activeRef.current);
    pick(FLEET[(i + dir + FLEET.length) % FLEET.length].id, dir);
  };
  const release = () => {
    lastX.current = null;
    table.current?.grab(false);
  };
  const move = (e: PointerEvent) => {
    if (lastX.current === null) return;
    table.current?.drag((e.clientX - lastX.current) * 0.009);
    lastX.current = e.clientX;
  };
  const current = FLEET.find((f) => f.id === active)!;

  return (
    <section className="field-marigold sect lg:!py-16" aria-labelledby="fleet-heading">
      <div className="wrap grid items-center gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-16">
        {/* on phones the stand sits between the intro and the list, so a tap shows its result */}
        <div className="max-lg:contents">
          <h2 id="fleet-heading" className="t-2 max-w-[12ch]">
            Brands I've worked with.
          </h2>
          <p className="lede max-w-[38ch] lg:mt-5">
            From electric hatchbacks to excavators, each one with sales to measure. Pick one and it drives in.
          </p>
          <div className="max-lg:order-3 lg:mt-6" role="group" aria-label="Choose a brand to see its machine">
            {FLEET.map((f) => (
              <button key={f.id} type="button" className="fleet-item" aria-pressed={active === f.id} onClick={() => pick(f.id)}>
                <span className="fleet-name">{f.brand}</span>
                <span className="text-right font-medium">{f.kind}</span>
              </button>
            ))}
          </div>
          <p className="font-medium max-lg:order-4 lg:mt-4">Also SERES, EGT and Kaifeng.</p>
        </div>
        <div className="max-lg:order-2">
        <div className="relative aspect-[1/0.8] w-full touch-pan-y select-none lg:aspect-[1/0.92]">
          {!ready && (
            <Still
              name={active}
              width={900}
              height={760}
              alt={`3D model for ${current.brand}: ${current.kind.toLowerCase()}`}
              className="absolute inset-0 h-full w-full object-contain p-[8%]"
            />
          )}
          <canvas
            ref={canvas}
            role="img"
            aria-label={`3D model for ${current.brand}: ${current.kind.toLowerCase()}. Drag to turn it.`}
            className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
            onPointerDown={(e) => {
              lastX.current = e.clientX;
              e.currentTarget.setPointerCapture(e.pointerId);
              table.current?.grab(true);
            }}
            onPointerMove={move}
            onPointerUp={release}
            onPointerCancel={release}
          />
        </div>
        <div className="mx-auto mt-2 flex max-w-[34rem] items-center justify-between gap-4">
          <Arrow label="Previous machine" flip onClick={() => step(-1)} />
          <p className="text-center" aria-live="polite">
            <span className="t-3 block">{current.brand}</span>
            <span className="font-medium">{ready ? "Drag to turn it" : current.kind}</span>
          </p>
          <Arrow label="Next machine" onClick={() => step(1)} />
        </div>
        </div>
      </div>
    </section>
  );
}
