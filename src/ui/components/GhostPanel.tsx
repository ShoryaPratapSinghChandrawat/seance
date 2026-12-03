import type { GhostResponse } from "../../ghost/schema";
import { Corners } from "./shared";

interface Props {
  ghost: GhostResponse | null;
  busy: boolean;
  canConsult: boolean;
  onConsult: () => void;
}

export default function GhostPanel({ ghost, busy, canConsult, onConsult }: Props) {
  return (
    <section className="panel ghost-panel reveal reveal-d1" aria-labelledby="ghost-title">
      <Corners />
      <div className="panel-head">
        <h2 className="panel-title" id="ghost-title"><span className="tick" aria-hidden="true">☾</span>The Ghost Agent</h2>
        {ghost && (
          <span className={"badge " + ghost.source}>
            <span className="badge-dot" aria-hidden="true" />
            {ghost.source === "ghost" ? "AI opinion" : "deterministic"}
          </span>
        )}
      </div>

      {!ghost ? (
        <div>
          <p className="ghost-empty">
            The Ghost interprets the evidence and offers an opinion on why the artifact died and how it
            might be revived. It never decides the verdict — the runtime does.
          </p>
          <button className="btn btn-ghost btn-sm" onClick={onConsult} disabled={busy || !canConsult} style={{ marginTop: 14 }}>
            {busy ? "Consulting…" : "Consult the Ghost"}
          </button>
        </div>
      ) : (
        <div>
          <p className="ghost-prose">{ghost.diagnosis.causeOfDeath}</p>
          <div className="ghost-block">
            <h4>Risks</h4>
            <ul className="risk-list">
              {ghost.diagnosis.risks.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          </div>
          <div className="ghost-block">
            <h4>Strategy</h4>
            <p>{ghost.diagnosis.strategy}</p>
          </div>
          <div className="ghost-block">
            <h4>Expected outcome — opinion</h4>
            <span className="outcome-chip" data-o={ghost.diagnosis.expectedOutcome}>
              {ghost.diagnosis.expectedOutcome.replace(/_/g, " ")}
            </span>
          </div>
          {ghost.note && <p className="ghost-note">{ghost.note}</p>}
          <p className="ghost-disclaimer">
            This is an interpretation, not a verdict. The final status is decided only by the deterministic
            evaluator from the measured runtime result.
          </p>
          <button className="btn btn-ghost btn-sm" onClick={onConsult} disabled={busy} style={{ marginTop: 12 }}>
            {busy ? "Consulting…" : "Re-consult"}
          </button>
        </div>
      )}
    </section>
  );
}
