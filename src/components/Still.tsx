/** Pre-rendered picture of one of the 3D models (scripts/render-stills.mjs). */
export function Still({
  name,
  width,
  height,
  alt = "",
  className,
  eager = false,
}: {
  name: string;
  width: number;
  height: number;
  alt?: string;
  className?: string;
  eager?: boolean;
}) {
  return (
    <img
      src={`/img/models/${name}.webp`}
      width={width}
      height={height}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={className}
    />
  );
}
