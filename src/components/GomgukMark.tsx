// 곰국노트 로고 마크 — 따뜻한 코랄→앰버 그라데이션 위에 김 나는 뚝배기(곰국)와 연구 노드 하나.
// 외부 이미지 없이 코드로 그린다.

export function GomgukMark({
  className = "h-9 w-9",
  gradientId = "gomguk-mark-gradient",
}: {
  className?: string;
  gradientId?: string;
}) {
  return (
    <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e77d69" />
          <stop offset="100%" stopColor="#cf7b2c" />
        </linearGradient>
      </defs>
      <rect width="44" height="44" rx="13" fill={`url(#${gradientId})`} />
      {/* 김 세 줄 */}
      <path
        d="M16.5 12.8c-1.7 1.7 1.7 2.7 0 4.9"
        fill="none"
        stroke="#fff"
        strokeWidth="1.7"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        d="M22 10.6c-1.8 1.9 1.8 3.1 0 5.6"
        fill="none"
        stroke="#fff"
        strokeWidth="1.7"
        strokeLinecap="round"
        opacity="0.95"
      />
      <path
        d="M27.5 12.8c-1.7 1.7 1.7 2.7 0 4.9"
        fill="none"
        stroke="#fff"
        strokeWidth="1.7"
        strokeLinecap="round"
        opacity="0.85"
      />
      {/* 뚝배기 */}
      <path
        d="M10.6 22.4h22.8c0 6.1-4.7 10.9-11.4 10.9s-11.4-4.8-11.4-10.9Z"
        fill="#fff"
      />
      <path d="M8.6 22.4h26.8" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      {/* 연구 노드 */}
      <circle cx="34" cy="11.6" r="2.2" fill="#fff" />
      <circle cx="34" cy="11.6" r="4" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="1" />
    </svg>
  );
}
