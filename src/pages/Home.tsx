import { Link } from "react-router-dom";
import { CtaBand } from "../components/CtaBand";
import { Faq } from "../components/Faq";
import { about, homeFaqs, skills } from "../data/content";
import { Concepts } from "../sections/Concepts";
import { Fleet } from "../sections/Fleet";
import { Journey } from "../sections/Journey";
import { Leak } from "../sections/Leak";
import { Dirty } from "../sections/Dirty";
import { Projects } from "../sections/Projects";
import { Portrait } from "../sections/Portrait";
import { Seo } from "../seo/Seo";
import {
  faqSchema,
  localBusinessSchema,
  organizationSchema,
  personSchema,
  webPageSchema,
  websiteSchema,
} from "../seo/schema";

const PATH = "/";

export function Component() {
  return (
    <>
      {/*
        The home page is the only page that emits the Person, Organization,
        WebSite and LocalBusiness nodes in full. Every other page references
        them by @id, which is what tells Google these are all one entity rather
        than forty unrelated mentions of the same name.
      */}
      <Seo
        path={PATH}
        breadcrumbs={false}
        schema={[
          personSchema(),
          organizationSchema(),
          websiteSchema(),
          localBusinessSchema(),
          webPageSchema({
            path: PATH,
            title: "Suraj Tamang, Senior Data Analyst in Kathmandu, Nepal",
            description:
              "Senior data analyst at MV Dugar, Kathmandu. Dashboards, SQL data models and automated reporting for seven automotive brands, plus websites for Nepali businesses.",
          }),
          faqSchema(PATH, homeFaqs),
        ]}
      />

      <Journey />
      <Fleet />
      <div className="grid lg:grid-cols-2">
        <Leak />
        <Dirty />
      </div>

      <section aria-labelledby="work-heading">
        <div className="wrap grid gap-6 pb-12 pt-[clamp(4.5rem,9vw,9rem)] lg:grid-cols-2 lg:gap-16">
          <h2 id="work-heading" className="t-1 !text-[clamp(2.4rem,5.6vw,5.2rem)]">
            Things I've built
          </h2>
          <p className="lede max-w-[40ch] self-end">Don't take my word for it. Each one has something here you can try.</p>
        </div>
        <Projects />
      </section>

      <Concepts />

      <section className="field-green sect" aria-labelledby="me-heading">
        <div className="wrap grid items-center gap-10 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-20">
          <Portrait />
          <div>
            <h2 id="me-heading" className="t-2 max-w-[16ch]">
              From the phones to the dashboards.
            </h2>
            <p className="lede mt-6 max-w-[52ch]">{about.paragraphs[1]}</p>
            <dl className="mt-8 space-y-3">
              {skills.map((g) => (
                <div key={g.group} className="grid gap-x-6 sm:grid-cols-[8rem_minmax(0,1fr)]">
                  <dt className="font-bold">{g.group}</dt>
                  <dd>{g.items.join(", ")}</dd>
                </div>
              ))}
            </dl>
            <Link to="/about/" className="link mt-8 inline-block text-lg font-bold">
              More about me
            </Link>
          </div>
        </div>
      </section>

      <Faq items={homeFaqs} />
      <CtaBand />
    </>
  );
}

Component.displayName = "HomePage";
