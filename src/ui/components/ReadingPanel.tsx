import type { ArtifactReport } from "../../analyzer/report";
import { Corners, Datum } from "./shared";

export default function ReadingPanel({ report }: { report: ArtifactReport }) {
  return (
    <section className="panel reveal" aria-labelledby="reading-title">
      <Corners />
      <div className="panel-head">
        <h2 className="panel-title" id="reading-title"><span className="tick" aria-hidden="true">✳</span>The Reading</h2>
        <span className={"badge " + (report.analysisCoverage === "COMPLETE" ? "complete" : "limited")}>
          <span className="badge-dot" aria-hidden="true" />{report.analysisCoverage} coverage
        </span>
      </div>

      <div className="reading-grid">
        <Datum k="File" v={report.fileName} />
        <Datum k="Format" v={report.format === "SWF" ? `Flash SWF · v${report.swfVersion ?? "?"}` : "Unknown"} />
        <Datum k="Compression" v={report.compression ?? "—"} />
        <Datum k="Stage" v={report.width != null ? `${report.width} × ${report.height} px` : "—"} />
        <Datum k="Frame rate" v={report.fps != null ? `${report.fps} fps` : "—"} />
        <Datum k="ActionScript" v={report.actionScript} />
        <Datum k="Size" v={`${(report.sizeBytes / 1024).toFixed(1)} KB`} />
        <Datum k="SHA-256" v={<span className="hash">{report.sha256}</span>} wide />
        <div className="datum datum-wide">
          <span className="datum-key">Potential external references</span>
          {report.externalUrlReferences.length > 0 ? (
            <div className="ref-list">
              {report.externalUrlReferences.map((u) => (
                <span className="ref-chip" key={u}>{u}</span>
              ))}
            </div>
          ) : (
            <span className="ref-empty">None found by byte scan.</span>
          )}
          <span className="ref-caption">Not verified as required by the application. SÉANCE never fetches these.</span>
        </div>
      </div>

      {report.notes.length > 0 && (
        <ul className="notes">
          {report.notes.map((n, i) => <li key={i}>{n}</li>)}
        </ul>
      )}
    </section>
  );
}
