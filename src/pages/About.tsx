import { Link } from "react-router-dom";
import { CtaBand } from "../components/CtaBand";
import { RelatedLinks } from "../components/RelatedLinks";
import { TalkHeader, type Line } from "../components/TalkHeader";
import { about, identity, methodology, skills } from "../data/content";
import { CareerRoad } from "../sections/CareerRoad";
import { Seo } from "../seo/Seo";
import { getRoute } from "../seo/routes";
import { personSchema, profilePageSchema, webPageSchema } from "../seo/schema";

const PATH = "/about/";

const LINES: Line[] = [
  { ask: "What do you do?", say: "I find what the numbers are saying, agree what they mean, and build the dashboard or report that gets them used." },
  { ask: "Can I hire you?", say: "Yes, for a few freelance projects at a time. If your date isn't realistic, I'll say so before you commit." },
  { ask: "Which tools?", say: "SQL, Excel and Python for the analysis, Tableau and Power BI for dashboards. If no tool fits, I build the app." },
  { ask: "How did you start?", say: "Answering customer calls. At Foodmandu I used Excel to rework how service quality was judged, and data took over from there." },
  { ask: "And outside work?", say: "I built PawSewa, a pet care platform. Next I'd like to research technology made for animals." },
  { ask: "Take off the glasses", say: "Fine. But only for a second.", peek: true },
];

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

      <TalkHeader path={PATH} h1={route.h1} field="field-sky" hello="Namaste! Ask me something." lines={LINES} />

      <section className="sect" aria-labelledby="bio-heading">
        <div className="wrap sect-grid">
          <h2 id="bio-heading" className="t-2 max-w-[12ch]">
            From the phones to the dashboards.
          </h2>
          <div>
            <div className="prose-copy lede">
              {about.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link to="/contact/" className="btn">
                Work with me
              </Link>
              <a href={identity.resume} download className="btn btn-ghost">
                Download CV
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="field-mist sect" aria-labelledby="career-heading">
        <div className="wrap">
          <h2 id="career-heading" className="t-2">
            Drive through my career
          </h2>
          <CareerRoad />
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
