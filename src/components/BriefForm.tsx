import { useEffect, useRef, useState, type FormEvent } from "react";
import { identity } from "../data/content";
import { Still } from "./Still";

type Status = "idle" | "sending" | "sent" | "error";

const WHEN = ["This month", "In the next few months", "Just exploring"];

/** `starter` opens the message for the visitor until they write their own. */
export function BriefForm({ starter = "", topic = "" }: { starter?: string; topic?: string }) {
  const [text, setText] = useState("");
  const [who, setWho] = useState({ name: "", email: "" });
  const [when, setWhen] = useState(-1);
  const given = useRef("");
  useEffect(() => {
    if (!starter) return;
    setText((t) => (t === "" || t === given.current ? starter : t));
    given.current = starter;
  }, [starter]);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const successRef = useRef<HTMLDivElement>(null);

  // On success the form is replaced by a confirmation. Move focus to it so a
  // keyboard or screen-reader user is not left on a node that no longer exists.
  useEffect(() => {
    if (status === "sent") successRef.current?.focus();
  }, [status]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    if (data._honey) return; // bots fill the hidden field; humans never see it

    setStatus("sending");
    setError("");

    try {
      const res = await fetch(identity.formEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          ...data,
          ...(topic && { topic }),
          ...(when >= 0 && { timing: WHEN[when] }),
          _subject: `New brief from ${data.name || "the portfolio"}`,
          _template: "table",
          _captcha: "false",
        }),
      });
      const body = await res.json().catch(() => null);
      // FormSubmit returns success as the string "true"
      if (!res.ok || (body && String(body.success) !== "true")) {
        throw new Error(body?.message || `Request failed (${res.status})`);
      }
      form.reset();
      setText("");
      setWho({ name: "", email: "" });
      setWhen(-1);
      setStatus("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("error");
    }
  }

  const own = text.trim().length > given.current.trim().length + 5;
  const steps = [who.name.trim(), /.+@.+\..+/.test(who.email), own, when >= 0].filter(Boolean).length;
  const road = (
    <div className="brief-road" data-sent={status === "sent" || undefined} aria-hidden>
      <div style={{ left: status === "sent" ? "130%" : `calc((100% - 7.5rem) * ${steps / 4})` }}>
        <Still name="side-bike" width={800} height={500} eager />
      </div>
    </div>
  );

  if (status === "sent") {
    return (
      <>
      {road}
      <div
        ref={successRef}
        role="status"
        aria-live="polite"
        tabIndex={-1}
        className="mt-9 rounded-[14px] bg-[var(--mint)] p-6 outline-none"
      >
        <p className="text-lg font-bold">Brief received.</p>
        <p className="mt-2">It's in my inbox. I'll reply to the address you gave me.</p>
        <button type="button" onClick={() => setStatus("idle")} className="link mt-4 text-sm font-semibold">
          Send another
        </button>
      </div>
      </>
    );
  }

  const busy = status === "sending";

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {road}
      {/* honeypot: hidden from people, irresistible to bots */}
      <input type="text" name="_honey" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor="brief-name">
            Name
          </label>
          <input id="brief-name" name="name" value={who.name} onChange={(e) => setWho({ ...who, name: e.target.value })} required disabled={busy} autoComplete="name" className="field" />
        </div>
        <div>
          <label className="field-label" htmlFor="brief-email">
            Email
          </label>
          <input
            id="brief-email"
            name="email"
            type="email"
            value={who.email}
            onChange={(e) => setWho({ ...who, email: e.target.value })}
            required
            disabled={busy}
            autoComplete="email"
            className="field"
          />
        </div>
      </div>

      <div>
        <label className="field-label" htmlFor="brief-company">
          Company <span className="font-medium text-dim">(optional)</span>
        </label>
        <input id="brief-company" name="company" disabled={busy} autoComplete="organization" className="field" />
      </div>

      <div>
        <label className="field-label" htmlFor="brief-message">
          The brief
        </label>
        <textarea
          id="brief-message"
          name="message"
          value={text}
          onChange={(e) => setText(e.target.value)}
          required
          rows={5}
          disabled={busy}
          placeholder="What does the business do, and what do you want to happen? A couple of sentences is plenty."
          className="field resize-y"
        />
      </div>

      <div>
        <p className="field-label" id="when-label">
          When? <span className="font-medium text-dim">(optional)</span>
        </p>
        <div role="group" aria-labelledby="when-label" className="choices !mt-0">
          {WHEN.map((w, i) => (
            <button key={w} type="button" className="choice" aria-pressed={when === i} onClick={() => setWhen(when === i ? -1 : i)}>
              {w}
            </button>
          ))}
        </div>
      </div>

      <button type="submit" disabled={busy} className="btn disabled:cursor-not-allowed disabled:opacity-60">
        {busy ? "Sending" : "Send the brief"}
      </button>

      <p role="alert" aria-live="assertive" className="min-h-[1.25rem]">
        {status === "error" && (
          <span className="text-sm font-semibold text-red">
            Couldn't send: {error}. Email {identity.email} instead.
          </span>
        )}
      </p>
    </form>
  );
}
