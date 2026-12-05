export default function About() {
  return (
    <section className="section about-section" id="about" aria-labelledby="about-title">
      <div className="section-head">
        <span className="section-index">§ 04</span>
        <div>
          <p className="eyebrow"><span>THE STORY</span><span className="eyebrow-line" /></p>
          <h2 className="section-title" id="about-title">Why we hold a séance for software.</h2>
        </div>
      </div>
      <div className="about-grid">
        <p className="about-lead">
          When Flash was discontinued, countless interactive artifacts went dark — games,
          experiments, art, the small strange things that made the early web feel alive.
          SÉANCE is a preservation lab that gives them a chance to run again, and tells you
          the truth about whether they did.
        </p>
        <div className="about-body">
          <p>
            The principle is simple: <strong>failure is a valid result.</strong> SÉANCE never
            fakes a successful load. A deterministic parser reads the evidence, an optional
            Ghost Agent offers an opinion, the real runtime decides, and a Preservation
            Passport records the honest verdict.
          </p>
          <p>
            Everything runs in your browser. The bytes stay local, the runtime is self-hosted
            and network-restricted, and there is no telemetry. It is open source under MIT.
          </p>
          <div className="about-stats">
            <div className="about-stat"><b>4</b><span>honest verdicts</span></div>
            <div className="about-stat"><b>0</b><span>bytes uploaded</span></div>
            <div className="about-stat"><b>100%</b><span>local analysis</span></div>
          </div>
        </div>
      </div>
    </section>
  );
}
