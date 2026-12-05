import { isRedacted, type Redacted } from "@/lib/domain";

export function SourceChip({
  name,
  simulated = true,
}: {
  name: string;
  simulated?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3eee4] px-2 py-1 text-[11px] tracking-wide text-[#5c5348]">
      <span>{name}</span>
      {simulated && (
        <span className="rounded-full bg-[#1c1915] px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-[#f6f1e8] uppercase">
          Demo
        </span>
      )}
    </span>
  );
}

export function LockChip({ reason = "Finance only" }: { reason?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#e4d7c4] bg-[#f7f1e7] px-2 py-0.5 text-[11px] text-[#6d5c45]">
      <span aria-hidden>🔒</span>
      {reason}
    </span>
  );
}

export function ValueOrLock({ value }: { value: number | string | Redacted | null | undefined }) {
  if (isRedacted(value)) return <LockChip reason={value.reason} />;
  if (value === null || value === undefined || value === "") return <span className="text-muted-foreground">—</span>;
  return <>{value}</>;
}
