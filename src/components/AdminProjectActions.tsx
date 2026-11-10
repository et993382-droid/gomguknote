"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function AdminProjectActions({ projectId }: { projectId: string }) {
  const router = useRouter();
  async function del() {
    if (!confirm("휴지통으로 이동합니다. 복원 가능합니다.")) return;
    const res = await fetch(`/api/projects/${projectId}`, { method: "DELETE" });
    if (res.ok) router.refresh();
    else alert("삭제 실패");
  }
  return (
    <span className="flex gap-2 text-sm whitespace-nowrap">
      <Link
        href={`/admin/projects/${projectId}/edit`}
        className="text-gomguk-600 hover:underline"
      >
        수정
      </Link>
      <button onClick={del} className="text-red-600 hover:underline">
        삭제
      </button>
    </span>
  );
}
