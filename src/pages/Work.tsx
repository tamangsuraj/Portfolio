import { CtaBand } from "../components/CtaBand";
import { PageHeader } from "../components/PageHeader";
import { RelatedLinks } from "../components/RelatedLinks";
import { caseStudies, dataCaseStudies } from "../data/content";
import { CaseStudyGrid } from "../sections/CaseStudyGrid";
import { Concepts } from "../sections/Concepts";
import { Seo } from "../seo/Seo";
import { getRoute } from "../seo/routes";
import { collectionPageSchema, creativeWorkSchema } from "../seo/schema";

const PATH = "/work/";

export function Component() {
  const route = getRoute(PATH)!;

  return (
    <>
      <Seo
        path={PATH}
        schema={[
          collectionPageSchema({
            path: PATH,
            title: route.title,
            description: route.description,
            hasBreadcrumb: true,
            items: caseStudies.map((study) => ({ name: study.title, path: PATH })),
          }),
          // Each project as a CreativeWork, keyed by its own id so the
          // nodes stay distinct. `genre` distinguishes client work from concept
          // builds so the markup matches the visible labelling.
          ...caseStudies.map((study) =>
            creativeWorkSchema({
              path: PATH,
              id: study.id,
              name: study.title,
              description: `${study.problem} ${study.solution}`,
              url: study.href,
              technologies: study.technology,
              isClientWork: study.clientWork,
              genre: study.pillar === "data" && !study.clientWork ? study.category : undefined,
            }),
          ),
        ]}
      />

      <PageHeader
        path={PATH}
        h1={route.h1}
        field="field-mint"
        rider="tipper"
        lede="A sales platform and a daily report built on the job, a pet care app built at university, some research, and five websites for businesses I made up."
      />
      <CaseStudyGrid studies={dataCaseStudies} detail />
      <Concepts detail />
      <RelatedLinks path={PATH} />
      <CtaBand
        heading="Want something like this for your business?"
        body="The patterns above are the starting point, not the ceiling. Tell me what you're working with and I'll tell you what fits."
      />
    </>
  );
}

Component.displayName = "WorkPage";
