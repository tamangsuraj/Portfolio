import { BriefForm } from "../components/BriefForm";
import { PageHeader } from "../components/PageHeader";
import { RelatedLinks } from "../components/RelatedLinks";
import { identity, socials } from "../data/content";
import { Seo } from "../seo/Seo";
import { getRoute } from "../seo/routes";
import { localBusinessSchema, webPageSchema } from "../seo/schema";
import { AREAS_SERVED } from "../seo/site";

const PATH = "/contact/";

export function Component() {
  const route = getRoute(PATH)!;

  return (
    <>
      <Seo
        path={PATH}
        schema={[
          localBusinessSchema(),
          webPageSchema({
            path: PATH,
            title: route.title,
            description: route.description,
            type: "ContactPage",
            hasBreadcrumb: true,
          }),
        ]}
      />

      <PageHeader
        path={PATH}
        h1={route.h1}
        field="field-mint"
        rider="bike"
        lede="Tell me what you're trying to measure, sell or fix. I'll come back with what it would take, and I'll say so if I'm not the right person for it."
      />

      <section className="sect" aria-labelledby="contact-form-heading">
        <div className="wrap sect-grid">
          <div className="space-y-6">
            <address className="space-y-1 not-italic">
              <strong>Direct</strong>
              <br />
              <a href={`mailto:${identity.email}`} className="link break-all">
                {identity.email}
              </a>
              <br />
              <a href={`tel:${identity.phone.replace(/\s/g, "")}`} className="link">
                {identity.phone}
              </a>
              <br />
              {identity.location}, {identity.remote.toLowerCase()}
            </address>
            <div>
              <strong>Elsewhere</strong>
              <ul className="mt-1 space-y-0.5">
                {socials.map((social) => (
                  <li key={social.label}>
                    <a
                      href={social.href}
                      target="_blank"
                      rel="me noopener noreferrer"
                      className="link"
                    >
                      {social.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <p>
              <strong>Areas served</strong>
              <br />
              {AREAS_SERVED.join(", ")}, and remotely anywhere.
            </p>
          </div>

          <div className="max-w-2xl">
            <h2 id="contact-form-heading" className="t-2">
              Send a project brief
            </h2>
            <p className="lede mt-4">
              A couple of sentences is enough to start: what the business does, what you want to
              happen, and roughly when.
            </p>
            <BriefForm />
          </div>
        </div>
      </section>

      <RelatedLinks path={PATH} />
    </>
  );
}

Component.displayName = "ContactPage";
