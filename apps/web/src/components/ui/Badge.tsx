const toneClasses = {
  commit: "bg-blue-500/20 text-blue-200 border-blue-400/30",
  pull_request: "bg-purple-500/20 text-purple-200 border-purple-400/30",
  issue: "bg-pink-500/20 text-pink-200 border-pink-400/30",
  release: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30",
  status: "bg-white/10 text-slate-200 border-white/20",
} as const;

export function Badge({
  label,
  tone = "status",
}: {
  label: string;
  tone?: keyof typeof toneClasses;
}) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${toneClasses[tone]}`}
    >
      {label}
    </span>
  );
}
