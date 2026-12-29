import { Link } from "react-router-dom";
import { identity, socials } from "../data/content";
import { routesInGroup } from "../seo/routes";

/** Reads the route table, so every published page is one hop from every other. */
export function Footer() {
  const pages = [...routesInGroup("primary"), ...routesInGroup("data-service"), ...routesInGroup("web-service")];
  const small = [...routesInGroup("legal"), ...routesInGroup("utility")];
  return (
    <footer className="field-ink on-ink">
      <div className="wrap grid gap-10 pb-10 pt-16 md:grid-cols-[1.4fr_1fr_1fr] md:pt-20">
        <address className="not-italic">
          <a href={`mailto:${identity.email}`} className="link break-all text-[clamp(1.2rem,2.2vw,1.9rem)] font-bold">
            {identity.email}
          </a>
          <br />
          <a href={`tel:${identity.phone.replace(/\s/g, "")}`} className="link mt-3 inline-block font-medium">
            {identity.phone}
          </a>
          <p className="mt-3">{identity.location}</p>
        </address>
        <nav aria-label="Footer">
          <ul className="space-y-1.5">
            {pages.map((r) => (
              <li key={r.path}>
                <Link to={r.path} className="link font-medium">
                  {r.navLabel}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <ul className="space-y-1.5">
          {socials.map((s) => (
            <li key={s.label}>
              <a href={s.href} target="_blank" rel="me noopener noreferrer" className="link font-medium">
                {s.label}
              </a>
            </li>
          ))}
          <li>
            <a href={identity.resume} download className="link font-medium">
              Download CV
            </a>
          </li>
        </ul>
        <div className="flex flex-wrap gap-x-6 gap-y-1 text-base opacity-80 md:col-span-3">
          <p>© {new Date().getFullYear()} {identity.name}</p>
          {small.map((r) => (
            <Link key={r.path} to={r.path} className="link">
              {r.navLabel}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
