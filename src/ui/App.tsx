import { useCallback, useEffect, useReducer, useRef } from "react";
import { MotionConfig } from "motion/react";
import { analyzeArtifact, type ArtifactReport } from "../analyzer/index";
import { consultGhost, type GhostResponse } from "../ghost/index";
import { buildPassport, serializePassport, type PreservationPassport } from "../passport/index";
import type { RuntimeOutcome } from "../passport/status";
import { rufflePlugin, RUFFLE_VERSION, type RuntimeHandle } from "../runtime/index";
import { loadSampleBytes, SAMPLES, type SampleDef } from "../samples";
import Background from "./components/Background";
import Nav from "./components/Nav";
import Hero from "./components/Hero";
import Archive from "./components/Archive";
import About from "./components/About";
import StepRail from "./components/StepRail";
import DropZone from "./components/DropZone";
import ReadingPanel from "./components/ReadingPanel";
import GhostPanel from "./components/GhostPanel";
import StagePanel from "./components/StagePanel";
import PassportCard from "./components/PassportCard";
import HowItWorks from "./components/HowItWorks";
import Limits from "./components/Limits";

type Phase = "idle" | "analyzing" | "reading" | "manifesting" | "verdict";
const HARD_MAX_BYTES = 128 * 1024 * 1024; // refuse to read absurdly large files into memory

interface State {
  phase: Phase;
  fileName: string | null;
  bytes: Uint8Array | null;
  report: ArtifactReport | null;
  error: string | null;
  ghost: GhostResponse | null;
  ghostBusy: boolean;
  outcome: RuntimeOutcome | null;
  runtimeDetail: string | null;
  runtimeAttempted: boolean;
  runtimeBusy: boolean;
  passport: PreservationPassport | null;
}

const initial: State = {
  phase: "idle", fileName: null, bytes: null, report: null, error: null,
  ghost: null, ghostBusy: false, outcome: null, runtimeDetail: null,
  runtimeAttempted: false, runtimeBusy: false, passport: null,
};

type Action =
  | { type: "SUMMON"; fileName: string }
  | { type: "ANALYZED"; bytes: Uint8Array; report: ArtifactReport }
  | { type: "ANALYZE_ERROR"; error: string }
  | { type: "GHOST_BUSY" }
  | { type: "GHOST_DONE"; ghost: GhostResponse }
  | { type: "MANIFEST_BUSY" }
  | { type: "RUNTIME_RESULT"; outcome: RuntimeOutcome; detail: string; attempted: boolean }
  | { type: "PASSPORT"; passport: PreservationPassport }
  | { type: "EJECT" }
  | { type: "RESET" };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "SUMMON":
      return { ...initial, phase: "analyzing", fileName: action.fileName };
    case "ANALYZED":
      return { ...state, phase: "reading", bytes: action.bytes, report: action.report, error: null };
    case "ANALYZE_ERROR":
      return { ...state, phase: "reading", error: action.error, report: null, bytes: null };
    case "GHOST_BUSY":
      return { ...state, ghostBusy: true };
    case "GHOST_DONE":
      return { ...state, ghost: action.ghost, ghostBusy: false };
    case "MANIFEST_BUSY":
      return { ...state, phase: "manifesting", runtimeBusy: true, outcome: null, runtimeDetail: null, passport: null };
    case "RUNTIME_RESULT":
      return { ...state, runtimeBusy: false, outcome: action.outcome, runtimeDetail: action.detail, runtimeAttempted: action.attempted };
    case "PASSPORT":
      return { ...state, phase: "verdict", passport: action.passport };
    case "EJECT":
      return { ...state, phase: state.report ? "reading" : state.phase, outcome: null, runtimeDetail: null, runtimeBusy: false, passport: null };
    case "RESET":
      return initial;
  }
}

