const NODES = [
  { n: "01", t: "Summon", d: "Drop a .swf. The bytes are read locally in your browser — never uploaded, never executed on a server." },
  { n: "02", t: "Reading", d: "A deterministic binary parser extracts format, stage, frame rate, ActionScript and potential external references." },
  { n: "03", t: "Manifestation", d: "Ruffle runs the artifact in your browser with networking restricted. The real runtime result is measured." },
  { n: "04", t: "Passport", d: "A deterministic evaluator decides the status and issues an honest Preservation Passport you can download." },
];

const PRINCIPLES = [
  { t: "Failure is a valid result", d: "A truncated, unsupported or non-Flash file is reported honestly. SÉANCE never fakes a successful load or claims compatibility it did not demonstrate." },
  { t: "The AI never decides", d: "The Ghost Agent offers an opinion only. The final status comes exclusively from the deterministic evaluator using the evidence and the measured runtime outcome." },
  { t: "Evidence, not dependencies", d: "URLs found by a byte scan are potential external references, not proven dependencies. SÉANCE reports them and never fetches them." },
];

export default function HowItWorks() {
  return (
    <section className="section how-section" id="how" aria-labelledby="how-title">
      <div className="section-head">
        <span className="section-index">§ 03</span>
        <div>
          <h2 className="section-title" id="how-title">How the séance works</h2>
          <p className="section-sub">Four movements, one principle: the evidence speaks, the runtime decides, and the verdict stays honest.</p>
        </div>
      </div>
      <div className="pipeline">
        {NODES.map((node) => (
          <div className="pipe-node" key={node.n}>
            <span className="pipe-num">{node.n}</span>
            <h3>{node.t}</h3>
            <p>{node.d}</p>
          </div>
        ))}
      </div>
      <div className="principles">
        {PRINCIPLES.map((p) => (
          <div className="principle" key={p.t}>
            <h4>{p.t}</h4>
            <p>{p.d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
