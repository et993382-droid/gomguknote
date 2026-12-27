"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  RESEARCH_AXES,
  RESEARCH_FILTERS,
  RESEARCH_HUB_ID,
  RESEARCH_KEYWORDS,
  RESEARCH_SUBTITLE,
  RESEARCH_TITLE,
  countResearchNodes,
  findResearchNode,
  getAxisIdForNode,
  getLineageIds,
  type ResearchAxis,
  type ResearchAxisId,
  type ResearchFilter,
  type ResearchNodeInfo,
  type ResearchPalette,
  type ResearchTone,
} from "@/lib/research-map";

// ── 팔레트 (원본 마인드맵의 코랄·소프트 블루·웜 앰버를 다듬은 값) ─────────
const TONE_HEX: Record<ResearchPalette, string> = {
  coral: "#de634d",
  blue: "#5f74cb",
  amber: "#cf7b2c",
};

const TONE_CLASSES: Record<
  ResearchTone,
  {
    axis: string;
    branch: string;
    leaf: string;
    leafDot: string;
    chipActive: string;
  }
> = {
  blue: {
    axis: "border-mist-600 bg-mist-600 text-white hover:border-mist-700 hover:bg-mist-700",
    branch: "border-mist-200 bg-mist-100 text-mist-700 hover:border-mist-300 hover:bg-mist-200/80",
    leaf: "border-mist-200/90 bg-white/90 text-ink-700 hover:border-mist-300 hover:bg-mist-50",
    leafDot: "bg-mist-500",
    chipActive: "ring-mist-400",
  },
  amber: {
    axis: "border-honey-500 bg-honey-500 text-white hover:border-honey-600 hover:bg-honey-600",
    branch: "border-honey-200 bg-honey-100 text-honey-700 hover:border-honey-300 hover:bg-honey-200/80",
    leaf: "border-honey-200/90 bg-white/90 text-ink-700 hover:border-honey-300 hover:bg-honey-50",
    leafDot: "bg-honey-500",
    chipActive: "ring-honey-300",
  },
};

// ── SVG 커넥터 계산 ─────────────────────────────────────────────────
interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Connector {
  key: string;
  from: string;
  to: string;
  kind: "hub" | "branch" | "leaf";
  tone: ResearchPalette;
  axisId: ResearchAxisId;
  d: string;
}

const EDGES: Omit<Connector, "key" | "d">[] = [];
for (const axis of RESEARCH_AXES) {
  EDGES.push({ from: RESEARCH_HUB_ID, to: axis.id, kind: "hub", tone: "coral", axisId: axis.id });
  for (const branch of axis.branches) {
    EDGES.push({ from: axis.id, to: branch.id, kind: "branch", tone: axis.tone, axisId: axis.id });
    for (const leaf of branch.leaves) {
      EDGES.push({ from: branch.id, to: leaf.id, kind: "leaf", tone: axis.tone, axisId: axis.id });
    }
  }
}

function borderPoint(rect: Rect, toward: { x: number; y: number }, pad: number) {
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  const dx = toward.x - cx;
  const dy = toward.y - cy;
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return { x: cx, y: cy };
  const tx = Math.abs(dx) > 0.01 ? rect.w / 2 + pad : Number.POSITIVE_INFINITY;
  const ty = Math.abs(dy) > 0.01 ? rect.h / 2 + pad : Number.POSITIVE_INFINITY;
  const t = Math.min(
    Math.abs(dx) > 0.01 ? tx / Math.abs(dx) : Number.POSITIVE_INFINITY,
    Math.abs(dy) > 0.01 ? ty / Math.abs(dy) : Number.POSITIVE_INFINITY,
    1,
  );
  return { x: cx + dx * t, y: cy + dy * t };
}

