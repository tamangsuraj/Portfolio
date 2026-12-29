import type { FaqItem } from "../seo/schema";

/** Native disclosure: works without JS, and every answer stays in the DOM. */
export function Faq({ items, heading = "Questions people ask" }: { items: FaqItem[]; heading?: string }) {
  return (
    <section className="sect" aria-labelledby="faq-heading">
      <div className="wrap sect-grid">
        <h2 id="faq-heading" className="t-2 max-w-[9ch]">
          {heading}
        </h2>
        <div className="ledger border-b-2 border-line">
          {items.map((item) => (
            <details key={item.question} className="qa">
              <summary>
                <h3 className="t-3">{item.question}</h3>
              </summary>
              <p className="max-w-[64ch] pb-7 pr-10">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
