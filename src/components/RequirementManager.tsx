"use client";
import { useState } from "react";
import type { RequirementItem, RequirementStatus } from "@/lib/types";

export function RequirementManager({
  projectId,
  initial,
  canEdit,
}: {
  projectId: string;
  initial: RequirementItem[];
  canEdit: boolean;
}) {
  const [items, setItems] = useState<RequirementItem[]>(initial);
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  async function add() {
    if (!draft.trim()) return;
    const res = await fetch(`/api/projects/${projectId}/requirements`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: draft, sortOrder: items.length + 1 }),
    });
    if (res.ok) {
      const data = await res.json();
      setItems([
        ...items,
        { id: data.id, content: draft, status: "draft", sortOrder: items.length + 1 },
      ]);
      setDraft("");
    } else {
      alert("추가 실패");
    }
  }

  async function toggle(id: string, status: RequirementStatus) {
    const next: RequirementStatus = status === "draft" ? "confirmed" : "draft";
    const res = await fetch(`/api/projects/${projectId}/requirements/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) setItems(items.map((i) => (i.id === id ? { ...i, status: next } : i)));
  }

  function startEdit(it: RequirementItem) {
    setEditingId(it.id);
    setEditText(it.content);
  }

  async function saveEdit(id: string) {
    const res = await fetch(`/api/projects/${projectId}/requirements/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: editText }),
    });
    if (res.ok) {
      setItems(items.map((i) => (i.id === id ? { ...i, content: editText } : i)));
      setEditingId(null);
    } else {
      alert("수정 실패");
    }
  }

  async function remove(id: string) {
    if (!confirm("이 요구사항을 삭제할까요?")) return;
    const res = await fetch(`/api/projects/${projectId}/requirements/${id}`, {
      method: "DELETE",
    });
    if (res.ok) setItems(items.filter((i) => i.id !== id));
  }

  return (
    <div>
      <ol className="space-y-2">
        {items.map((it, i) => (
          <li
            key={it.id}
            className="flex items-start gap-2 p-3 rounded-lg bg-white border border-gomguk-200"
          >
            <span className="text-gomguk-400 font-mono w-8 pt-0.5">
              {String(i + 1).padStart(2, "0")}.
            </span>
            <div className="flex-1">
              {canEdit && it.status === "draft" && editingId !== it.id && (
                <span className="mr-1 text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 align-middle">
                  초안
                </span>
              )}
              {editingId === it.id ? (
                <div className="flex gap-2">
                  <textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    className="flex-1 px-2 py-1 rounded border border-gomguk-200 text-sm"
                    rows={2}
                  />
                  <div className="flex flex-col gap-1">
                    <button
                      onClick={() => saveEdit(it.id)}
                      className="text-xs px-2 py-1 rounded bg-gomguk-500 text-white"
                    >
                      저장
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="text-xs px-2 py-1 rounded border border-gomguk-200"
                    >
                      취소
                    </button>
                  </div>
                </div>
              ) : (
                <span
                  className={
                    it.status === "confirmed"
                      ? "line-through text-gomguk-500"
                      : "text-gomguk-800"
                  }
                >
                  {it.content}
                </span>
              )}
            </div>
            {canEdit && editingId !== it.id && (
              <span className="flex gap-1 text-xs">
                <button
                  onClick={() => toggle(it.id, it.status)}
                  className="px-2 py-0.5 rounded border border-gomguk-200 hover:bg-gomguk-100"
                >
                  {it.status === "confirmed" ? "취소" : "확정"}
                </button>
                <button
                  onClick={() => startEdit(it)}
                  className="px-2 py-0.5 rounded border border-gomguk-200 hover:bg-gomguk-100"
                >
                  편집
                </button>
                <button
                  onClick={() => remove(it.id)}
                  className="px-2 py-0.5 rounded border border-red-200 text-red-600 hover:bg-red-50"
                >
                  삭제
                </button>
              </span>
            )}
          </li>
        ))}
        {items.length === 0 && (
          <li className="text-gomguk-500 text-sm">요구사항이 없습니다.</li>
        )}
      </ol>
      {canEdit && (
        <div className="mt-3 flex gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="새 요구사항 입력..."
            className="flex-1 px-3 py-1.5 rounded-lg border border-gomguk-200"
            onKeyDown={(e) => {
              if (e.key === "Enter") add();
            }}
          />
          <button
            onClick={add}
            className="px-4 py-1.5 rounded-lg bg-gomguk-500 text-white hover:bg-gomguk-600"
          >
            추가
          </button>
        </div>
      )}
    </div>
  );
}
