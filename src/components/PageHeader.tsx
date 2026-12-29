import type { ReactNode } from "react";
import { Breadcrumbs } from "./Breadcrumbs";
import { Still } from "./Still";

export type Rider = "suv" | "tractor" | "excavator" | "tipper" | "bike" | "hatch";
/** width/height of the side-on stills, and how big each sits on the strip. */
const RIDERS: Record<Rider, string> = {
  suv: "w-[clamp(150px,21vw,300px)]",
  hatch: "w-[clamp(140px,19vw,270px)]",
  bike: "w-[clamp(120px,15vw,220px)]",
  tractor: "w-[clamp(140px,19vw,270px)]",
  excavator: "w-[clamp(190px,28vw,420px)]",
  tipper: "w-[clamp(200px,30vw,440px)]",
};

/** Every inner page opens on a colour field, with one machine driving in along the road. */
export function PageHeader({
  path,
  h1,
  lede,
  field = "field-sky",
  rider = "suv",
  children,
}: {
  path: string;
  h1: string;
  lede?: string;
  field?: string;
  rider?: Rider;
  children?: ReactNode;
}) {
  return (
    <header className={field}>
      <div className="wrap flex min-h-[min(38rem,78svh)] flex-col justify-center pb-[clamp(9rem,17vw,16rem)] pt-28">
        <Breadcrumbs path={path} />
        <h1 className="t-1 mt-5 max-w-[15ch]">{h1}</h1>
        {lede && <p className="lede mt-6 max-w-[46ch] font-medium">{lede}</p>}
        {children}
      </div>
      <div className="road-strip" aria-hidden>
        <Still name={`side-${rider}`} width={800} height={500} eager className={`road-rider ${RIDERS[rider]}`} />
      </div>
    </header>
  );
}
