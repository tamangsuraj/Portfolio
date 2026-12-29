import { useEffect, useRef, useState, type FormEvent } from "react";
import { identity } from "../data/content";

type Status = "idle" | "sending" | "sent" | "error";

export function BriefForm() {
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
      setStatus("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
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
    );
  }

  const busy = status === "sending";

  return (
    <form onSubmit={onSubmit} className="mt-9 space-y-5">
      {/* honeypot: hidden from people, irresistible to bots */}
      <input type="text" name="_honey" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor="brief-name">
            Name
          </label>
          <input id="brief-name" name="name" required disabled={busy} autoComplete="name" className="field" />
        </div>
        <div>
          <label className="field-label" htmlFor="brief-email">
            Email
          </label>
          <input
            id="brief-email"
            name="email"
            type="email"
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
          required
          rows={5}
          disabled={busy}
          placeholder="What does the business do, and what do you want to happen? A couple of sentences is plenty."
          className="field resize-y"
        />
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