function curvePath(a: Rect, b: Rect): string {
  const ca = { x: a.x + a.w / 2, y: a.y + a.h / 2 };
  const cb = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  const p1 = borderPoint(a, cb, 2);
  const p2 = borderPoint(b, ca, 4.5);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  if (Math.abs(dx) >= Math.abs(dy)) {
    const c1 = p1.x + dx * 0.45;
    const c2 = p2.x - dx * 0.45;
    return `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} C ${c1.toFixed(1)} ${p1.y.toFixed(1)}, ${c2.toFixed(1)} ${p2.y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  const c1 = p1.y + dy * 0.45;
  const c2 = p2.y - dy * 0.45;
  return `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} C ${p1.x.toFixed(1)} ${c1.toFixed(1)}, ${p2.x.toFixed(1)} ${c2.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
}

// 사분면 배치: 좌상 IoT / 우상 드론의 시대 / 좌하 헬스 케어 / 우하 AI 비서
// (모바일에서는 IoT → 드론 → AI 비서 → 헬스 케어 순으로 읽힌다)
const AXIS_LAYOUT: Record<
  ResearchAxisId,
  { order: string; quadrant: string; alignEnd: boolean; isTop: boolean }
> = {
  iot: {
    order: "order-1 lg:order-1",
    quadrant: "xl:items-end xl:justify-end xl:pr-6 xl:pb-3",
    alignEnd: true,
    isTop: true,
  },
  drone: {
    order: "order-2 lg:order-2",
    quadrant: "xl:items-start xl:justify-end xl:pl-6 xl:pb-3",
    alignEnd: false,
    isTop: true,
  },
  health: {
    order: "order-4 lg:order-3",
    quadrant: "xl:items-end xl:justify-start xl:pr-6 xl:pt-3",
    alignEnd: true,
    isTop: false,
  },
  assistant: {
    order: "order-3 lg:order-4",
    quadrant: "xl:items-start xl:justify-start xl:pl-6 xl:pt-3",
    alignEnd: false,
    isTop: false,
  },
};

function SparkleIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M10 2.5c.55 3.7 3.3 6.45 7 7-3.7.55-6.45 3.3-7 7-.55-3.7-3.3-6.45-7-7 3.7-.55 6.45-3.3 7-7Z"
        fill="currentColor"
      />
    </svg>
  );
}

function ArrowReturnIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M8.5 5 4 9.5 8.5 14M4.5 9.5H12a4 4 0 0 1 4 4v1.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CloseIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function leafCountOf(axis: ResearchAxis): number {
  return axis.branches.reduce((sum, b) => sum + b.leaves.length, 0);
}

