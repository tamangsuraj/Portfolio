import { Link } from "react-router-dom";
import { PageHeader } from "../components/PageHeader";
import { Seo } from "../seo/Seo";
import { routesInGroup } from "../seo/routes";
import { webPageSchema } from "../seo/schema";

/**
 * 404 page.
 *
 * The previous public/404.html hard-redirected every unknown URL to "/" with a
 * meta refresh. That turned every stale or mistyped link into a soft 404: Google
 * saw a 200 response with home page content, kept the bad URL in its index, and
 * spent crawl budget re-checking it. This page renders real "not found" content
 * and is wired to a genuine 404 status in vercel.json.
 */
export function Component() {
  const primary = routesInGroup("primary");

  return (
    <>
      <Seo
        path="/404/"
        title="Page not found | Suraj Tamang"
        description="That page doesn't exist. Here's where to go instead."
        noindex
        breadcrumbs={false}
        // Breadcrumbs are off here, so without an explicit node the @graph
        // would serialise empty — valid JSON, but meaningless markup.
        schema={[
          webPageSchema({
            path: "/404/",
            title: "Page not found",
            description: "That page doesn't exist. Here's where to go instead.",
          }),
        ]}
      />

      <PageHeader
        path="/404/"
        h1="This road doesn't go anywhere."
        field="field-marigold"
        rider="tractor"
        lede="The link may be out of date, or the address slightly off. These all work:"
      >
        <nav aria-label="Main pages" className="mt-8">
          <ul className="flex flex-wrap gap-x-8 gap-y-2 text-xl font-bold">
            {primary.map((r) => (
              <li key={r.path}>
                <Link to={r.path} className="link">
                  {r.navLabel}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </PageHeader>
    </>
  );
}

Component.displayName = "NotFoundPage";
