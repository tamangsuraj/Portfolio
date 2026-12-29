import { useState } from "react";
import { Still } from "../components/Still";
import { experience } from "../data/content";

const jobs = [...experience].reverse();
const year = (p: string) => (p.includes("Present") ? "Now" : p.match(/\d{4}/)![0]);

/** Pick a stop and the jeep drives there; the job's details follow. */
export function CareerRoad() {
  const [at, setAt] = useState(jobs.length - 1);
  const [back, setBack] = useState(false);
  const go = (i: number) => {
    if (i === at) return;
    setBack(i < at);
    setAt(i);
  };
  return (
    <div>
      <div className="career" role="group" aria-label="Choose a job">
        <div className="career-jeep" style={{ left: `min(${((at + 0.5) / jobs.length) * 100}%, 100% - 3.6rem)` }} aria-hidden>
          <Still name="side-suv" width={800} height={500} className={back ? "-scale-x-100" : undefined} />
        </div>
        <div className="road-strip" aria-hidden />
        <div className="career-stops">
          {jobs.map((j, i) => (
            <button key={j.company} type="button" aria-pressed={i === at} aria-label={`${j.company}, ${j.period}`} onClick={() => go(i)}>
              <span className="stone">{year(j.period)}</span>
              <span className="max-md:hidden">{j.company}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="mt-8 grid" aria-live="polite">
        {jobs.map((job, i) => (
          <article key={job.company} className="career-job" data-on={i === at || undefined} aria-hidden={i !== at}>
            <div>
              <h3 className="t-2 !text-[clamp(1.8rem,3vw,2.8rem)]">{job.company}</h3>
              <p className="lede mt-2 font-medium">{job.role}</p>
              <p className="mt-1 font-semibold text-red">{job.period.replace(" – ", " to ").replace("Present", "now")}</p>
            </div>
            <ul className="max-w-[66ch] space-y-2.5">
              {job.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}
