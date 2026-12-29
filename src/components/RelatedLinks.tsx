import { Link } from "react-router-dom";
import { getRoute, relatedRoutes } from "../seo/routes";

/** Contextual internal links from the route table's `related` list. */
export function RelatedLinks({ path }: { path: string }) {
  const route = getRoute(path);
  const related = route ? relatedRoutes(route) : [];
  if (!related.length) return null;
  return (
    <nav className="field-mist" aria-label="Related pages">
      <ul className="wrap grid gap-x-12 gap-y-8 py-16 sm:grid-cols-2 lg:grid-cols-4">
        {related.map((r) => (
          <li key={r.path}>
            <Link to={r.path} className="link t-3">
              {r.navLabel}
            </Link>
            <p className="mt-2 text-[1.0625rem] leading-snug text-dim">{r.description}</p>
          </li>
        ))}
      </ul>
    </nav>
  );
}
