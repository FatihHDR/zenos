export function PulseLine({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 720 48"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`ekg ${className ?? ""}`}
    >
      <path
        d="M0 24h250l10-10 12 22 14-34 16 44 12-22h120l9-8 11 16 12-24 14 32 10-16h190"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
      />
    </svg>
  );
}
