import { Link } from "react-router-dom";
import { CtaBand } from "../components/CtaBand";
import { Faq } from "../components/Faq";
import { PageHeader } from "../components/PageHeader";
import { RelatedLinks } from "../components/RelatedLinks";
import { ServiceCards } from "../components/ServiceCards";
import { dataServices, webServices } from "../data/content";
import { Seo } from "../seo/Seo";
import { getRoute } from "../seo/routes";
import { collectionPageSchema, faqSchema, localBusinessSchema } from "../seo/schema";

const PATH = "/services/";

const FAQS = [
  {
    question: "Why do you offer both data work and web development?",
    answer:
      "Because the same question sits underneath both: what does this business actually need to know, or to say? A restaurant that gets a website usually also needs to know which dishes and channels make money. A company that gets a dashboard usually has a website nobody can find. Doing both means the two are designed to fit together instead of being stitched up afterwards.",
  },
  {
    question: "Do you work with businesses outside Kathmandu?",
    answer:
      "Yes. I work in person across the Kathmandu valley — Kathmandu, Lalitpur and Bhaktapur — and remotely with businesses in Pokhara, Chitwan, Butwal, Biratnagar, Dharan and beyond Nepal. Almost all of the work is done remotely regardless; the only part that benefits from being in the room is the initial scoping.",
  },
  {
    question: "How do you price projects?",
    answer:
      "Fixed price per project, agreed before work starts, based on a written scope. I don't bill hourly for defined projects because it puts the risk of my own slowness on you. Ongoing work like website maintenance is a monthly retainer.",
  },
  {
    question: "What do you need from me to start?",
    answer:
      "For data work: access to wherever the data currently lives, and thirty minutes to tell me which decisions the reporting is supposed to support. For a website: your content, photos and logo if you have them, and a sense of what you want a visitor to do. If you don't have content ready, that's normal — we'll work out what's needed.",
  },
  {
    question: "How long does a project take?",
    answer:
      "A small business website is usually one to two weeks. A restaurant site is two to three. A Power BI dashboard build runs two to four weeks depending on how clean the source data is — that variable, not the dashboard itself, is what usually drives the timeline.",
  },
  {
    question: "What happens after the project is delivered?",
    answer:
      "You get documentation and a walkthrough, and you own everything. If you want ongoing help there's a maintenance retainer, but it's optional — I build things so you can run them yourself, and I'd rather you didn't need me for routine changes.",
  },
];

export function Component() {
  const route = getRoute(PATH)!;

  return (
    <>
      <Seo
        path={PATH}
        schema={[
          localBusinessSchema(),
          collectionPageSchema({
            path: PATH,
            title: route.title,
            description: route.description,
            hasBreadcrumb: true,
            items: [
              { name: "Data, MIS & business intelligence", path: "/services/data/" },
              { name: "Website development", path: "/services/web/" },
            ],
          }),
          faqSchema(PATH, FAQS),
        ]}
      />

      <PageHeader
        path={PATH}
        h1={route.h1}
        field="field-mist"
        rider="excavator"
        lede="Reporting that tells you how the business is doing, and websites that bring business in. Taken on alongside my day job, a few at a time."
      />

      <section className="sect" aria-labelledby="data-services-heading">
        <div className="wrap">
          <div className="mb-10 grid gap-5 lg:grid-cols-2 lg:gap-16">
            <h2 id="data-services-heading" className="t-2">
              Data and reporting
            </h2>
            <p className="lede max-w-[46ch]">Dashboards, automated reports, business analysis and spreadsheets, from someone who does this all day.</p>
          </div>
          <ServiceCards services={dataServices} pillarPath="data" brief />
          <Link to="/services/data/" className="link mt-8 inline-block text-lg font-bold">
            What's included in data work
          </Link>
        </div>
      </section>

      <section className="sect" aria-labelledby="web-services-heading">
        <div className="wrap">
          <div className="mb-10 grid gap-5 lg:grid-cols-2 lg:gap-16">
            <h2 id="web-services-heading" className="t-2">
              Websites
            </h2>
            <p className="lede max-w-[46ch]">For restaurants, cafes, hotels, shops and showrooms. Fast on mobile data, and you can update them yourself.</p>
          </div>
          <ServiceCards services={webServices} pillarPath="web" brief />
          <Link to="/services/web/" className="link mt-8 inline-block text-lg font-bold">
            What's included in a website
          </Link>
        </div>
      </section>

      <Faq items={FAQS} heading="Working together" />
      <RelatedLinks path={PATH} />
      <CtaBand />
    </>
  );
}

Component.displayName = "ServicesPage";
