import { useEffect, useState } from "react";

export default function Nav({ onEnter }: { onEnter: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={"topbar" + (scrolled ? " scrolled" : "")}>
      <a className="wordmark" href="#home" aria-label="SÉANCE home">
        <span className="logo-mark" aria-hidden="true">
          <svg viewBox="0 0 40 40" width="30" height="30">
            <defs>
              <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#9B70FF" />
                <stop offset="100%" stopColor="#76E6F2" />
              </linearGradient>
            </defs>
            <path
              d="M11 20c0-5 4-8 8-8s7 3 7 8-3 8-7 8-8-3-8-8zm0 0c0 5-3 8-7 8m22-8c0-5 3-8 7-8"
              fill="none"
              stroke="url(#logo-g)"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle cx="20" cy="20" r="2.4" fill="#76E6F2" />
          </svg>
        </span>
        <span className="wordmark-text">SÉANCE</span>
      </a>
      <nav className="topnav" aria-label="Primary">
        <a href="#archive">The Archive</a>
        <a href="#how">How It Works</a>
        <a href="#about">About</a>
      </nav>
      <button className="btn btn-primary btn-sm nav-cta" onClick={onEnter}>
        Enter the Séance <span aria-hidden="true">→</span>
      </button>
    </header>
  );
}
