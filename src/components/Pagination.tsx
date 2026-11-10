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
  return (
    <nav className="mt-10 flex justify-center items-center gap-2">
      {current > 1 && (
        <Link
          href={`/?page=${current - 1}`}
          className="px-3 py-1 rounded-lg border border-gomguk-200 hover:bg-gomguk-100"
        >
          이전
        </Link>
      )}
      {pages.map((p) => (
        <Link
          key={p}
          href={`/?page=${p}`}
          className={`px-3 py-1 rounded-lg border ${
            p === current
              ? "bg-gomguk-500 text-white border-gomguk-500"
              : "border-gomguk-200 hover:bg-gomguk-100"
          }`}
        >
          {p}
        </Link>
      ))}
      {current < total && (
        <Link
          href={`/?page=${current + 1}`}
          className="px-3 py-1 rounded-lg border border-gomguk-200 hover:bg-gomguk-100"
        >
          다음
        </Link>
      )}
    </nav>
  );
}
