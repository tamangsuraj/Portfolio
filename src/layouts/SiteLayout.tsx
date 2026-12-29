import { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Footer } from "../components/Footer";
import { Nav } from "../components/Nav";

/**
 * Moves keyboard focus to the main landmark on every navigation.
 *
 * In a client-routed site the browser does not reset focus the way it does on a
 * full page load, so screen-reader and keyboard users otherwise stay parked in
 * the old page's DOM position (WCAG 2.4.3, Focus Order).
 */
function useRouteFocus(mainRef: React.RefObject<HTMLElement>) {
  const location = useLocation();
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    // A hash link (/#work) scrolls itself; only reset for real page changes.
    if (location.hash) return;
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    mainRef.current?.focus();
  }, [location.pathname, location.hash, mainRef]);
}

export function SiteLayout() {
  const mainRef = useRef<HTMLElement>(null);
  useRouteFocus(mainRef);

  return (
    <>
      {/* First tabbable element: skip past the masthead (WCAG 2.4.1). */}
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <div className="flex min-h-svh flex-col">
        <Nav />
        <main id="main" ref={mainRef} tabIndex={-1} className="flex-1 outline-none">
          <Outlet />
        </main>
        <Footer />
      </div>
    </>
  );
}
