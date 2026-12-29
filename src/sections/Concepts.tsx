import { webCaseStudies } from "../data/content";

/** The website concept builds: a plain index, because the links are the point. */
export function Concepts({ detail = false }: { detail?: boolean }) {
  return (
    <section className="sect" aria-labelledby="concepts-heading">
      <div className="wrap">
        <div className="mb-10 grid gap-6 lg:grid-cols-2 lg:gap-16">
          <h2 id="concepts-heading" className="t-2 max-w-[13ch]">
            Websites for places that don't exist.
          </h2>
          <p className="lede max-w-[46ch]">
            Five complete, live sites for invented businesses. I built them to work out menus, bookings, room listings and
            shops before doing it for a real client.
          </p>
        </div>
        <ul className="ledger border-b-2 border-line">
          {webCaseStudies.map((s) => (
            <li key={s.id} className="concept-row">
              <h3 className="t-3">
                <a href={s.href} target="_blank" rel="noopener noreferrer" className="link">
                  {s.title}
                </a>
              </h3>
              <p className="max-w-[60ch]">{detail ? s.solution : s.outcome.split(/\s*[:,—] /)[0].replace(/\.?$/, ".")}</p>
              <p className="font-semibold text-red">{s.category}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
