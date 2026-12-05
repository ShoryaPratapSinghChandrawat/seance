export default function Limits() {
  return (
    <section className="section limits-section" id="limits" aria-labelledby="limits-title">
      <div className="section-head">
        <span className="section-index">§ 05</span>
        <div>
          <h2 className="section-title" id="limits-title">Safety &amp; honest limits</h2>
          <p className="section-sub">What SÉANCE protects against, and what it does not claim. No emulator is a perfect sandbox, and no verdict is a guarantee.</p>
        </div>
      </div>
      <div className="limits-grid">
        <div className="limit-card">
          <h4><span className="tick" aria-hidden="true">◎</span>Network protection (layered)</h4>
          <ul>
            <li>Ruffle runs with allowNetworking=none, openUrlMode=deny and allowScriptAccess=false. In Ruffle 0.8.0 this blocks all URL navigation and AVM2 networking APIs.</li>
            <li>A same-origin Content-Security-Policy (connect-src 'self', object-src 'none', form-action 'none', frame-src 'none') is the browser-enforced backstop for fetch / XHR / WebSocket.</li>
            <li>AVM1 data-loading paths are not uniformly gated by allowNetworking in Ruffle 0.8.0, so the CSP is what actually confines them.</li>
            <li>This is layered defense, not a formal sandbox. A vulnerability in the emulator could still escape it.</li>
          </ul>
        </div>
        <div className="limit-card">
          <h4><span className="tick" aria-hidden="true">✦</span>Scope &amp; honesty</h4>
          <ul>
            <li>V1 preserves SWF artifacts with Ruffle only. No DOS, Java, or other runtimes.</li>
            <li>RESURRECTED means loaded and ran with COMPLETE analysis and no potential external references — not that every feature was verified.</li>
            <li>Compatibility with arbitrary legacy SWFs is never 100%. Ruffle's AVM2 (AS3) support is still maturing.</li>
            <li>Uploaded files execute only in your browser. The server receives only the ArtifactReport JSON, never the file bytes, and never executes anything.</li>
            <li>No telemetry, analytics, or hidden tracking. The Ghost Agent key stays on the server.</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
