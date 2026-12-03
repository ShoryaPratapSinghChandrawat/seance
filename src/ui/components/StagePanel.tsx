import { forwardRef } from "react";
import type { RuntimeOutcome } from "../../passport/status";
import { Corners } from "./shared";

interface Props {
  showIdle: boolean;
  busy: boolean;
  outcome: RuntimeOutcome | null;
  detail: string | null;
  canManifest: boolean;
  onManifest: () => void;
  onEject: () => void;
}

const OUTCOME_META: Record<RuntimeOutcome, { icon: string; title: string }> = {
  LOADED: { icon: "✳", title: "Loaded" },
  LOAD_FAILED: { icon: "✕", title: "Load failed" },
  RUNTIME_ERROR: { icon: "✕", title: "Runtime error" },
  RUNTIME_UNAVAILABLE: { icon: "?", title: "Runtime unavailable" },
};

const StagePanel = forwardRef<HTMLDivElement, Props>(function StagePanel(
  { showIdle, busy, outcome, detail, canManifest, onManifest, onEject },
  ref,
) {
  return (
    <section className="panel stage-panel reveal reveal-d1" aria-labelledby="stage-title">
      <Corners />
      <div className="panel-head">
        <h2 className="panel-title" id="stage-title"><span className="tick" aria-hidden="true">◎</span>The Manifestation</h2>
        <span className="label">Ruffle · self-hosted</span>
      </div>

      <div className="stage-frame">
        <div className="stage-screen" ref={ref} />
        {showIdle && !busy && (
          <div className="stage-idle">
            <div>
              <p>The artifact waits beyond the veil.</p>
              <button className="btn btn-primary btn-sm" onClick={onManifest} disabled={!canManifest}>
                Begin the manifestation
              </button>
              {!canManifest && <p className="label" style={{ marginTop: 12 }}>Not a SWF — cannot manifest</p>}
            </div>
          </div>
        )}
        {busy && (
          <div className="stage-loading" role="status" aria-live="polite">
            <div className="spinner" aria-hidden="true" />
            <span>READING THE RUNTIME</span>
          </div>
        )}
      </div>

      {outcome && (
        <div className="outcome-banner" data-o={outcome} role="status" aria-live="polite">
          <span className="ob-icon" aria-hidden="true">{OUTCOME_META[outcome].icon}</span>
          <span className="ob-text">
            <span className="ob-title">{OUTCOME_META[outcome].title}</span>
            <span className="ob-detail">{detail}</span>
          </span>
        </div>
      )}

      <div className="stage-controls">
        {outcome && canManifest && (
          <button className="btn btn-sm" onClick={onManifest}>Manifest again</button>
        )}
        {outcome && (
          <button className="btn btn-sm" onClick={onEject}>Eject</button>
        )}
      </div>

      <p className="ref-caption" style={{ marginTop: 12 }}>
        Networking restricted: allowNetworking=none · openUrlMode=deny · allowScriptAccess=false · same-origin CSP.
      </p>
    </section>
  );
});

export default StagePanel;
