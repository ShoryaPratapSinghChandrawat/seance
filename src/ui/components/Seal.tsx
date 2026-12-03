import type { CSSProperties } from "react";
import type { FinalStatus } from "../../passport/status";

export const STATUS_COLOR: Record<FinalStatus, string> = {
  RESURRECTED: "var(--st-resurrected)",
  PARTIAL: "var(--st-partial)",
  CANNOT_RESURRECT: "var(--st-cannot)",
  UNVERIFIED: "var(--st-unverified)",
};

const META: Record<FinalStatus, { mark: string; label: string }> = {
  RESURRECTED: { mark: "✳", label: "Resurrected" },
  PARTIAL: { mark: "◐", label: "Partial" },
  CANNOT_RESURRECT: { mark: "✕", label: "Cannot" },
  UNVERIFIED: { mark: "?", label: "Unverified" },
};

export default function Seal({ status }: { status: FinalStatus }) {
  const m = META[status];
  return (
    <div
      className="seal"
      style={{ "--seal-color": STATUS_COLOR[status] } as CSSProperties}
      role="img"
      aria-label={`Preservation status: ${status.replace(/_/g, " ")}`}
    >
      <div className="seal-inner">
        <div className="seal-mark" aria-hidden="true">{m.mark}</div>
        <div className="seal-status">{m.label}</div>
      </div>
    </div>
  );
}
