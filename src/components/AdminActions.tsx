"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function AdminActions({ projectId }: { projectId: string }) {
  const router = useRouter();
  async function onDelete() {
    if (!confirm("정말 삭제할까요? (휴지통으로 이동, 나중에 복원 가능)")) return;
    const res = await fetch(`/api/projects/${projectId}`, { method: "DELETE" });
    if (res.ok) router.push("/");
    else alert("삭제 실패");
  }
  return (
    <div className="mt-10 flex gap-2">
      <Link
        href={`/admin/projects/${projectId}/edit`}
        className="px-3 py-1.5 rounded-lg border border-gomguk-300 hover:bg-gomguk-100"
      >
        ✏️ 수정
      </Link>
      <button
        onClick={onDelete}
        className="px-3 py-1.5 rounded-lg border border-red-300 text-red-700 hover:bg-red-50"
      >
        🗑 삭제
      </button>
    </div>
  );
}
