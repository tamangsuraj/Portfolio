import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { experience, identity } from "../data/content";
import { useCapabilities } from "../hooks/useCapabilities";
import type { RoadWorld } from "../three/road";

const stops = [...experience].reverse();

/**
 * Hero and career in one scene. The stage is sticky; the copy scrolls over it
 * one screen per stop, and scroll position drives the car. Without WebGL, or
 * with reduced motion, the poster stays and the copy reads as a plain list.
 */
export function Journey() {
  const { webgl } = useCapabilities();
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = root.current, cv = canvas.current;
    if (!webgl || !el || !cv) return;
    let world: RoadWorld | undefined;
    let dead = false;
    const off: (() => void)[] = [];

    const boot = async () => {
      const [{ RoadWorld }] = await Promise.all([import("../three/road"), document.fonts.load("800 104px 'Anek Latin'")]);
      if (dead) return;
      world = new RoadWorld(cv, document.documentElement.clientWidth < 900);
      world.resize(cv.clientWidth, cv.clientHeight);
      await world.build(() => !dead);
      if (dead) return;
      const measure = () => {
        const h = cv.clientHeight || 1;
        return Math.min(stops.length, Math.max(0, -el.getBoundingClientRect().top / h));
      };
      const size = () => world!.resize(cv.clientWidth, cv.clientHeight);
      const scroll = () => (world!.scroll = measure());
      const point = (e: PointerEvent) =>
        e.pointerType === "mouse" && world!.point((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
      size();
      world.jump(measure());
      world.onFirstFrame = () => (cv.dataset.ready = "true");
      const ro = new ResizeObserver(size);
      ro.observe(cv);
      const io = new IntersectionObserver(([e]) => (e.isIntersecting ? world!.start() : world!.stop()));
      io.observe(el);
      addEventListener("scroll", scroll, { passive: true });
      addEventListener("pointermove", point, { passive: true });
      off.push(() => {
        ro.disconnect();
        io.disconnect();
        removeEventListener("scroll", scroll);
        removeEventListener("pointermove", point);
      });
    };
    // let the first paint and hydration finish before building the hills
    const id = window.setTimeout(() => boot().catch(() => undefined /* no WebGL: the poster stays */), 60);
    return () => {
      dead = true;
      clearTimeout(id);
      off.forEach((f) => f());
      world?.dispose();
      delete cv.dataset.ready;
    };
  }, [webgl]);

  return (
    <section ref={root} className="journey" aria-label="Introduction and career">
      <div className="journey-stage" aria-hidden>
        <picture>
          <source media="(max-width: 899px)" srcSet="/img/road-tall.webp" />
          <img src="/img/road-wide.webp" alt="" width={1920} height={1080} {...{ fetchpriority: "high" }} />
        </picture>
        <canvas ref={canvas} />
      </div>

      <div className="journey-copy">
        <div className="journey-hero wrap">
          <h1 className="journey-name">
            Suraj <br className="lg:hidden" />
            Tamang
          </h1>
          <p className="lede mt-5 max-w-[34ch] font-medium lg:mt-7">
            {identity.role} at {identity.employer}, Kathmandu. {identity.tagline}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={identity.resume} download className="btn">
              Download CV
            </a>
            <Link to="/work/" className="btn btn-ghost">
              See the work
            </Link>
          </div>
        </div>

        <h2 className="sr-only">Career so far, oldest first</h2>
        <ol>
          {stops.map((job) => (
            <li key={job.company} className="stop wrap">
              <article className="stop-panel">
                <p className="font-semibold text-red">{job.period.replace(" – ", " to ").replace("Present", "now")}</p>
                <h3 className="t-3 mt-1">{job.company}</h3>
                <p className="font-medium">{job.role}</p>
                <ul className="mt-4 space-y-2 leading-snug">
                  {job.points.slice(0, 2).map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                {job.status === "running" && (
                  <Link to="/about/" className="link mt-4 inline-block font-semibold">
                    Read the full career history
                  </Link>
                )}
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
