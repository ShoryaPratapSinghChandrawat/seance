import type { ReactNode } from "react";

export function Corners() {
  return (
    <>
      <span className="corner tl" aria-hidden="true" />
      <span className="corner tr" aria-hidden="true" />
      <span className="corner bl" aria-hidden="true" />
      <span className="corner br" aria-hidden="true" />
    </>
  );
}

export function Datum({ k, v, wide }: { k: string; v: ReactNode; wide?: boolean }) {
  return (
    <div className={"datum" + (wide ? " datum-wide" : "")}>
      <span className="datum-key">{k}</span>
      <span className="datum-val">{v}</span>
    </div>
  );
}
