const STEPS = [
  { n: "01", name: "Summon" },
  { n: "02", name: "Reading" },
  { n: "03", name: "Manifestation" },
  { n: "04", name: "Passport" },
];

export default function StepRail({ active, done }: { active: number; done: number[] }) {
  return (
    <div className="step-rail" role="list" aria-label="Preservation ritual steps">
      {STEPS.map((s, i) => (
        <div
          className="step"
          role="listitem"
          key={s.n}
          data-active={i === active}
          data-done={done.includes(i)}
          aria-current={i === active ? "step" : undefined}
        >
          <span className="step-num" aria-hidden="true">{s.n}</span>
          <span className="step-name">{s.name}</span>
        </div>
      ))}
    </div>
  );
}
