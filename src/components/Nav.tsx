import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { identity } from "../data/content";
import { getRoute } from "../seo/routes";

const ITEMS = [
  { label: "Work", to: "/work/" },
  { label: "About", to: "/about/" },
  { label: "Services", to: "/services/" },
  { label: "Blog", to: "/blog/" },
  { label: "Contact", to: "/contact/" },
  // Never link to an unpublished route; the route table's flag is the one switch.
].filter((i) => getRoute(i.to)?.published);

/** Clear over the page's own colour at the top, tucks away going down, returns going up. */
export function Nav() {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const [hidden, setHidden] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    let last = scrollY;
    const onScroll = () => {
      const y = scrollY;
      setSolid(y > 40);
      if (Math.abs(y - last) > 6) {
        setHidden(y > last && y > 200);
        last = y;
      }
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <header className="site-head" data-solid={solid} data-hidden={hidden && !open} data-open={open}>
      <div className="wrap flex h-[4.5rem] items-center justify-between gap-6">
        <Link to="/" className="text-xl font-extrabold tracking-tight [font-stretch:125%]" aria-label="Suraj Tamang, home">
          Suraj Tamang
        </Link>
        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
          {ITEMS.map((i) => (
            <NavLink key={i.to} to={i.to} className="nav-link">
              {i.label}
            </NavLink>
          ))}
          <a href={identity.resume} download className="btn btn-sm">
            Download CV
          </a>
        </nav>
        <button
          type="button"
          className="-mr-3 min-h-11 px-3 text-lg font-bold md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-nav"
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="wrap h-[calc(100svh-4.5rem)] overflow-auto pb-8 pt-4 md:hidden">
          <ul className="mb-8">
            {ITEMS.map((i) => (
              <li key={i.to}>
                <Link to={i.to} className="t-1 block py-2">
                  {i.label}
                </Link>
              </li>
            ))}
          </ul>
          <a href={identity.resume} download className="btn">
            Download CV
          </a>
        </nav>
      )}
    </header>
  );
}
