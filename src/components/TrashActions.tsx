"use client";
import { useRouter } from "next/navigation";

export function TrashActions({ projectId }: { projectId: string }) {
  const router = useRouter();
  async function restore() {
    const res = await fetch(`/api/projects/${projectId}/restore`, {
      method: "POST",
    });
    if (res.ok) router.refresh();
    else alert("복원 실패");
  }
  async function purge() {
    if (!confirm("완전히 삭제됩니다. 되돌릴 수 없습니다.")) return;
    const res = await fetch(`/api/projects/${projectId}?purge=1`, {
      method: "DELETE",
    });
    if (res.ok) router.refresh();
    else alert("삭제 실패");
  }
  return (
    <span className="flex gap-2 text-sm whitespace-nowrap">
      <button onClick={restore} className="text-gomguk-600 hover:underline">
        복원
      </button>
      <button onClick={purge} className="text-red-600 hover:underline">
        완전 삭제
      </button>
    </span>
  );
}
