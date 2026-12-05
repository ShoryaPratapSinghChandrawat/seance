import { useRef, useState } from "react";

interface Props {
  onFile: (f: File) => void;
  busy: boolean;
}

/**
 * The summon circle — upload-only. The original sample relics live in the Archive
 * section; this is where a visitor brings their own .swf. Bytes are read locally.
 */
export default function DropZone({ onFile, busy }: Props) {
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
          <p className="dropzone-hint">Drop a .swf file here, or choose one. It is examined in your browser and never uploaded. Prefer a relic? <a className="archive-link" href="#archive">Browse the Archive ↑</a></p>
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
      <p className="privacy-note">
        <strong>The bytes stay with you.</strong> SÉANCE analyzes the file locally. Only the evidence
        report (JSON) may be sent to the Ghost Agent, and only if you ask. Nothing executes on a server.
      </p>
    </div>
  );
}
