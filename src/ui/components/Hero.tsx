import { lazy, Suspense } from "react";
import { motion } from "motion/react";
import { useCapability } from "../three/useCapability";
import SigilFallback from "./SigilFallback";

const SeanceTable = lazy(() => import("../three/SeanceTable"));

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.15 } },
};
const word = {
  hidden: { opacity: 0, y: 28, filter: "blur(8px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.8, ease: EASE } },
};

interface Props {
  onBegin: () => void;
  onExplore: () => void;
  onHow: () => void;
  onSummon: () => void;
}

export default function Hero({ onBegin, onExplore, onHow, onSummon }: Props) {
  const { reduced, low, webgl } = useCapability();
  const show3D = webgl && !reduced;
  const actions = { onArchive: onExplore, onChamber: onBegin, onHow, onSummon };

  return (
    <section className="hero" id="home" aria-labelledby="hero-title">
      <div className="hero-copy">
        <motion.p
          className="eyebrow hero-eyebrow"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <span className="eyebrow-star" aria-hidden="true">✦</span>
          <span>THE DIGITAL AFTERLIFE</span>
        </motion.p>

        <motion.h1 id="hero-title" className="hero-title" variants={container} initial="hidden" animate="show">
          <span className="hero-line">
            <motion.span variants={word}>Some</motion.span>{" "}
            <motion.span variants={word}>software</motion.span>
          </span>
          <span className="hero-line">
            <motion.span variants={word}>never</motion.span>{" "}
            <motion.span variants={word} className="grad-word"><em>really</em></motion.span>{" "}
            <motion.span variants={word}>dies.</motion.span>
          </span>
        </motion.h1>

        <motion.p
          className="intro hero-intro"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
        >
          A digital séance for departed software. Revisit the tools, languages, and digital
          ghosts that shaped our world — examined honestly, and given a chance to run again.
        </motion.p>

        <motion.div
          className="hero-actions"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.7 }}
        >
          <button className="btn btn-primary btn-lg magnetic" onClick={onBegin}>
            Begin a Séance <span aria-hidden="true">→</span>
          </button>
          <button className="btn btn-quiet btn-lg" onClick={onExplore}>
            Explore the Archive <span aria-hidden="true">→</span>
          </button>
        </motion.div>

        <motion.div
          className="archive-status glass"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 1 }}
        >
          <span className="status-dot" aria-hidden="true" />
          <span className="as-label">ARCHIVE STATUS</span>
          <span className="as-divider" aria-hidden="true" />
          <span className="as-text">A few signals remain…</span>
        </motion.div>
      </div>

      <div className="hero-stage" aria-hidden="true">
        <div className="hero-stage-glow" />
        {show3D ? (
          <Suspense fallback={<SigilFallback />}>
            <SeanceTable quality={low ? "low" : "high"} actions={actions} />
          </Suspense>
        ) : (
          <SigilFallback />
        )}
      </div>
    </section>
  );
}
