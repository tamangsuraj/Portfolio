import { useState } from "react";

interface Row {
  branch: string;
  brand: string;
  units: number;
  /** What was wrong, once found. */
  fix?: { brand?: string; units?: number; drop?: true; why: string };
}
const DUPLICATE = "Sent twice. Same branch, same brand, same count, so one of them goes.";
const ROWS: Row[] = [
  { branch: "Kathmandu", brand: "John Deere", units: 4, fix: { drop: true, why: DUPLICATE } },
  { branch: "Pokhara", brand: "Jhon Deere", units: 3, fix: { brand: "John Deere", why: "A typo in the brand name. Those 3 tractors were missing from John Deere's total." } },
  { branch: "Biratnagar", brand: "HYVA", units: 5 },
  { branch: "Butwal", brand: "TATA Hitachi", units: 200, fix: { units: 2, why: "200 excavators in one day? It was 2, with two zeros too many." } },
  { branch: "Kathmandu", brand: "John Deere", units: 4, fix: { drop: true, why: DUPLICATE } },
  { branch: "Nepalgunj", brand: "Revolt EV", units: 12 },
];
const PAIR = [0, 4];

/** Spot the three bad rows and watch the total correct itself. */
export function Dirty() {
  const [found, setFound] = useState<number[]>([]);
  const [miss, setMiss] = useState<number | null>(null);
  const [note, setNote] = useState("Tap a row you don't trust.");

  const total = ROWS.reduce((sum, r, i) => {
    const f = found.includes(i) ? r.fix : undefined;
    return sum + (f?.drop ? 0 : (f?.units ?? r.units));
  }, 0);
  const done = found.length === 3;

  const tap = (i: number) => {
    const twin = PAIR.includes(i) && PAIR.some((p) => found.includes(p));
    const { fix, branch } = ROWS[i];
    if (found.includes(i)) return;
    if (!fix || twin) {
      setMiss(i);
      setNote(twin ? "This copy stays. Its twin is already gone." : `${branch} is fine. Keep looking.`);
      return;
    }
    setMiss(null);
    setFound([...found, i]);
    setNote(fix.why);
  };

  return (
    <section className="field-sky half" aria-labelledby="dirty-heading">
      <div>
        <h2 id="dirty-heading" className="t-2">
          Now clean the data.
        </h2>
        <p className="mt-4 max-w-[52ch]">
          Five branches report the day's sales. Three rows are wrong, and until they're found the total is nonsense.
          This is most of the job. The numbers are made up here too.
        </p>
        <ul className="rows mt-6 space-y-1.5">
          {ROWS.map((r, i) => {
            const f = found.includes(i) ? r.fix : undefined;
            return (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => tap(i)}
                  onAnimationEnd={() => setMiss(null)}
                  data-state={f ? (f.drop ? "gone" : "fixed") : miss === i ? "fine" : undefined}
                >
                  <span>{r.branch}</span>
                  <span>{f?.brand ?? r.brand}</span>
                  <span className="num text-right text-xl">{f?.units ?? r.units}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-5 flex items-end justify-between gap-6 border-t-4 border-ink pt-3">
          <p className="font-medium">
            Units sold today
            <span className="block">{done ? "Now you can trust it." : `${found.length} of 3 found`}</span>
          </p>
          <p className="num text-[clamp(2.2rem,4vw,3.4rem)]">{total}</p>
        </div>
        <div className="mt-4 flex min-h-[4.5em] flex-wrap items-start justify-between gap-4 sm:min-h-[3em]">
          <p role="status" className="max-w-[42ch] font-semibold">
            {note}
          </p>
          {done && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setFound([]);
                setNote("Tap a row you don't trust.");
              }}
            >
              Mess it up again
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
