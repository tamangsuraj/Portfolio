import { CtaBand } from "../components/CtaBand";
import { PageHeader } from "../components/PageHeader";
import { RelatedLinks } from "../components/RelatedLinks";
import { about, experience, identity, methodology, skills } from "../data/content";
import { Portrait } from "../sections/Portrait";
import { Seo } from "../seo/Seo";
import { getRoute } from "../seo/routes";
import { personSchema, profilePageSchema, webPageSchema } from "../seo/schema";

const PATH = "/about/";

export function Component() {
  const route = getRoute(PATH)!;

  return (
    <>
      {/*
        ProfilePage + the full Person node. This is the page Google is most
        likely to treat as the canonical description of the "Suraj Tamang"
        entity, so the credentials and alumniOf data live here as well as home.
      */}
      <Seo
        path={PATH}
        ogType="profile"
        schema={[
          personSchema(),
          profilePageSchema(PATH),
          webPageSchema({
            path: PATH,
            title: route.title,
            description: route.description,
            type: "AboutPage",
            hasBreadcrumb: true,
          }),
        ]}
      />

      <PageHeader
        path={PATH}
        h1={route.h1}
        field="field-marigold"
        rider="suv"
        lede="Senior data analyst in Kathmandu, with a first class degree in computer science and a career that started in customer service."
      />

      <section className="sect" aria-labelledby="bio-heading">
        <div className="wrap grid gap-10 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-20">
          <Portrait />
          <div>
            <h2 id="bio-heading" className="sr-only">
              Biography
            </h2>
            <div className="prose-copy lede">
              {about.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <a href={identity.resume} download className="btn mt-9">
              Download CV
            </a>
          </div>
        </div>
      </section>

      <section className="field-mist sect" aria-labelledby="career-heading">
        <div className="wrap">
          <h2 id="career-heading" className="t-2 mb-10">
            Career
          </h2>
          <ol className="ledger">
            {experience.map((job) => (
              <li key={job.company} className="grid gap-x-12 gap-y-4 py-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
                <div>
                  <h3 className="t-3">{job.company}</h3>
                  <p className="font-medium">{job.role}</p>
                  <p className="mt-1 font-semibold text-red">{job.period.replace(" – ", " to ").replace("Present", "now")}</p>
                </div>
                <ul className="max-w-[66ch] space-y-2.5">
                  {job.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="sect" aria-labelledby="edu-heading">
        <div className="wrap grid gap-16 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 id="edu-heading" className="t-2 mb-8">
              Education
            </h2>
            <ul className="ledger">
              {about.education.map((e) => (
                <li key={e.degree} className="grid grid-cols-[minmax(0,1fr)_auto] gap-6 py-5">
                  <div>
                    <h3 className="t-3">{e.degree}</h3>
                    <p className="mt-1 text-dim">{e.school}</p>
                  </div>
                  <p className="num text-2xl">{e.period}</p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="t-2 mb-8">Skills</h2>
            <dl className="ledger">
              {skills.map((g) => (
                <div key={g.group} className="py-5">
                  <dt className="t-3">{g.group}</dt>
                  <dd className="mt-1">{g.items.join(", ")}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="field-mint sect" aria-labelledby="research-heading">
        <div className="wrap sect-grid">
          <h2 id="research-heading" className="t-2">
            Studies and reports
          </h2>
          <ul className="grid gap-x-14 gap-y-10 md:grid-cols-2">
            {about.research.map((r) => (
              <li key={r.title}>
                <h3 className="t-3">{r.title}</h3>
                <p className="mt-2">{r.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="sect" aria-labelledby="method-heading">
        <div className="wrap sect-grid">
          <h2 id="method-heading" className="t-2 max-w-[10ch]">
            How a project runs
          </h2>
          <ol className="ledger">
            {methodology.map((m, i) => (
              <li key={m.step} className="grid gap-x-8 gap-y-2 py-6 md:grid-cols-[3.5rem_minmax(0,1fr)_minmax(0,1.6fr)]">
                <span className="num text-4xl text-red">{i + 1}</span>
                <h3 className="t-3">{m.title}</h3>
                <p>{m.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <RelatedLinks path={PATH} />
      <CtaBand />
    </>
  );
}

Component.displayName = "AboutPage";