function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, initial);
  const stateRef = useRef(state);
  stateRef.current = state;
  const stageRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<RuntimeHandle | null>(null);

  useEffect(() => () => handleRef.current?.destroy(), []);

  const scrollToChamber = () => {
    document.getElementById("chamber")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const scrollToArchive = () => {
    document.getElementById("archive")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const scrollToHow = () => {
    document.getElementById("how")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const makePassport = useCallback((outcome: RuntimeOutcome, attempted: boolean): PreservationPassport | null => {
    const s = stateRef.current;
    if (!s.report) return null;
    return buildPassport({
      report: s.report,
      outcome,
      runtimeId: rufflePlugin.id,
      runtimeVersion: RUFFLE_VERSION,
      runtimeAttempted: attempted,
      diagnosis: s.ghost?.diagnosis ?? null,
      diagnosisSource: s.ghost?.source ?? "none",
      userAgent: typeof navigator !== "undefined" ? navigator.userAgent : null,
    });
  }, []);

  const examine = useCallback(async (fileName: string, getBytes: () => Promise<Uint8Array>) => {
    dispatch({ type: "SUMMON", fileName });
    scrollToChamber();
    try {
      const bytes = await getBytes();
      const report = await analyzeArtifact({ fileName, bytes });
      dispatch({ type: "ANALYZED", bytes, report });
    } catch (e) {
      dispatch({ type: "ANALYZE_ERROR", error: errMsg(e) });
    }
  }, []);

  const summonFile = useCallback((file: File) => {
    if (file.size > HARD_MAX_BYTES) {
      dispatch({ type: "SUMMON", fileName: file.name });
      dispatch({ type: "ANALYZE_ERROR", error: `This file is ${(file.size / 1048576).toFixed(0)} MB — too large to examine in the browser (limit ${HARD_MAX_BYTES / 1048576} MB).` });
      scrollToChamber();
      return;
    }
    void examine(file.name, async () => new Uint8Array(await file.arrayBuffer()));
  }, [examine]);

  const summonSample = useCallback((s: SampleDef) => {
    void examine(s.file, () => loadSampleBytes(s.file));
  }, [examine]);

  const summonSigil = useCallback(() => {
    const sigil = SAMPLES.find((s) => s.id === "sigil");
    if (sigil) summonSample(sigil);
  }, [summonSample]);

  const consult = useCallback(async () => {
    const s = stateRef.current;
    if (!s.report) return;
    dispatch({ type: "GHOST_BUSY" });
    const ghost = await consultGhost(s.report);
    dispatch({ type: "GHOST_DONE", ghost });
    // If a passport already exists, re-issue it with the new interpretation.
    if (stateRef.current.phase === "verdict" && stateRef.current.outcome) {
      const p = makePassport(stateRef.current.outcome, stateRef.current.runtimeAttempted);
      if (p) dispatch({ type: "PASSPORT", passport: p });
    }
  }, [makePassport]);

  const manifest = useCallback(async () => {
    const s = stateRef.current;
    if (!s.report || !s.bytes || s.report.format !== "SWF") return;
    handleRef.current?.destroy();
    handleRef.current = null;
    dispatch({ type: "MANIFEST_BUSY" });
    const el = stageRef.current;
    if (!el) {
      dispatch({ type: "RUNTIME_RESULT", outcome: "RUNTIME_UNAVAILABLE", detail: "The stage is not mounted.", attempted: true });
      const p = makePassport("RUNTIME_UNAVAILABLE", true);
      if (p) dispatch({ type: "PASSPORT", passport: p });
      return;
    }
    const config = rufflePlugin.configure(s.report);
    const handle = await rufflePlugin.launch(el, s.bytes, config, {
      onOutcome: (outcome, detail) => {
        dispatch({ type: "RUNTIME_RESULT", outcome, detail, attempted: true });
        const p = makePassport(outcome, true);
        if (p) dispatch({ type: "PASSPORT", passport: p });
      },
    });
    handleRef.current = handle;
  }, [makePassport]);

  const issueWithoutRuntime = useCallback(() => {
    const s = stateRef.current;
    if (!s.report) return;
    const outcome: RuntimeOutcome = "RUNTIME_UNAVAILABLE";
    dispatch({ type: "RUNTIME_RESULT", outcome, detail: "The runtime was not attempted because the file is not a Flash SWF.", attempted: false });
    const p = makePassport(outcome, false);
    if (p) dispatch({ type: "PASSPORT", passport: p });
  }, [makePassport]);

  const eject = useCallback(() => {
    handleRef.current?.destroy();
    handleRef.current = null;
    dispatch({ type: "EJECT" });
  }, []);

  const reset = useCallback(() => {
    handleRef.current?.destroy();
    handleRef.current = null;
    dispatch({ type: "RESET" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const download = useCallback(() => {
    const p = stateRef.current.passport;
    if (!p) return;
    const blob = new Blob([serializePassport(p)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `seance-passport-${p.artifact.sha256.slice(0, 8)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, []);

  // Derived presentation state.
  const stepActive = state.phase === "idle" || state.phase === "analyzing" ? 0 : state.phase === "reading" ? 1 : state.phase === "manifesting" ? 2 : 3;
  const stepDone: number[] = [];
  if (state.phase !== "idle") stepDone.push(0);
  if (state.report) stepDone.push(1);
  if (state.outcome) stepDone.push(2);
  if (state.passport) stepDone.push(3);
  const showSummon = state.phase === "idle" || state.phase === "analyzing";
  const canManifest = state.report?.format === "SWF";

  return (
    <MotionConfig reducedMotion="user">
    <div className="page-shell">
      <Background actions={{ onArchive: scrollToArchive, onChamber: scrollToChamber, onHow: scrollToHow, onSummon: summonSigil }} />
      <Nav onEnter={scrollToChamber} />

      <main>
        <Hero onBegin={scrollToChamber} onExplore={scrollToArchive} />

        <Archive onSample={summonSample} busy={state.phase === "analyzing"} />

        <section className="section chamber" id="chamber" aria-labelledby="chamber-title">
        <div className="section-head">
          <span className="section-index">§ 02</span>
          <div>
            <p className="eyebrow"><span>THE SÉANCE</span><span className="eyebrow-line" /></p>
            <h2 className="section-title" id="chamber-title">The Chamber</h2>
            <p className="section-sub">Summon an artifact, read its evidence, manifest it in the browser, and receive its Preservation Passport.</p>
          </div>
        </div>

        <StepRail active={stepActive} done={stepDone} />

        <div aria-live="polite" className="visually-hidden">
          {state.phase === "analyzing" ? "Reading the artifact." : state.phase === "reading" && state.report ? "Reading complete." : state.phase === "verdict" ? "Passport issued." : ""}
        </div>

        {showSummon && <DropZone onFile={summonFile} busy={state.phase === "analyzing"} />}

        {state.error && (
          <div className="ghost-message" role="alert">
            <div className="gm-title">The artifact could not be read</div>
            <p>{state.error}</p>
            <p className="gm-next">Try another file, or summon a relic from the Archive.</p>
            <button className="btn btn-sm" style={{ marginTop: 12 }} onClick={reset}>Return to the circle</button>
          </div>
        )}

        {state.report && (
          <>
            <div className="panel-head" style={{ marginTop: 22, marginBottom: 0 }}>
              <span className="label">Active specimen · {state.report.fileName}</span>
              <button className="btn btn-sm" onClick={reset}>Summon another</button>
            </div>
            <div className="chamber-grid">
              <div className="chamber-col">
                <ReadingPanel report={state.report} />
                <GhostPanel ghost={state.ghost} busy={state.ghostBusy} canConsult={!!state.report} onConsult={() => void consult()} />
              </div>
              <div className="chamber-col">
                <StagePanel
                  ref={stageRef}
                  showIdle={state.phase === "reading" && !state.outcome}
                  busy={state.runtimeBusy}
                  outcome={state.outcome}
                  detail={state.runtimeDetail}
                  canManifest={canManifest}
                  onManifest={() => void manifest()}
                  onEject={eject}
                />
                {state.passport && <PassportCard passport={state.passport} onDownload={download} onReset={reset} />}
              </div>
            </div>

            {state.report.format === "UNKNOWN" && !state.passport && (
              <div className="ghost-message">
                <div className="gm-title">This is not a Flash artifact</div>
                <p>The file carries no SWF signature, so there is nothing for Ruffle to manifest. SÉANCE v1 preserves SWF only.</p>
                <p className="gm-next">You can still issue an honest preservation passport recording the finding.</p>
                <button className="btn btn-primary btn-sm" style={{ marginTop: 12 }} onClick={issueWithoutRuntime}>Issue the Preservation Passport</button>
              </div>
            )}
          </>
        )}
        </section>

        <HowItWorks />
        <About />
        <Limits />
      </main>

      <footer className="footer">
        <div className="footer-close">
          <svg className="footer-sigil" viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="30" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
            <circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1" />
            <path d="M32 18 L44 42 Q32 37 20 42 Z" fill="currentColor" fillOpacity="0.5" />
            <circle cx="32" cy="33" r="3.5" fill="none" stroke="currentColor" strokeOpacity="0.6" />
          </svg>
          <p className="footer-line">The séance ends. The evidence remains.</p>
        </div>
        <div className="footer-meta">
          <span className="footer-mark">SÉANCE</span>
          <span>MADE FOR THE FRAGILE THINGS WE KEEP</span>
          <span>NO TELEMETRY · NO TRACKING · BYTES STAY LOCAL</span>
          <span>SWF + RUFFLE · MIT</span>
        </div>
      </footer>
    </div>
    </MotionConfig>
  );
}
