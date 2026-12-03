import { useRef, useState } from "react";
import { SAMPLES, type SampleDef } from "../../samples";

interface Props {
  onFile: (f: File) => void;
  onSample: (s: SampleDef) => void;
  busy: boolean;
}

export default function DropZone({ onFile, onSample, busy }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (files && files[0]) onFile(files[0]);
  };

  return (
    <div className="summon">
      <div
        className="dropzone"
        data-drag={drag}
        role="button"
        tabIndex={0}
        aria-label="Upload a SWF artifact for examination"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handleFiles(e.dataTransfer.files); }}
      >
        <div className="dropzone-ring" aria-hidden="true" />
        <div className="dropzone-inner">
          <p className="dropzone-title">Place the artifact<br />within the circle</p>
          <p className="dropzone-hint">Drop a .swf file here, or choose one. It is examined in your browser and never uploaded.</p>
          <span className="btn btn-primary btn-sm">{busy ? "Reading…" : "Choose an artifact"}</span>
          <p className="dropzone-meta">SWF · up to 32 MB · FWS / CWS / ZWS</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".swf,application/x-shockwave-flash"
          className="visually-hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      <div className="summon-side">
        <p className="privacy-note">
          <strong>The bytes stay with you.</strong> SÉANCE analyzes the file locally. Only the evidence
          report (JSON) may be sent to the Ghost Agent, and only if you ask. Nothing executes on a server.
        </p>
        <div>
          <p className="label samples-label">Summon a sample artifact</p>
          <div className="sample-grid">
            {SAMPLES.map((s) => (
              <button
                key={s.id}
                className="sample-btn"
                data-showcase={s.kind === "showcase"}
                onClick={() => onSample(s)}
                disabled={busy}
              >
                <span className="sample-name">
                  {s.name}
                  <span className={"sample-tag" + (s.kind === "fixture" ? " fixture" : "")}>
                    {s.kind === "showcase" ? "demo" : "fixture"}
                  </span>
                </span>
                <span className="sample-blurb">{s.blurb}</span>
                <span className="sample-expected">→ {s.expected}{s.constructed ? " · constructed" : ""}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
