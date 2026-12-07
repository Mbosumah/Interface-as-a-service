export function Mark({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="8" fill="#0f6e62" />
      <rect x="7" y="8" width="18" height="3.5" rx="1" fill="#f6f1e8" />
      <rect x="7" y="14.25" width="14" height="3.5" rx="1" fill="#f6f1e8" opacity="0.72" />
      <rect x="7" y="20.5" width="10" height="3.5" rx="1" fill="#f6f1e8" opacity="0.45" />
    </svg>
  );
}
