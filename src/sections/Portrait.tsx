import { Picture } from "../components/Picture";

export function Portrait() {
  return (
    <div className="portrait max-w-[24rem]">
      <Picture
        name="profile"
        alt="Suraj Tamang in a green double-breasted suit and sunglasses"
        widths={[240, 480, 960]}
        sizes="(max-width: 900px) 170vw, 660px"
        width={960}
        height={960}
      />
    </div>
  );
}