// ── 상세 메모 패널 내용 (데스크톱 사이드 패널 / 모바일 바텀시트 공용) ──────
function DetailContent({
  node,
  isPreview,
  onNavigate,
  onClose,
  showClose = false,
}: {
  node: ResearchNodeInfo;
  isPreview: boolean;
  onNavigate: (id: string) => void;
  onClose?: () => void;
  showClose?: boolean;
}) {
  const hex = TONE_HEX[node.tone];
  const crumbs = [node.axisLabel, node.branchLabel].filter(Boolean) as string[];

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2">
        <p className="eyebrow flex items-center gap-1.5 text-[10px]">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: hex }} />
          Research note
        </p>
        <div className="flex items-center gap-2">
          {isPreview && (
            <span className="rounded-full bg-paper-200 px-2 py-0.5 text-[10px] font-semibold text-ink-500">
              미리 보기
            </span>
          )}
          {showClose && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="메모 닫기"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white/80 text-ink-500 transition hover:bg-white hover:text-ink-800"
            >
              <CloseIcon />
            </button>
          )}
        </div>
      </div>

      {crumbs.length > 0 && (
        <p className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold tracking-wide text-ink-400">
          {crumbs.map((crumb, i) => (
            <span key={crumb} className="inline-flex items-center gap-1.5">
              {i > 0 && <span className="text-ink-300">›</span>}
              <span style={i === crumbs.length - 1 ? { color: hex } : undefined}>{crumb}</span>
            </span>
          ))}
        </p>
      )}

      <h3 className="mt-1.5 break-keep text-[21px] font-extrabold leading-snug tracking-tight text-ink-900">
        {node.label}
      </h3>

      {node.note && (
        <div className="mt-3 rounded-r-xl border-l-[3px] border-coral-400 bg-coral-50/70 py-2.5 pl-3 pr-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-coral-600">원본 메모</p>
          <p className="mt-1 break-keep text-[13px] leading-relaxed text-ink-700">{node.note}</p>
        </div>
      )}

      <p className="mt-3 break-keep text-sm leading-relaxed text-ink-600">{node.memo}</p>

      <div className="mt-4 rounded-2xl border border-line bg-white/75 p-3.5">
        <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-400">
          <SparkleIcon className="h-3.5 w-3.5 text-coral-500" />
          연결 아이디어
        </p>
        <p className="mt-1.5 break-keep text-[13px] leading-relaxed text-ink-700">{node.idea}</p>
      </div>

      {node.links.length > 0 && (
        <div className="mt-4">
          <p className="eyebrow text-[10px]">
            {node.kind === "hub" ? "네 개의 축" : "이어지는 노드"}
          </p>
          <div className="mt-2 space-y-1.5">
            {node.links.map((link) => (
              <button
                key={link.to}
                type="button"
                onClick={() => onNavigate(link.to)}
                className="group flex w-full items-start gap-2 rounded-xl border border-line/90 bg-white/60 px-3 py-2 text-left transition hover:border-coral-200 hover:bg-coral-50/50"
              >
                <span
                  className="mt-[3px] flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                  style={{ background: TONE_HEX[link.tone] }}
                  aria-hidden="true"
                >
                  →
                </span>
                <span className="min-w-0">
                  <span className="block break-keep text-[13px] font-semibold leading-snug text-ink-800 group-hover:text-coral-700">
                    {link.label}
                  </span>
                  <span className="mt-0.5 block break-keep text-[11.5px] leading-relaxed text-ink-500">
                    {link.reason}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {node.siblings.length > 0 && (
        <div className="mt-4">
          <p className="eyebrow text-[10px]">같은 가지</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {node.siblings.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onNavigate(s.id)}
                className="rounded-full border border-line bg-white/70 px-2.5 py-1 text-[11.5px] font-medium text-ink-600 transition hover:border-ink-300 hover:bg-white hover:text-ink-800"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {node.id !== RESEARCH_HUB_ID && (
        <div className="mt-auto pt-5">
          <button
            type="button"
            onClick={() => onNavigate(RESEARCH_HUB_ID)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-400 transition hover:text-coral-600"
          >
            <ArrowReturnIcon />
            AIoT 중심으로 돌아가기
          </button>
        </div>
      )}
    </div>
  );
}

export function ResearchMindMap() {
  const [filter, setFilter] = useState<ResearchFilter>("all");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [connectors, setConnectors] = useState<Connector[]>([]);
  const canvasRef = useRef<HTMLDivElement>(null);
  const stats = useMemo(() => countResearchNodes(), []);

  // 우선순위: 마우스 호버(미리 보기) → 클릭으로 고정 → 선택된 필터의 축 → 중심 허브
  const activeId =
    hoveredId ?? pinnedId ?? (filter !== "all" ? filter : RESEARCH_HUB_ID);
  const activeNode =
    findResearchNode(activeId) ?? findResearchNode(RESEARCH_HUB_ID)!;
  const isPreview = hoveredId !== null && hoveredId !== pinnedId;
  const lineage = useMemo(() => new Set(getLineageIds(activeId)), [activeId]);

  const sheetNode = pinnedId ? findResearchNode(pinnedId) : null;

  const measure = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const cRect = canvas.getBoundingClientRect();
    const rects = new Map<string, Rect>();
    canvas.querySelectorAll<HTMLElement>("[data-node-id]").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      const id = el.dataset.nodeId;
      if (id) rects.set(id, { x: r.left - cRect.left, y: r.top - cRect.top, w: r.width, h: r.height });
    });
    const next: Connector[] = [];
    for (const edge of EDGES) {
      const a = rects.get(edge.from);
      const b = rects.get(edge.to);
      if (!a || !b) continue;
      next.push({ ...edge, key: `${edge.from}->${edge.to}`, d: curvePath(a, b) });
    }
    setConnectors(next);
  }, []);

  useLayoutEffect(() => {
    measure();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(canvas);
    window.addEventListener("resize", measure);
    let cancelled = false;
    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) measure();
      });
    }
    return () => {
      cancelled = true;
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  // 모바일 바텀시트: ESC로 닫기 + (모바일에서만) 배경 스크롤 잠금
  useEffect(() => {
    if (!pinnedId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPinnedId(null);
        setHoveredId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    const isMobile =
      typeof window !== "undefined" && window.matchMedia("(max-width: 1279px)").matches;
    const previousOverflow = document.body.style.overflow;
    if (isMobile) document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      if (isMobile) document.body.style.overflow = previousOverflow;
    };
  }, [pinnedId]);

  function selectNode(id: string) {
    const axis = getAxisIdForNode(id);
    if (id !== RESEARCH_HUB_ID && !id.startsWith("keyword.")) {
      if (axis && filter !== "all" && filter !== axis) setFilter(axis);
    } else if (id === RESEARCH_HUB_ID && filter !== "all") {
      setFilter("all");
    }
    setPinnedId(id);
    setHoveredId(null);
  }

  function handleFilter(id: ResearchFilter) {
    setFilter(id);
    setPinnedId(null);
    setHoveredId(null);
  }

  function closeSheet() {
    setPinnedId(null);
    setHoveredId(null);
  }

  function renderHub(extra: string) {
    const active = activeId === RESEARCH_HUB_ID;
    return (
      <div data-research-hub className={`pointer-events-auto relative ${extra}`}>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 rounded-full border border-dashed border-coral-300/70 animate-spin-slow"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1 rounded-full bg-coral-200/40 blur-md animate-pulse-ring"
        />
        <button
          type="button"
          data-node-id={RESEARCH_HUB_ID}
          onClick={() => selectNode(RESEARCH_HUB_ID)}
          onMouseEnter={() => setHoveredId(RESEARCH_HUB_ID)}
          onMouseLeave={() => setHoveredId(null)}
          onFocus={() => setHoveredId(RESEARCH_HUB_ID)}
          onBlur={() => setHoveredId(null)}
          aria-label="AIoT 중심 허브"
          aria-pressed={pinnedId === RESEARCH_HUB_ID}
          className={`map-node relative z-10 flex h-24 w-24 flex-col items-center justify-center rounded-full border-2 border-white/70 bg-gradient-to-br from-coral-400 via-coral-500 to-coral-600 text-white shadow-hub hover:scale-[1.04] xl:h-[112px] xl:w-[112px] ${
            active ? "ring-2 ring-coral-500 ring-offset-4 ring-offset-paper-50" : ""
          }`}
        >
          <span className="text-[9px] font-semibold tracking-[0.32em] text-white/70">HUB</span>
          <span className="text-[22px] font-extrabold leading-none tracking-tight xl:text-2xl">
            AIoT
          </span>
          <span className="mt-1 text-[9px] font-medium tracking-wide text-white/70">connected</span>
        </button>
      </div>
    );
  }

  function renderAxis(axis: ResearchAxis) {
    const layout = AXIS_LAYOUT[axis.id];
    const tone = TONE_CLASSES[axis.tone];
    const dim = filter !== "all" && filter !== axis.id;
    const axisActive = activeId === axis.id;

    const axisButton = (
      <button
        key={axis.id}
        type="button"
        data-node-id={axis.id}
        onClick={() => selectNode(axis.id)}
        onMouseEnter={() => setHoveredId(axis.id)}
        onMouseLeave={() => setHoveredId(null)}
        onFocus={() => setHoveredId(axis.id)}
        onBlur={() => setHoveredId(null)}
        aria-pressed={pinnedId === axis.id}
        tabIndex={dim ? -1 : 0}
        className={`map-node inline-flex w-full items-center justify-center gap-1.5 rounded-full border px-4 py-1.5 text-[14px] font-bold tracking-tight shadow-[0_10px_22px_-14px_rgba(60,40,25,0.55)] hover:-translate-y-0.5 xl:w-auto ${tone.axis} ${
          axisActive ? "ring-2 ring-ink-900/70 ring-offset-2 ring-offset-paper-50" : ""
        } ${layout.isTop ? "order-1 xl:order-2" : "order-1"}`}
      >
        {axis.label}
        <span className="rounded-full bg-white/25 px-1.5 py-px text-[10px] font-semibold leading-tight">
          {leafCountOf(axis)}
        </span>
      </button>
    );

    const branches = (
      <div
        key="branches"
        className={`flex w-full flex-col gap-3.5 ${layout.isTop ? "order-2 xl:order-1" : "order-2"}`}
      >
        {axis.branches.map((branch) => {
          const branchActive = activeId === branch.id;
          return (
            <div
              key={branch.id}
              className={`flex flex-col gap-1.5 xl:flex-row xl:items-center xl:gap-5 ${
                layout.alignEnd ? "xl:flex-row-reverse" : ""
              }`}
            >
              <button
                type="button"
                data-node-id={branch.id}
                onClick={() => selectNode(branch.id)}
                onMouseEnter={() => setHoveredId(branch.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setHoveredId(branch.id)}
                onBlur={() => setHoveredId(null)}
                aria-pressed={pinnedId === branch.id}
                tabIndex={dim ? -1 : 0}
                className={`map-node shrink-0 self-start rounded-xl border px-3 py-1 text-[13px] font-semibold leading-snug hover:-translate-y-0.5 xl:self-center ${tone.branch} ${
                  branchActive ? "ring-2 ring-ink-900/70 ring-offset-2 ring-offset-paper-50" : ""
                }`}
              >
                {branch.label}
              </button>
              <div
                className={`flex min-w-0 flex-wrap gap-1.5 xl:flex-1 ${
                  layout.alignEnd ? "justify-start xl:justify-end" : "justify-start"
                }`}
              >
                {branch.leaves.map((leaf) => {
                  const leafActive = activeId === leaf.id;
                  return (
                    <button
                      key={leaf.id}
                      type="button"
                      data-node-id={leaf.id}
                      onClick={() => selectNode(leaf.id)}
                      onMouseEnter={() => setHoveredId(leaf.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      onFocus={() => setHoveredId(leaf.id)}
                      onBlur={() => setHoveredId(null)}
                      aria-pressed={pinnedId === leaf.id}
                      tabIndex={dim ? -1 : 0}
                      className={`map-node max-w-full rounded-full border px-2.5 py-1 text-left text-[12px] font-medium leading-snug hover:-translate-y-0.5 ${tone.leaf} ${
                        leafActive
                          ? `ring-2 ${tone.chipActive} ring-offset-2 ring-offset-paper-50`
                          : ""
                      }`}
                    >
                      {leaf.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );

    return (
      <div
        key={axis.id}
        data-axis={axis.id}
        aria-hidden={dim || undefined}
        className={`${dim ? "hidden xl:flex" : "flex"} flex-col gap-3 rounded-2xl border border-line/70 bg-white/60 p-3.5 sm:p-4 xl:gap-4 xl:rounded-none xl:border-transparent xl:bg-transparent xl:p-0 ${
          layout.order
        } ${layout.quadrant} transition-[opacity,filter] duration-300 ${
          dim
            ? "pointer-events-none opacity-25 blur-[0.5px] saturate-50"
            : "opacity-100"
        }`}
      >
        {layout.isTop ? (
          <>
            {branches}
            {axisButton}
          </>
        ) : (
          <>
            {axisButton}
            {branches}
          </>
        )}
      </div>
    );
  }

  return (
    <section id="research-map" className="scroll-mt-24">
      <div className="relative overflow-hidden rounded-[28px] border border-line bg-paper-50/90 shadow-card">
        {/* 웜 페이퍼 워시 + 도트 그리드 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-coral-50/80 via-transparent to-mist-50/70"
        />
        <div
          aria-hidden="true"
          className="dot-grid pointer-events-none absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_90%)]"
        />

        <div className="relative z-10 p-4 sm:p-6 xl:p-7">
          {/* 헤더 + 필터 탭 */}
          <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div className="min-w-0">
              <p className="eyebrow flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="inline-flex items-center gap-2">
                  <span className="inline-block h-px w-6 bg-coral-400" />
                  Research Map
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="text-ink-300">·</span>
                  <span className="font-mono tracking-[0.12em] text-ink-400">
                    4 AXES / {stats.branches} BRANCHES / {stats.leaves} NODES
                  </span>
                </span>
              </p>
              <h2 className="mt-1.5 text-[26px] font-extrabold tracking-tight text-ink-900 sm:text-[28px]">
                {RESEARCH_TITLE}
              </h2>
              <p className="mt-1 max-w-xl break-keep text-sm leading-relaxed text-ink-500">
                {RESEARCH_SUBTITLE}. 노드에 마우스를 올리거나 눌러 메모와 연결 아이디어를 펼쳐 보세요.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="연구 축 필터"
              className="flex max-w-full flex-wrap gap-1 sm:gap-1.5 xl:shrink-0"
            >
              {RESEARCH_FILTERS.map((f) => {
                const active = filter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleFilter(f.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors sm:px-3.5 sm:text-[13px] ${
                      active
                        ? "border-ink-900 bg-ink-900 text-paper-50 shadow-sm"
                        : "border-line bg-white/75 text-ink-600 hover:border-ink-300 hover:bg-white"
                    }`}
                  >
                    {f.tone && (
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: TONE_HEX[f.tone] }}
                        aria-hidden="true"
                      />
                    )}
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 보드: 마인드맵 캔버스 + 상세 메모 패널 */}
          <div className="mt-5 grid grid-cols-1 gap-5 xl:mt-6 xl:grid-cols-[minmax(0,1fr)_316px] xl:gap-6">
            <div ref={canvasRef} className="relative">
              {/* SVG 점선 커넥터 (DOM 측정으로 위치 계산) */}
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 h-full w-full"
                style={{ overflow: "visible" }}
              >
                <defs>
                  {(Object.keys(TONE_HEX) as ResearchPalette[]).map((tone) => (
                    <marker
                      key={tone}
                      id={`research-arrow-${tone}`}
                      viewBox="0 0 10 10"
                      refX="7.8"
                      refY="5"
                      markerWidth="4.5"
                      markerHeight="4.5"
                      orient="auto-start-reverse"
                    >
                      <path d="M1 1.6 L8.6 5 L1 8.4 Z" fill={TONE_HEX[tone]} />
                    </marker>
                  ))}
                </defs>
                {connectors.map((c) => {
                  const dimmed = filter !== "all" && c.axisId !== filter;
                  const hot = lineage.has(c.from) && lineage.has(c.to);
                  const base = c.kind === "hub" ? 0.9 : c.kind === "branch" ? 0.78 : 0.58;
                  const opacity = dimmed ? 0.08 : hot ? 1 : base;
                  const width = hot && !dimmed ? (c.kind === "hub" ? 2.3 : c.kind === "branch" ? 1.9 : 1.6) : c.kind === "hub" ? 1.7 : c.kind === "branch" ? 1.4 : 1.2;
                  return (
                    <path
                      key={c.key}
                      d={c.d}
                      fill="none"
                      stroke={TONE_HEX[c.tone]}
                      strokeWidth={width}
                      strokeLinecap="round"
                      strokeDasharray={c.kind === "hub" ? "2 5" : c.kind === "branch" ? "2 4" : "1.5 3.5"}
                      markerEnd={`url(#research-arrow-${c.tone})`}
                      className="transition-all duration-300"
                      style={{ opacity }}
                    />
                  );
                })}
              </svg>

              <div className="relative">
                {/* 데스크톱: 2×2 사분면 한가운데의 허브 */}
                <div className="pointer-events-none absolute inset-0 z-20 hidden items-center justify-center xl:flex">
                  {renderHub("")}
                </div>
                {/* 모바일/태블릿: 맨 위 중앙의 허브 */}
                <div className="flex justify-center pb-5 xl:hidden">{renderHub("")}</div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:gap-x-20 xl:gap-y-14">
                  {RESEARCH_AXES.map((axis) => renderAxis(axis))}
                </div>
              </div>

              {/* 보조 연구 키워드 — 공중 홀로그램 투영(Aerial Projection) */}
              <div className="relative z-10 mt-4 flex flex-wrap items-center gap-2 xl:mt-5 xl:justify-end">
                <span className="eyebrow text-[10px]">Keyword</span>
                {RESEARCH_KEYWORDS.map((kw) => {
                  const kwActive = activeId === kw.id;
                  return (
                    <button
                      key={kw.id}
                      type="button"
                      data-node-id={kw.id}
                      onClick={() => selectNode(kw.id)}
                      onMouseEnter={() => setHoveredId(kw.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      onFocus={() => setHoveredId(kw.id)}
                      onBlur={() => setHoveredId(null)}
                      aria-pressed={pinnedId === kw.id}
                      className={`map-node inline-flex items-center gap-1.5 rounded-full border border-dashed px-3 py-1.5 text-xs font-semibold hover:-translate-y-0.5 ${
                        kwActive
                          ? "border-coral-400 bg-coral-50 text-coral-700 ring-2 ring-coral-300 ring-offset-2 ring-offset-paper-50"
                          : "border-ink-300/70 bg-white/70 text-ink-600 hover:border-coral-300 hover:bg-coral-50 hover:text-coral-700"
                      }`}
                    >
                      <SparkleIcon className="h-3.5 w-3.5 text-coral-500" />
                      {kw.label}
                      <span className="font-mono text-[10px] font-medium tracking-wide text-ink-400">
                        {kw.en}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="relative z-10 mt-3 text-center text-[11px] text-ink-400 xl:hidden">
                노드를 탭하면 메모가 아래에서 열려요.
              </p>
            </div>

            {/* 데스크톱: 오른쪽 상세 메모 패널 */}
            <aside
              aria-live="polite"
              className="hidden min-h-[520px] flex-col border-l border-dashed border-line pl-6 xl:flex"
            >
              <DetailContent
                node={activeNode}
                isPreview={isPreview}
                onNavigate={selectNode}
              />
            </aside>
          </div>
        </div>
      </div>

      {/* 모바일: 하단 바텀시트 */}
      {sheetNode && (
        <div className="fixed inset-0 z-50 xl:hidden" role="presentation">
          <button
            type="button"
            aria-label="메모 닫기"
            className="absolute inset-0 bg-ink-900/30 backdrop-blur-[2px]"
            onClick={closeSheet}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="연구 메모"
            className="absolute inset-x-0 bottom-0 max-h-[82vh] overflow-y-auto rounded-t-[28px] border-t border-line bg-paper-50 px-5 pb-7 pt-3 shadow-[0_-20px_60px_-20px_rgba(40,25,15,0.45)] animate-sheet-up"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" aria-hidden="true" />
            <DetailContent
              node={sheetNode}
              isPreview={false}
              onNavigate={selectNode}
              onClose={closeSheet}
              showClose
            />
          </div>
        </div>
      )}
    </section>
  );
}
