import { Link } from "react-router-dom";
import { identity } from "../data/content";

export function CtaBand({
  heading = "Have numbers nobody trusts?",
  body = "Tell me what you're trying to measure, sell or fix. I'll tell you what it would take, and whether I'm the right person for it.",
}: {
  heading?: string;
  body?: string;
}) {
  return (
    <section className="field-red on-red">
      <div className="wrap grid gap-10 py-20 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:py-28">
        <div>
          <h2 className="t-1 max-w-[14ch] !text-[clamp(2.4rem,5.6vw,5.2rem)]">{heading}</h2>
          <p className="lede mt-6 max-w-[46ch]">{body}</p>
        </div>
        <div className="flex flex-wrap gap-4">
          <Link to="/contact/" className="btn btn-ghost">
            Send a brief
          </Link>
          <a href={identity.resume} download className="btn btn-gold">
            Download CV
          </a>
        </div>
      </div>
    </section>
  );
}
