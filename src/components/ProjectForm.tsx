"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { STAGES } from "@/lib/stages";
import { isHttpUrl } from "@/lib/url";
import { ACCEPT_ATTR, MAX_UPLOAD_LABEL, checkUpload } from "@/lib/upload";

interface ProjectFormInitial {
  title: string;
  summary: string;
  content: string;
  stage: string;
  sortOrder: number;
  thumbnailUrl: string | null;
  thumbnailKey: string | null;
  thumbnailPreview: string | null;
}

export function ProjectForm({
  mode,
  projectId,
  initial,
  uploadsEnabled = true,
}: {
  mode: "new" | "edit";
  projectId?: string;
  initial?: ProjectFormInitial;
  uploadsEnabled?: boolean;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [summary, setSummary] = useState(initial?.summary ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [stage, setStage] = useState(initial?.stage ?? "imagination");
  const [sortOrder, setSortOrder] = useState(initial?.sortOrder ?? 0);
  const [thumbnailUrl, setThumbnailUrl] = useState(initial?.thumbnailUrl ?? "");
  const [thumbnailKey, setThumbnailKey] = useState<string | null>(
    initial?.thumbnailKey ?? null,
  );
  const [thumbPreview, setThumbPreview] = useState<string | null>(
    initial?.thumbnailPreview ?? null,
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function uploadThumb(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const check = checkUpload(file.name, file.type, file.size);
    if (!check.ok) {
      alert(check.error);
      e.target.value = "";
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const up = await fetch("/api/upload", { method: "POST", body: fd });
      if (!up.ok) {
        const m = await up.json().catch(() => ({}));
        alert("썸네일 업로드 실패: " + (m?.error ?? "S3 설정 확인"));
        return;
      }
      const u = await up.json();
      setThumbnailKey(u.key);
      setThumbnailUrl("");
      setThumbPreview(u.url ?? null);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function save() {
    if (!title.trim() || !summary.trim()) {
      alert("제목과 한 줄 설명은 필수입니다.");
      return;
    }
    if (thumbnailUrl.trim() && !isHttpUrl(thumbnailUrl)) {
      alert("대표 이미지 URL은 http:// 또는 https:// 로 시작해야 합니다.");
      return;
    }
    setSaving(true);
    const body = {
      title,
      summary,
      content: content || null,
      stage,
      sortOrder: Number(sortOrder) || 0,
      thumbnailUrl: thumbnailUrl || null,
      thumbnailKey: thumbnailKey || null,
    };
    const url = mode === "new" ? "/api/projects" : `/api/projects/${projectId}`;
    const method = mode === "new" ? "POST" : "PATCH";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSaving(false);
    if (!res.ok) {
      const m = await res.json().catch(() => ({}));
      alert("저장 실패: " + JSON.stringify(m?.error ?? m));
      return;
    }
    if (mode === "new") {
      const data = await res.json();
      router.push(`/projects/${data.id}`);
    } else {
      router.push(`/projects/${projectId}`);
    }
    router.refresh();
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <div>
        <label className="block text-sm font-medium mb-1">제목 *</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-gomguk-200"
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">한 줄 설명 *</label>
        <input
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-gomguk-200"
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">상세 설명</label>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={6}
          className="w-full px-3 py-2 rounded-lg border border-gomguk-200"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">진행 단계</label>
          <select
            value={stage}
            onChange={(e) => setStage(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-gomguk-200 bg-white"
          >
            {STAGES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.emoji} {s.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">정렬 순서</label>
          <input
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg border border-gomguk-200"
          />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">대표 이미지</label>
        {thumbPreview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumbPreview}
            alt="썸네일 미리보기"
            className="w-full max-w-xs aspect-[16/9] object-cover rounded-lg mb-2 border border-gomguk-200"
          />
        )}
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={thumbnailUrl}
            onChange={(e) => {
              setThumbnailUrl(e.target.value);
              setThumbnailKey(null);
              setThumbPreview(e.target.value || null);
            }}
            placeholder="외부 이미지 URL (https://...)"
            className="flex-1 px-3 py-2 rounded-lg border border-gomguk-200"
          />
          {uploadsEnabled && (
            <label className="px-3 py-2 rounded-lg border border-gomguk-300 cursor-pointer hover:bg-gomguk-100">
              {uploading ? "업로드 중..." : "이미지 업로드"}
              <input
                type="file"
                accept={ACCEPT_ATTR}
                className="hidden"
                onChange={uploadThumb}
                disabled={uploading}
              />
            </label>
          )}
        </div>
        <p className="text-xs text-gomguk-400 mt-1">
          {uploadsEnabled
            ? `URL을 입력하거나 파일을 업로드하세요. 업로드 시 S3에 저장됩니다. (최대 ${MAX_UPLOAD_LABEL})`
            : "지금은 파일 업로드가 꺼져 있어 URL로만 지정할 수 있습니다. (S3 환경변수 미설정)"}
        </p>
      </div>
      <div className="flex gap-2 pt-2">
        <button
          onClick={save}
          disabled={saving}
          className="px-5 py-2 rounded-lg bg-gomguk-500 text-white hover:bg-gomguk-600 disabled:opacity-50"
        >
          {saving ? "저장 중..." : mode === "new" ? "작성" : "수정 저장"}
        </button>
        <button
          onClick={() => router.back()}
          className="px-5 py-2 rounded-lg border border-gomguk-200 hover:bg-gomguk-100"
        >
          취소
        </button>
      </div>
    </div>
  );
}
