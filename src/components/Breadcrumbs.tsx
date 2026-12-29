import { Link } from "react-router-dom";
import { breadcrumbsFor } from "../seo/routes";

/** Visible trail. The BreadcrumbList JSON-LD in <Seo> uses the same call. */
export function Breadcrumbs({ path }: { path: string }) {
  const crumbs = breadcrumbsFor(path);
  if (crumbs.length < 2) return null;
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap gap-x-2 text-base font-medium">
        {crumbs.map((c, i) => (
          <li key={c.path} className="flex gap-x-2">
            {i < crumbs.length - 1 ? (
              <>
                <Link to={c.path} className="link">
                  {c.name}
                </Link>
                <span aria-hidden>/</span>
              </>
            ) : (
              <span aria-current="page">{c.name}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
