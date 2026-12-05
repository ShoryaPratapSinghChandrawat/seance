/**
 * Original static séance sigil used when WebGL is unavailable or motion is
 * reduced. Pure SVG — no external assets, no animation required.
 */
export default function SigilFallback() {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  return (
    <div className="sigil-fallback" aria-hidden="true">
      <svg viewBox="0 0 400 400" role="presentation">
        <defs>
          <radialGradient id="sf-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#9B70FF" stopOpacity="0.55" />
            <stop offset="55%" stopColor="#698CFF" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#05050A" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sf-planch" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#cdbcff" />
            <stop offset="100%" stopColor="#76E6F2" />
          </linearGradient>
        </defs>
        <circle cx="200" cy="200" r="190" fill="url(#sf-glow)" />
        <circle cx="200" cy="200" r="150" fill="none" stroke="#9B70FF" strokeOpacity="0.5" strokeWidth="1.5" />
        <circle cx="200" cy="200" r="120" fill="none" stroke="#76E6F2" strokeOpacity="0.35" strokeWidth="1" />
        {letters.split("").map((l, i) => {
          const a = (i / letters.length) * Math.PI * 2 - Math.PI / 2;
          const x = 200 + Math.cos(a) * 135;
          const y = 200 + Math.sin(a) * 135;
          return (
            <text key={i} x={x} y={y} fill="#C7C6D8" fontSize="13" fontFamily="Cormorant Garamond, serif" textAnchor="middle" dominantBaseline="middle" opacity="0.85">
              {l}
            </text>
          );
        })}
        <path d="M200 130 L255 235 Q200 215 145 235 Z" fill="url(#sf-planch)" fillOpacity="0.85" stroke="#ffffff" strokeOpacity="0.4" />
        <circle cx="200" cy="205" r="16" fill="#05050A" fillOpacity="0.6" stroke="#76E6F2" strokeOpacity="0.6" />
      </svg>
    </div>
  );
}
