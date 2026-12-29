import { useEffect, useRef, useState } from "react";

const TOTAL = 100;
const GAP = 1.24;

/** Spread the cars that move on evenly through the queue instead of taking the first n. */
const order = Array.from({ length: TOTAL }, (_, i) => (i * 37) % TOTAL);

function Car() {
  return (
    <svg viewBox="0 0 32 20" width="100%" aria-hidden>
      <path
        fill="currentColor"
        d="M2 15V9.5C2 8.7 2.6 8 3.4 8H5l2.3-5.1C7.7 2.3 8.200 2 9 2h9.200c.7 0 1.300.3 1.700.8L23.600 8h4.400c1.700 0 3 1.300 3 3v3.200c0 .5-.3.8-.8.8h-2.300a3.700 3.700 0 0 1-7.300 0h-8a3.700 3.700 0 0 1-7.300 0Z"
      />
      <circle cx="9" cy="15" r="2.500" fill="currentColor" />
      <circle cx="24.300" cy="15" r="2.500" fill="currentColor" />
    </svg>
  );
}

/**
 * A working miniature of the funnel analysis: 100 enquiries, two conversion
 * rates, and which one is worth fixing first.
 */
export function Leak() {
  const [book, setBook] = useState(40);
  const [close, setClose] = useState(65);
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(1000);

  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const booked = Math.round((TOTAL * book) / 100);
  const sold = Math.round((booked * close) / 100);
  const lostEarly = TOTAL - booked;
  const lostLate = booked - sold;

  const plus = (v: number) => Math.min(100, v + 10);
  const gainBook = (TOTAL * plus(book) * close) / 1e4 - (TOTAL * book * close) / 1e4;
  const gainClose = (TOTAL * book * plus(close)) / 1e4 - (TOTAL * book * close) / 1e4;
  const f = (n: number) => n.toFixed(1).replace(/\.0$/, "");
  const verdict =
    Math.abs(gainBook - gainClose) < 0.05
      ? `Ten more points on either step adds ${f(gainBook)} sales. Fix whichever is cheaper.`
      : gainBook > gainClose
        ? `Fix the first step. Ten more points on enquiry to booking adds ${f(gainBook)} sales; the same effort on closing adds ${f(gainClose)}.`
        : `Fix the last step. Ten more points on booking to retail adds ${f(gainClose)} sales; the same effort on enquiries adds ${f(gainBook)}.`;

  /* three pens side by side */
  const penGap = w < 640 ? 14 : 40;
  const penW = (w - penGap * 2) / 3;
  const cols = w < 640 ? 5 : 10;
  const cell = penW / cols;
  const size = cell / GAP;
  const rows = Math.ceil(TOTAL / cols);
  const rowH = size * 0.82;
  const counts = [0, 0, 0];
  const cars = order.map((rank, i) => {
    const pen = rank < sold ? 2 : rank < booked ? 1 : 0;
    const n = counts[pen]++;
    return { i, pen, x: pen * (penW + penGap) + (n % cols) * cell, y: (rows - 1 - Math.floor(n / cols)) * rowH };
  });
  const tone = ["text-[#7f93d6]", "text-marigold", "text-[#5fd08f]"];
  const pens = [
    { n: lostEarly, label: "asked, never booked" },
    { n: lostLate, label: "booked, never bought" },
    { n: sold, label: "drove away" },
  ];

  return (
    <section className="field-ink on-ink sect" aria-labelledby="leak-heading">
      <div className="wrap">
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
          <h2 id="leak-heading" className="t-2 max-w-[12ch]">
            Find the leak in the funnel.
          </h2>
          <p className="lede max-w-[44ch]">
            A hundred people ask about a car. Move the sliders and see where they stop, and which step is worth fixing
            first. It's the kind of question I answer at work. The numbers here are made up.
          </p>
        </div>

        <div ref={box} className="relative mt-6" style={{ height: rows * rowH }} aria-hidden>
          {cars.map((c) => (
            <span
              key={c.i}
              className={`pen-car ${tone[c.pen]}`}
              style={{ width: size, transform: `translate(${c.x}px, ${c.y}px)`, transitionDelay: `${(c.i % 20) * 9}ms` }}
            >
              <Car />
            </span>
          ))}
        </div>
        <dl className="mt-4 grid grid-cols-3" style={{ columnGap: penGap }}>
          {pens.map((p, i) => (
            <div key={p.label} className="flex flex-col-reverse justify-end border-t-4 border-current pt-3">
              <dt className="font-medium leading-tight">{p.label}</dt>
              <dd className={`num text-[clamp(2.4rem,6vw,5rem)] ${tone[i]}`}>{p.n}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_1fr_1.1fr] lg:gap-14">
          {(
            [
              ["Enquiry to booking", book, setBook],
              ["Booking to retail", close, setClose],
            ] as const
          ).map(([label, value, set]) => (
            <label key={label} className="block">
              <span className="flex items-baseline justify-between gap-4 font-semibold">
                {label}
                <span className="num text-3xl">{value}%</span>
              </span>
              <input
                type="range"
                min={5}
                max={95}
                value={value}
                onChange={(e) => set(+e.target.value)}
                aria-valuetext={`${value} percent`}
                className="slider mt-2"
              />
            </label>
          ))}
          <p role="status" className="lede font-semibold">
            {verdict}
          </p>
        </div>
      </div>
    </section>
  );
}
