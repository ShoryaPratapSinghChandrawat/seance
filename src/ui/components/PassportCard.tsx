import type { CSSProperties } from "react";
import type { PreservationPassport } from "../../passport/passport";
import Seal, { STATUS_COLOR } from "./Seal";
import { Corners, Datum } from "./shared";

interface Props {
  passport: PreservationPassport;
  onDownload: () => void;
  onReset: () => void;
}

export default function PassportCard({ passport: p, onDownload, onReset }: Props) {
  const fmt = p.artifact.format === "SWF" ? `SWF v${p.artifact.swfVersion ?? "?"}` : "Unknown";
  const stage = p.artifact.width != null ? `${p.artifact.width}×${p.artifact.height} · ${p.artifact.fps}fps` : "—";
  return (
    <section className="panel passport-panel reveal" aria-labelledby="passport-title">
      <Corners />
      <div className="panel-head">
        <h2 className="panel-title" id="passport-title"><span className="tick" style={{ color: "var(--gold)" }} aria-hidden="true">✦</span>Preservation Passport</h2>
        <span className="label">No. {p.artifact.sha256.slice(0, 8).toUpperCase()}</span>
      </div>

      <div className="passport-top" style={{ "--seal-color": STATUS_COLOR[p.status] } as CSSProperties}>
        <Seal status={p.status} />
        <div className="verdict-head">
          <h3 className="verdict-status">{p.status.replace(/_/g, " ")}</h3>
          <p className="verdict-rationale">{p.statusRationale}</p>
        </div>
      </div>

      <div className="passport-fields">
        <Datum k="Artifact" v={p.artifact.fileName} />
        <Datum k="Format / version" v={fmt} />
        <Datum k="Stage / fps" v={stage} />
        <Datum k="ActionScript" v={p.artifact.actionScript} />
        <Datum k="Runtime" v={`${p.runtime.id} ${p.runtime.version ?? ""} · ${p.runtime.outcome.replace(/_/g, " ")}`} />
        <Datum k="Coverage" v={p.artifact.analysisCoverage} />
        <Datum k="Diagnosis" v={p.diagnosisSource === "none" ? "not consulted" : p.diagnosisSource} />
        <Datum k="Issued" v={new Date(p.generatedAt).toLocaleString()} />
        <Datum k="SHA-256" v={<span className="hash">{p.artifact.sha256}</span>} wide />
      </div>

      <div className="passport-actions">
        <button className="btn btn-primary btn-sm" onClick={onDownload}>Download passport (JSON)</button>
        <button className="btn btn-sm" onClick={() => window.print()}>Print</button>
        <button className="btn btn-sm" onClick={onReset}>Summon another</button>
      </div>

      <details className="passport-limits">
        <summary>Honest limitations</summary>
        <ul>
          {p.limitations.map((l, i) => <li key={i}>{l}</li>)}
        </ul>
      </details>
    </section>
  );
}
