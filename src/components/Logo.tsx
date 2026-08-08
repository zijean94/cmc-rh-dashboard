export function Logo({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-label="Logo CMC">
      <path d="M50 6 L88 22 L88 48 C88 72 72 90 50 96 C28 90 12 72 12 48 L12 22 Z" fill="#144EDE" />
      <path d="M50 6 L88 22 L88 48 C88 72 72 90 50 96 C28 90 12 72 12 48 L12 22 Z" fill="none" stroke="#0F3CB3" strokeWidth="1.5" />
      <rect x="42" y="26" width="16" height="48" rx="3" fill="#ffffff" />
      <rect x="26" y="42" width="48" height="16" rx="3" fill="#ffffff" />
      <polyline
        points="18,66 30,66 36,54 44,78 50,60 56,72 62,66 82,66"
        fill="none"
        stroke="#18B56B"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
