export type SpecimenState = "idle" | "reading" | "manifesting" | "verdict";

const STATE_LABEL: Record<SpecimenState, string> = {
  idle: "AWAITING ARTIFACT",
  reading: "READING EVIDENCE",
  manifesting: "MANIFESTING",
  verdict: "PASSPORT ISSUED",
};
const CORE: Record<SpecimenState, string> = { idle: "S", reading: "R", manifesting: "M", verdict: "P" };

export default function SpecimenCard({ state, fileName }: { state: SpecimenState; fileName: string | null }) {
  const specimen = fileName ? fileName.slice(0, 20).toUpperCase() : "00";
  return (
    <aside className="artifact-card" aria-label="Live specimen monitor">
      <div className="card-topline">
        <span>SPECIMEN / {specimen}</span>
        <span>STATUS: {STATE_LABEL[state]}</span>
      </div>
      <div className="orbital-art" aria-hidden="true">
        <span className="orbit orbit-one" />
        <span className="orbit orbit-two" />
        <span className="orbit orbit-three" />
        <span className="core" data-state={state}>{CORE[state]}</span>
        <span className="spark spark-a">✳</span>
        <span className="spark spark-b">·</span>
      </div>
      <div className="card-caption">
        <span className="caption-index">01 — PRESERVATION</span>
        <span className="caption-rule" />
        <p>Not nostalgia.<br /><strong>A second chance.</strong></p>
      </div>
      <span className="card-corner">S / 26</span>
    </aside>
  );
}
