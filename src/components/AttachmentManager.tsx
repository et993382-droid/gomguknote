"use client";
import { useState } from "react";
import type { AttachmentItem } from "@/lib/types";
import { isHttpUrl, safeHttpUrl } from "@/lib/url";
import { ACCEPT_ATTR, MAX_UPLOAD_LABEL, checkUpload } from "@/lib/upload";

function formatSize(bytes: number | null) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AttachmentManager({
  projectId,
  initial,
  canEdit,
  uploadsEnabled = true,
}: {
  projectId: string;
  initial: AttachmentItem[];
  canEdit: boolean;
  uploadsEnabled?: boolean;
}) {
  const [items, setItems] = useState<AttachmentItem[]>(initial);
  const [linkName, setLinkName] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [uploading, setUploading] = useState(false);

  async function addLink() {
    if (!linkName.trim() || !linkUrl.trim()) return;
    if (!isHttpUrl(linkUrl)) {
      alert("http:// 또는 https:// 로 시작하는 주소만 추가할 수 있습니다.");
      return;
    }
    const res = await fetch(`/api/projects/${projectId}/attachments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: linkName, type: "link", externalUrl: linkUrl }),
    });
    if (res.ok) {
      const data = await res.json();
      setItems([
        ...items,
        {
          id: data.id,
          name: linkName,
          type: "link",
          filePath: null,
          externalUrl: linkUrl,
          fileSize: null,
          downloadUrl: linkUrl,
        },
      ]);
      setLinkName("");
      setLinkUrl("");
    } else {
      alert("추가 실패");
    }
  }

  async function uploadFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    // 서버에서도 같은 검사를 하지만, 여기서 먼저 알려 주면 업로드 낭비가 없다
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
        alert("업로드 실패: " + (m?.error ?? "S3 설정을 확인하세요"));
        return;
      }
      const u = await up.json();
      const res = await fetch(`/api/projects/${projectId}/attachments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: u.name,
          type: "file",
          filePath: u.key,
          fileSize: u.size,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setItems([
          ...items,
          {
            id: data.id,
            name: u.name,
            type: "file",
            filePath: u.key,
            externalUrl: null,
            fileSize: u.size,
            downloadUrl: safeHttpUrl(u.url),
          },
        ]);
      } else {
        alert("첨부 등록 실패");
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function remove(id: string) {
    if (!confirm("첨부를 삭제할까요?")) return;
    const res = await fetch(`/api/projects/${projectId}/attachments/${id}`, {
      method: "DELETE",
    });
    if (res.ok) setItems(items.filter((i) => i.id !== id));
  }

  return (
    <div>
      <ul className="space-y-2">
        {items.map((a) => {
          const isLink = a.type === "link";
          // http(s)가 아닌 주소는 링크로 렌더하지 않는다 (javascript: 차단)
          const href = safeHttpUrl(isLink ? a.externalUrl : a.downloadUrl);
          return (
            <li
              key={a.id}
              className="flex items-center justify-between gap-2 p-3 rounded-lg bg-white border border-gomguk-200"
            >
              <div className="min-w-0">
                {href ? (
                  <a
                    href={href}
                    target={isLink ? "_blank" : undefined}
                    rel="noopener noreferrer"
                    className="font-medium text-gomguk-800 hover:underline truncate"
                  >
                    {isLink ? "🔗" : "📄"} {a.name}
                  </a>
                ) : (
                  <span className="font-medium text-gomguk-800 truncate">
                    📄 {a.name}
                  </span>
                )}
                {a.fileSize ? (
                  <span className="ml-2 text-xs text-gomguk-400">
                    {formatSize(a.fileSize)}
                  </span>
                ) : null}
                {isLink && (
                  <span className="ml-2 text-xs text-gomguk-400">외부 링크</span>
                )}
              </div>
              {canEdit && (
                <button
                  onClick={() => remove(a.id)}
                  className="text-xs px-2 py-0.5 rounded border border-red-200 text-red-600 hover:bg-red-50"
                >
                  삭제
                </button>
              )}
            </li>
          );
        })}
        {items.length === 0 && (
          <li className="text-gomguk-500 text-sm">첨부가 없습니다.</li>
        )}
      </ul>

      {canEdit && (
        <div className="mt-4 space-y-3">
          <div className="flex gap-2">
            <input
              value={linkName}
              onChange={(e) => setLinkName(e.target.value)}
              placeholder="링크 이름"
              className="px-3 py-1.5 rounded-lg border border-gomguk-200 w-40"
            />
            <input
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://..."
              className="flex-1 px-3 py-1.5 rounded-lg border border-gomguk-200"
            />
            <button
              onClick={addLink}
              className="px-3 py-1.5 rounded-lg bg-gomguk-500 text-white hover:bg-gomguk-600"
            >
              링크 추가
            </button>
          </div>
          <div className="flex items-center gap-2">
            {uploadsEnabled ? (
              <>
                <label className="px-3 py-1.5 rounded-lg border border-gomguk-300 cursor-pointer hover:bg-gomguk-100">
                  {uploading ? "업로드 중..." : "📄 파일 업로드"}
                  <input
                    type="file"
                    className="hidden"
                    accept={ACCEPT_ATTR}
                    onChange={uploadFile}
                    disabled={uploading}
                  />
                </label>
                <span className="text-xs text-gomguk-400">
                  PDF·이미지·문서, 최대 {MAX_UPLOAD_LABEL}
                </span>
              </>
            ) : (
              <span className="text-xs text-gomguk-500">
                파일 업로드가 꺼져 있습니다. (S3 환경변수 미설정 — 링크 첨부는 사용 가능)
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
