import { Still } from "../components/Still";
import type { CaseStudy } from "../data/content";

const FIELDS = ["field-mint", "field-sky", "field-red on-red", "field-mist"];

/** Projects as a quilt of colour, each with its own 3D object. */
export function CaseStudyGrid({ studies, detail = false }: { studies: CaseStudy[]; detail?: boolean }) {
  return (
    <div className="quilt">
      {studies.map((s, i) => (
        <article key={s.id} id={s.id} className={`patch ${FIELDS[i % 4]}`}>
          {s.model && <Still name={s.model} width={900} height={760} />}
          <div>
            <h3 className="t-2 !text-[clamp(1.8rem,3vw,2.9rem)]">{s.title}</h3>
            {detail && <p className="mt-4 max-w-[58ch] opacity-90">{s.problem}</p>}
            <p className="mt-4 max-w-[58ch]">{s.solution}</p>
            {detail && <p className="mt-4 max-w-[58ch] font-semibold">{s.outcome}</p>}
            {s.figures && (
              <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-4">
                {s.figures.map((f) => (
                  <div key={f.label} className="flex max-w-[17rem] flex-col-reverse justify-end">
                    <dt className="leading-snug">{f.label}</dt>
                    <dd className="num text-[2.6rem]">{f.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {detail && <p className="mt-6 font-medium">Built with {s.technology.join(", ")}.</p>}
            {s.href && (
              <a href={s.href} target="_blank" rel="noopener noreferrer" className="link mt-6 inline-block text-lg font-bold">
                {s.linkLabel ?? "Open the site"}
              </a>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
