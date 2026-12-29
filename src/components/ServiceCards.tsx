import { Link } from "react-router-dom";
import type { Service } from "../data/content";
import { getRoute } from "../seo/routes";

const NPR = new Intl.NumberFormat("en-NP", { maximumFractionDigits: 0 });

/** Rate card. A name links through only once its own page is published. */
export function ServiceCards({ services, pillarPath, brief = false }: { services: Service[]; pillarPath: "data" | "web"; brief?: boolean }) {
  return (
    <ul className="ledger border-b-2 border-line">
      {services.map((s) => {
        const path = `/services/${pillarPath}/${s.slug}/`;
        return (
          <li key={s.slug} className="grid gap-x-12 gap-y-3 py-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto]">
            <h3 className="t-3">
              {getRoute(path)?.published ? (
                <Link to={path} className="link">
                  {s.name}
                </Link>
              ) : (
                s.name
              )}
            </h3>
            <div className="max-w-[62ch]">
              <p>{brief ? s.summary : s.description}</p>
              {!brief && <p className="mt-3 text-dim">You get: {s.deliverables.map((d, i) => (i ? d[0].toLowerCase() + d.slice(1) : d)).join(", ")}.</p>}
            </div>
            <dl className="lg:w-[15rem] lg:text-right">
              <dt className="sr-only">Starting price</dt>
              <dd className="num whitespace-nowrap text-[1.35rem]">{s.startingPriceNPR ? `From NPR ${NPR.format(s.startingPriceNPR)}` : "Priced on scope"}</dd>
              <dt className="sr-only">Timeline</dt>
              <dd className="mt-1 text-dim">{s.timeline}</dd>
            </dl>
          </li>
        );
      })}
    </ul>
  );
}
