import { useState } from "react";
import { Portrait } from "../sections/Portrait";
import { Breadcrumbs } from "./Breadcrumbs";

export interface Line {
  ask: string;
  say: string;
  /** Lifts the sunglasses instead of nodding. */
  peek?: boolean;
}

/** Page header where the cartoon Suraj answers whatever the visitor picks. */
export function TalkHeader({
  path,
  h1,
  field,
  hello,
  lines,
  onPick,
}: {
  path: string;
  h1: string;
  field: string;
  hello: string;
  lines: Line[];
  onPick?: (i: number) => void;
}) {
  const [at, setAt] = useState<number | null>(null);
  const [signal, setSignal] = useState({ n: 0, peek: false });

  return (
    <header className={field}>
      <div className="wrap talk">
        <div className="talk-copy">
          <Breadcrumbs path={path} />
          <h1 className="t-1 mt-5 max-w-[12ch] !text-[clamp(2.6rem,5.4vw,5.2rem)]">{h1}</h1>
          <div className="bubble" role="status">
            <p key={at ?? "hello"} className="lede font-medium">
              {at === null ? hello : lines[at].say}
            </p>
          </div>
          <div role="group" aria-label="Choose something to ask" className="choices">
            {lines.map((l, i) => (
              <button
                key={l.ask}
                type="button"
                className="choice bg-snow"
                aria-pressed={at === i}
                onClick={() => {
                  setAt(i);
                  setSignal((s) => ({ n: s.n + 1, peek: !!l.peek }));
                  onPick?.(i);
                }}
              >
                {l.ask}
              </button>
            ))}
          </div>
        </div>
        <div className="talk-me">
          <Portrait bare signal={signal} />
        </div>
      </div>
      <div className="road-strip" aria-hidden />
    </header>
  );
}
