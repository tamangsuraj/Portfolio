import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Still } from "../components/Still";
import { useCapabilities } from "../hooks/useCapabilities";
import type { Exhibits } from "../three/exhibits";

/** Suraj as a 3D character. Watches the pointer; a click lifts the sunglasses. */
export function Portrait({ bare = false, signal }: { bare?: boolean; signal?: { n: number; peek: boolean } }) {
  const { webgl, reducedMotion } = useCapabilities();
  const view = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Exhibits | null>(null);
  const [ready, setReady] = useState(false);
  const live = webgl && !reducedMotion;

  useEffect(() => {
    const cv = view.current;
    if (!live || !cv) return;
    let dead = false;
    let near = false;
    let started = false;
    const ro = new ResizeObserver(() => engine.current?.resize("me"));
    const io = new IntersectionObserver(
      async ([e]) => {
        near = e.isIntersecting;
        if (near && !started) {
          started = true;
          const { Exhibits } = await import("../three/exhibits");
          if (dead) return;
          try {
            engine.current = new Exhibits();
          } catch {
            return; // no WebGL: the still stays
          }
          engine.current.attach("me", cv, () => setReady(true));
          ro.observe(cv);
        }
        engine.current?.show("me", near);
      },
      { rootMargin: "300px" },
    );
    io.observe(cv);
    return () => {
      dead = true;
      io.disconnect();
      ro.disconnect();
      engine.current?.dispose();
      engine.current = null;
      setReady(false);
    };
  }, [live]);

  useEffect(() => {
    if (!signal?.n) return;
    if (signal.peek) engine.current?.poke("me");
    else engine.current?.set("me", signal.n);
  }, [signal]);

  const look = (e: PointerEvent<HTMLElement>, over: boolean) => {
    const b = e.currentTarget.getBoundingClientRect();
    engine.current?.point("me", ((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2, over);
  };

  return (
    <div className={bare ? undefined : "max-w-[24rem]"}>
      <div className={bare ? "portrait portrait-bare" : "portrait"}>
        {!ready && <Still name="me" width={960} height={1200} alt="Cartoon of Suraj Tamang in a green double-breasted suit and sunglasses" />}
        <canvas ref={view} role="img" aria-label="Cartoon of Suraj Tamang in a green double-breasted suit and sunglasses" hidden={!live} />
        {ready && (
          <button
            type="button"
            aria-label="Lift the sunglasses"
            className="cursor-pointer rounded-[14px]"
            onPointerMove={(e) => look(e, true)}
            onPointerLeave={(e) => look(e, false)}
            onClick={() => engine.current?.poke("me")}
          />
        )}
      </div>
    </div>
  );
}
