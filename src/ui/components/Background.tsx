import { useEffect, useRef } from "react";

/** Original ambient ectoplasm: drifting spectral motes on a canvas. */
export default function Background() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const colors = ["198,238,141", "143,227,208", "182,163,232"];
    let w = 0;
    let h = 0;
    let raf = 0;
    let paused = false;
    let motes: Array<{ x: number; y: number; r: number; vx: number; vy: number; a: number; c: string }> = [];

    const init = () => {
      const n = Math.min(90, Math.floor((w * h) / (26000 * dpr)));
      motes = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: (Math.random() * 1.5 + 0.4) * dpr,
        vx: (Math.random() - 0.5) * 0.12 * dpr,
        vy: (-Math.random() * 0.18 - 0.03) * dpr,
        a: Math.random() * 0.45 + 0.1,
        c: colors[Math.floor(Math.random() * colors.length)],
      }));
    };
    const resize = () => {
      w = canvas.width = Math.floor(canvas.offsetWidth * dpr);
      h = canvas.height = Math.floor(canvas.offsetHeight * dpr);
      init();
    };
    const tick = () => {
      if (paused) return;
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.x += m.vx;
        m.y += m.vy;
        if (m.y < -12) { m.y = h + 12; m.x = Math.random() * w; }
        if (m.x < -12) m.x = w + 12;
        if (m.x > w + 12) m.x = -12;
        ctx.beginPath();
        ctx.fillStyle = `rgba(${m.c},${m.a})`;
        ctx.shadowBlur = 6 * dpr;
        ctx.shadowColor = `rgba(${m.c},${m.a})`;
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      raf = requestAnimationFrame(tick);
    };
    const onVis = () => {
      if (document.hidden) {
        paused = true;
        cancelAnimationFrame(raf);
      } else if (paused) {
        paused = false;
        raf = requestAnimationFrame(tick);
      }
    };

    resize();
    raf = requestAnimationFrame(tick);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      paused = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <div className="bg" aria-hidden="true">
      <canvas ref={ref} className="bg-canvas" />
      <div className="bg-grain" />
    </div>
  );
}
