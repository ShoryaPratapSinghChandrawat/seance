import { motion } from "motion/react";
import { SAMPLES, type SampleDef } from "../../samples";

const GLYPH: Record<string, string> = {
  sigil: "✳",
  relic: "☾",
  echo: "⟁",
  vault: "◈",
  fractured: "◬",
  text: "⌀",
};

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface Props {
  onSample: (s: SampleDef) => void;
  busy: boolean;
}

/**
 * The Archive — the real original artifacts presented as preserved digital relics.
 * Selecting one summons it into the chamber (the existing analyze flow). No invented
 * records: every item maps to a committed sample fixture.
 */
export default function Archive({ onSample, busy }: Props) {
  return (
    <section className="section archive" id="archive" aria-labelledby="archive-title">
      <div className="section-head">
        <span className="section-index">§ 01</span>
        <div>
          <p className="eyebrow"><span>THE ARCHIVE</span><span className="eyebrow-line" /></p>
          <h2 className="section-title" id="archive-title">Forgotten software, kept alive.</h2>
          <p className="section-sub">
            A collection of original digital relics. Choose one to summon it into the chamber —
            its bytes are read locally, examined, and given an honest chance to run again.
          </p>
        </div>
      </div>

      <div className="relic-grid">
        {SAMPLES.map((s, i) => (
          <motion.button
            key={s.id}
            className="relic-card glass"
            data-showcase={s.kind === "showcase"}
            onClick={() => onSample(s)}
            disabled={busy}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6, delay: i * 0.06, ease: EASE }}
            whileHover={{ y: -6 }}
          >
            <span className="relic-case" aria-hidden="true">
              <span className="relic-glyph">{GLYPH[s.id] ?? "✳"}</span>
              <span className="relic-scan" />
            </span>
            <span className="relic-body">
              <span className="relic-meta">
                <span className="relic-no">{String(i + 1).padStart(2, "0")}</span>
                <span className={"relic-tag" + (s.kind === "fixture" ? " fixture" : "")}>
                  {s.kind === "showcase" ? "demo" : "fixture"}
                </span>
              </span>
              <h3 className="relic-name">{s.name}</h3>
              <span className="relic-blurb">{s.blurb}</span>
              <span className="relic-expected">→ {s.expected}{s.constructed ? " · constructed" : ""}</span>
              <span className="relic-cta">Summon into the chamber →</span>
            </span>
          </motion.button>
        ))}
      </div>
    </section>
  );
}
