import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { BriefForm } from "../components/BriefForm";
import { RelatedLinks } from "../components/RelatedLinks";
import { TalkHeader, type Line } from "../components/TalkHeader";
import { identity, services, socials } from "../data/content";
import { Seo } from "../seo/Seo";
import { getRoute } from "../seo/routes";
import { localBusinessSchema, webPageSchema } from "../seo/schema";
import { AREAS_SERVED } from "../seo/site";

const PATH = "/contact/";

const REASONS: (Line & { starter: string })[] = [
  { ask: "My reports don't agree", say: "Usually that's one number with two definitions. Tell me which reports clash and where each gets its data.", starter: "Our reports don't agree with each other. The ones that clash are: " },
  { ask: "Reports take too long", say: "Then they should write themselves. Who makes them now, how often, and in what?", starter: "We still build a report by hand. It takes about this long, this often: " },
  { ask: "I need a dashboard", say: "Good. Start with the decision, not the chart: what would you do differently if you could see it?", starter: "I need a dashboard, so that we can decide: " },
  { ask: "I need a website", say: "Tell me what the business is, and what a visitor should do there: book, call, buy or visit.", starter: "I need a website. The business is: " },
  { ask: "I'm hiring", say: "Happy to talk. Tell me about the role and the team. My CV is in the menu.", starter: "I'm hiring for this role: " },
  { ask: "Something else", say: "Go on, I'm listening.", starter: "Hi Suraj, " },
];

export function Component() {
  const route = getRoute(PATH)!;
  const { search } = useLocation();
  const [brief, setBrief] = useState({ topic: "", starter: "" });
  const [copied, setCopied] = useState(false);
  const [time, setTime] = useState("");

  // a list loaded on the services page arrives as ?need=slug,slug
  useEffect(() => {
    const slugs = new URLSearchParams(search).get("need")?.split(",") ?? [];
    const names = services.filter((s) => slugs.includes(s.slug)).map((s) => s.name);
    if (!names.length) return;
    setBrief({ topic: names.join(", "), starter: `I'm interested in: ${names.join(", ")}.\n\nA bit about the business: ` });
    document.getElementById("contact-form-heading")?.scrollIntoView();
  }, [search]);

  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString("en-US", { timeZone: "Asia/Kathmandu", hour: "numeric", minute: "2-digit" }));
    tick();
    const id = setInterval(tick, 10_000);
    return () => clearInterval(id);
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(identity.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      location.href = `mailto:${identity.email}`;
    }
  };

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

      <TalkHeader
        path={PATH}
        h1={route.h1}
        field="field-mint"
        hello="Namaste! Pick one and I'll start the message for you."
        lines={REASONS}
        onPick={(n) => setBrief({ topic: REASONS[n].ask, starter: REASONS[n].starter })}
      />

      <section className="sect" aria-labelledby="contact-form-heading">
        <div className="wrap grid gap-14 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-20">
          <div>
            <h2 id="contact-form-heading" className="t-2">
              Send me a message
            </h2>
            <p className="lede mb-8 mt-4 max-w-[46ch]">
              A couple of sentences is enough. The bike leaves when you hit send.
            </p>
            <BriefForm starter={brief.starter} topic={brief.topic} />
          </div>

          <address className="self-start rounded-[14px] bg-marigold p-7 not-italic lg:mt-3">
            <h2 className="t-3">Or skip the form</h2>
            <p className="mt-5 break-all text-lg font-bold">
              <a href={`mailto:${identity.email}`} className="link">
                {identity.email}
              </a>
            </p>
            <p className="mt-2 text-lg font-bold">
              <a href={`tel:${identity.phone.replace(/\s/g, "")}`} className="link">
                {identity.phone}
              </a>
            </p>
            <button type="button" className="btn btn-ghost btn-sm mt-5" onClick={copy}>
              {copied ? "Copied" : "Copy the email"}
            </button>
            <p className="mt-7 min-h-[3em]">{time && `It's ${time} in Kathmandu right now.`}</p>
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 font-semibold">
              {socials.map((social) => (
                <li key={social.label}>
                  <a href={social.href} target="_blank" rel="me noopener noreferrer" className="link">
                    {social.label}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-6">I work in {AREAS_SERVED.join(", ")}, and remotely anywhere.</p>
          </address>
        </div>
      </section>

      <RelatedLinks path={PATH} />
    </>
  );
}

Component.displayName = "ContactPage";
