import { useState } from "react";

interface Row {
  table: string;
  dish: string;
  plates: number;
  /** What was wrong, once found. */
  fix?: { dish?: string; plates?: number; drop?: true; why: string };
}
const DUPLICATE = "Entered twice. Same table, same dish, same count, so one of them goes.";
// Deliberately a momo shop: nothing here should look like an employer's figures.
const ROWS: Row[] = [
  { table: "Table 1", dish: "Buff momo", plates: 4, fix: { drop: true, why: DUPLICATE } },
  { table: "Table 2", dish: "Chiken momo", plates: 3, fix: { dish: "Chicken momo", why: "A typo. Those 3 plates were being counted as a different dish." } },
  { table: "Table 3", dish: "Veg momo", plates: 5 },
  { table: "Table 4", dish: "Jhol momo", plates: 200, fix: { plates: 2, why: "200 plates for one table? It was 2, with two zeros too many." } },
  { table: "Table 1", dish: "Buff momo", plates: 4, fix: { drop: true, why: DUPLICATE } },
  { table: "Table 5", dish: "Fried momo", plates: 6 },
];
const PAIR = [0, 4];

/** Spot the three bad rows and watch the total correct itself. */
export function Dirty() {
  const [found, setFound] = useState<number[]>([]);
  const [miss, setMiss] = useState<number | null>(null);
  const [note, setNote] = useState("Tap an order you don't trust.");

  const total = ROWS.reduce((sum, r, i) => {
    const f = found.includes(i) ? r.fix : undefined;
    return sum + (f?.drop ? 0 : (f?.plates ?? r.plates));
  }, 0);
  const done = found.length === 3;

  const tap = (i: number) => {
    const twin = PAIR.includes(i) && PAIR.some((p) => found.includes(p));
    const { fix, table } = ROWS[i];
    if (found.includes(i)) return;
    if (!fix || twin) {
      setMiss(i);
      setNote(twin ? "This copy stays. Its twin is already gone." : `${table} is fine. Keep looking.`);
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
          Fix the momo orders.
        </h2>
        <p className="mt-4 max-w-[52ch]">
          An invented momo shop on a busy evening. Three orders were typed in wrong, and until they're found the
          kitchen will cook far too much. Can you spot them?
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
                  <span>{r.table}</span>
                  <span>{f?.dish ?? r.dish}</span>
                  <span className="num text-right text-xl">{f?.plates ?? r.plates}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-5 flex items-end justify-between gap-6 border-t-4 border-ink pt-3">
          <p className="font-medium">
            Plates to cook
            <span className="block">{done ? "Now the kitchen can trust it." : `${found.length} of 3 found`}</span>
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
                setNote("Tap an order you don't trust.");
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
