import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Still } from "../components/Still";
import { dataServices, webServices, type Service } from "../data/content";
import { useCapabilities } from "../hooks/useCapabilities";
import { CRATES } from "../three/crates";
import type { Exhibits } from "../three/exhibits";

const ALL = [...dataServices, ...webServices];
const NPR = new Intl.NumberFormat("en-NP", { maximumFractionDigits: 0 });

/** Pick services, watch the truck fill up, take the list to the contact form. */
export function Loader() {
  const { webgl, reducedMotion } = useCapabilities();
  const live = webgl && !reducedMotion;
  const view = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Exhibits | null>(null);
  const [ready, setReady] = useState(false);
  const [load, setLoad] = useState<string[]>([]);
  const mask = ALL.reduce((m, s, i) => (load.includes(s.slug) ? m | (1 << i) : m), 0);
  const maskRef = useRef(mask);
  maskRef.current = mask;

  useEffect(() => engine.current?.set("truck", mask), [mask]);

  useEffect(() => {
    const cv = view.current;
    if (!live || !cv) return;
    let dead = false, near = false, started = false;
    const ro = new ResizeObserver(() => engine.current?.resize("truck"));
    const io = new IntersectionObserver(
      async ([e]) => {
        near = e.isIntersecting;
        if (near && !started) {
          started = true;
          const { Exhibits } = await import("../three/exhibits");
          if (dead) return;
          try {
            engine.current = new Exhibits();
          } catch {
            return; // no WebGL: the still stays
          }
          engine.current.attach("truck", cv, () => setReady(true));
          engine.current.set("truck", maskRef.current);
          ro.observe(cv);
        }
        engine.current?.show("truck", near);
      },
      { rootMargin: "300px" },
    );
    io.observe(cv);
    return () => {
      dead = true;
      io.disconnect();
      ro.disconnect();
      engine.current?.dispose();
      engine.current = null;
      setReady(false);
    };
  }, [live]);

  const chosen = ALL.filter((s) => load.includes(s.slug));
  const sum = chosen.reduce((a, s) => a + (s.startingPriceNPR ?? 0), 0);
  const scoped = chosen.filter((s) => !s.startingPriceNPR).length;
  const toggle = (slug: string) => setLoad((l) => (l.includes(slug) ? l.filter((x) => x !== slug) : [...l, slug]));

  const row = (s: Service) => {
    const on = load.includes(s.slug);
    return (
      <li key={s.slug}>
        <button type="button" className="crate-row" aria-pressed={on} onClick={() => toggle(s.slug)}>
          <span className="crate" style={{ background: CRATES[ALL.indexOf(s)] }} aria-hidden />
          <span>
            <span className="t-3 block">{s.name}</span>
            <span className="mt-1 block">{s.summary}</span>
            <span className="mt-1 block font-semibold">
              {s.startingPriceNPR ? `From NPR ${NPR.format(s.startingPriceNPR)}` : "Priced on scope"}, {s.timeline.toLowerCase().replace("–", " to ")}
            </span>
          </span>
          <span className="crate-act">{on ? "Take off" : "Load"}</span>
        </button>
      </li>
    );
  };

  return (
    <section className="sect" aria-labelledby="load-heading">
      <div className="wrap loader">
        <div className="loader-stage">
          <div className="loader-view">
            {!ready && <Still name="tipper" width={900} height={760} className="absolute inset-0 h-full w-full object-contain p-[8%]" />}
            <canvas ref={view} role="img" aria-label={`Truck carrying ${chosen.length} services`} hidden={!live} className="absolute inset-0 h-full w-full" />
          </div>
          <div className="loader-total" aria-live="polite">
            <p>
              <span className="num block text-[clamp(1.5rem,2.4vw,2.2rem)]">
                {!chosen.length ? "Empty truck" : sum ? `From NPR ${NPR.format(sum)}` : "Priced on scope"}
              </span>
              <span className="font-medium max-md:sr-only">
                {!chosen.length
                  ? "Load what you need. The total is a starting price, not a quote."
                  : `${chosen.length} loaded${sum && scoped ? `, ${scoped} of them priced on scope` : ""}. A starting price, not a quote.`}
              </span>
            </p>
            {chosen.length > 0 && (
              <Link to={`/contact/?need=${load.join(",")}`} className="btn btn-sm shrink-0 whitespace-nowrap">
                Send this list
              </Link>
            )}
          </div>
        </div>
        <div>
          <h2 id="load-heading" className="t-2">
            Data and reporting
          </h2>
          <ul className="ledger mt-6">{dataServices.map(row)}</ul>
          <Link to="/services/data/" className="link mt-6 inline-block text-lg font-bold">
            What's included in data work
          </Link>
          <h2 className="t-2 mt-16">Websites</h2>
          <ul className="ledger mt-6">{webServices.map(row)}</ul>
          <Link to="/services/web/" className="link mt-6 inline-block text-lg font-bold">
            What's included in a website
          </Link>
        </div>
      </div>
    </section>
  );
}
