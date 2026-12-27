import Link from "next/link";

export function Pagination({
  current,
  total,
}: {
  current: number;
  total: number;
}) {
  if (total <= 1) return null;
  const pages: number[] = Array.from({ length: total }, (_, i) => i + 1);
  const base =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-full border px-3 text-sm font-medium transition-colors";
  return (
    <nav className="mt-10 flex items-center justify-center gap-1.5" aria-label="페이지네이션">
      {current > 1 && (
        <Link
          href={`/?page=${current - 1}#notes`}
          className={`${base} border-line bg-white/80 text-ink-600 hover:border-ink-300 hover:bg-white`}
        >
          이전
        </Link>
      )}
      {pages.map((p) => (
        <Link
          key={p}
          href={`/?page=${p}#notes`}
          aria-current={p === current ? "page" : undefined}
          className={`${base} ${
            p === current
              ? "border-ink-900 bg-ink-900 text-paper-50"
              : "border-line bg-white/80 text-ink-600 hover:border-ink-300 hover:bg-white"
          }`}
        >
          {p}
        </Link>
      ))}
      {current < total && (
        <Link
          href={`/?page=${current + 1}#notes`}
          className={`${base} border-line bg-white/80 text-ink-600 hover:border-ink-300 hover:bg-white`}
        >
          다음
        </Link>
      )}
    </nav>
  );
}
