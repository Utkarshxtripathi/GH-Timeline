export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return <p className="text-sm text-[var(--color-text-muted)]">{label}</p>;
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center">
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-[var(--color-text-muted)]">{description}</p>
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-red-400/30 bg-red-500/10 p-4 text-sm text-red-200">
      {message}
    </div>
  );
}
