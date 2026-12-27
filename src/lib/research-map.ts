// 은선's research — AIoT 마인드맵 데이터
//
// 2026-12-28 원본 마인드맵 이미지의 모든 노드 문구를 그대로 옮기고,
// 화면용 상세 메모(note·memo·idea·links)를 덧붙인 모듈.
// 원본에 있던 외부 참고 이미지·로고는 저작권 문제로 쓰지 않는다 —
// 화면의 모든 도식은 코드로 그린 SVG/CSS 이다.

export type ResearchTone = "blue" | "amber";
export type ResearchPalette = "coral" | ResearchTone;
export type ResearchAxisId = "iot" | "drone" | "assistant" | "health";
export type ResearchFilter = "all" | ResearchAxisId;
export type ResearchNodeKind = "hub" | "axis" | "branch" | "leaf" | "keyword";

export interface ResearchLink {
  /** 연결할 노드 id */
  to: string;
  /** 왜 이어지는지 — '연결 아이디어' 한 줄 */
  reason: string;
}

export interface ResearchLeaf {
  id: string;
  label: string;
  /** 원본 마인드맵에 붙어 있던 부연 메모(원문 그대로) */
  note?: string;
  memo: string;
  idea: string;
  links: ResearchLink[];
}

export interface ResearchBranch {
  id: string;
  label: string;
  memo: string;
  idea: string;
  links: ResearchLink[];
  leaves: ResearchLeaf[];
}

export interface ResearchAxis {
  id: ResearchAxisId;
  label: string;
  tone: ResearchTone;
  tagline: string;
  memo: string;
  idea: string;
  branches: ResearchBranch[];
}

export interface ResearchKeyword {
  id: string;
  label: string;
  en: string;
  memo: string;
  idea: string;
  links: ResearchLink[];
}

export const RESEARCH_TITLE = "은선's research";
export const RESEARCH_SUBTITLE = "AIoT — 사물이 생각하고, 사람 곁에 머무는 네 갈래";
export const RESEARCH_HUB_ID = "aiot";

export const RESEARCH_HUB = {
  id: RESEARCH_HUB_ID,
  label: "AIoT",
  memo:
    "AI와 IoT가 만나 스스로 보고·듣고·판단하는 연결의 지도. 도시(IoT)에서 하늘(드론의 시대)로, 내 곁(AI 비서)에서 몸(헬스 케어)까지 네 갈래로 뻗어 있다.",
  idea:
    "네 축 모두 '센서로 모은 데이터 → AI의 판단 → 사람에게 바로 닿는 행동'이라는 같은 뼈대를 공유한다. 가운데서 겹치는 지점이 가장 흥미로운 다음 질문.",
};

export const RESEARCH_AXES: ResearchAxis[] = [
  {
    id: "iot",
    label: "IoT",
    tone: "blue",
    tagline: "도시와 집, 사물이 감각을 갖다",
    memo:
      "집과 도시의 사물에 센서와 연결을 붙여, 에너지·이동·일상을 스스로 관리하게 하는 축.",
    idea:
      "센서가 모은 데이터를 어디에 보여 줄까 — 벽면? 냉장고 문? 아니면 공중에 띄운 홀로그램?",
    branches: [
      {
        id: "iot.smart-city",
        label: "스마트 시티",
        memo: "도시 단위의 IoT — 전기·자동차·터널이 하나의 신경망으로 이어진다.",
        idea:
          "도시 인프라(터널·도로)와 드론 항로를 함께 설계하면 '도시의 이동'이 입체적으로 묶인다.",
        links: [
          { to: "drone.drone-airway", reason: "지상 터널과 하늘 항로가 만나는 도시 교통 설계" },
        ],
        leaves: [
          {
            id: "iot.smart-city.energy",
            label: "에너지(전기가 최선의 답인가)",
            memo:
              "스마트 시티의 에너지원. 전기가 정말 최선의 답인지, 생산과 저장·분배를 놓고 다시 묻는 질문.",
            idea: "낮에 남는 태양광을 저장했다가 밤에 나눠 쓰는 '도시 단위 에너지 저장고'.",
            links: [
              { to: "iot.smart-home.smart-appliance", reason: "가전이 전력 사용 시간을 스스로 옮겨 쓰는 수요 반응" },
            ],
          },
          {
            id: "iot.smart-city.flying-car",
            label: "날아다니는 자동차",
            memo: "도로가 아니라 하늘을 쓰는 이동 수단 — 드론 항로와 규제가 맞닿는 지점.",
            idea:
              "드론이 먼저 하늘 길을 닦아 두면, 사람이 타는 비행 자동차가 그 항로를 이어받는다.",
            links: [
              { to: "drone.drone-airway.safety-regulation", reason: "하늘을 나누는 규칙은 드론과 비행 자동차가 공유한다" },
            ],
          },
          {
            id: "iot.smart-city.underground-tunnel",
            label: "지하 터널",
            memo: "도심 지하를 가로지르는 이동·물류 터널. 지상의 혼잡을 지하로 넘긴다.",
            idea: "지하 터널을 물류 전용으로 쓰면 드론이 다니는 지상 하늘을 비워 둘 수 있다.",
            links: [
              { to: "drone.drone-delivery.sky-warehouse", reason: "지하-하늘로 층을 나눈 물류" },
            ],
          },
          {
            id: "iot.smart-city.underriver-tunnel",
            label: "하저 터널",
            memo: "강 아래로 뚫는 터널 — 물과 도시, 두 경계를 한 번에 넘는 연결.",
            idea: "강을 넘는 새 경로가 생기면 응급 이송과 물류의 최단 시간이 달라진다.",
            links: [],
          },
        ],
      },
      {
        id: "iot.smart-home",
        label: "스마트 홈",
        memo: "집 안의 사물이 서로 말을 걸고, 사람 대신 상태를 먼저 알려 준다.",
        idea:
          "집의 정보를 어디에 보여 줄까 — 냉장고 문의 화면을 넘어 공중에 띄우는 Aerial Projection으로.",
        links: [
          { to: "keyword.aerial-projection", reason: "스마트 홈의 정보를 공중에 띄우는 화면으로" },
        ],
        leaves: [
          {
            id: "iot.smart-home.smart-window",
            label: "스마트 창문 및 커튼",
            memo: "빛과 온도, 미세먼지에 맞춰 스스로 여닫는 창과 커튼.",
            idea: "밖의 날씨를 읽고, 해가 들기 전에 미리 열어 두는 아침.",
            links: [],
          },
          {
            id: "iot.smart-home.smart-appliance",
            label: "스마트 가전",
            memo: "세탁기·에어컨·조명이 사용 패턴을 배우고 알아서 맞춘 가전.",
            idea: "전기 요금이 낮은 시간에 맞춰 스스로 돌아가는 가전.",
            links: [
              { to: "iot.smart-city.energy", reason: "가전이 도시 전력 흐름의 일부가 된다" },
            ],
          },
          {
            id: "iot.smart-home.smart-fridge",
            label: "스마트 냉장고",
            note:
              "학습된 음식 재료 이미지를 통하여 냉장고 안에 재료가 얼마나 있는지 냉장고 스마트 화면에 노출",
            memo:
              "학습된 음식 재료 이미지로 냉장고 안 재료와 남은 양을 파악해 냉장고 스마트 화면에 보여 준다.",
            idea:
              "문에 붙은 화면을 넘어 주방 공중에 띄우는 Aerial Projection으로 확장하면, 재료가 부족할 때 장보기와 레시피가 함께 떠오른다.",
            links: [
              { to: "keyword.aerial-projection", reason: "냉장고 스마트 화면을 공중 홀로그램으로 확장" },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "drone",
    label: "드론의 시대",
    tone: "amber",
    tagline: "하늘이 새 물류 도로가 된다",
    memo:
      "배달·물류·교통이 하늘로 올라가는 축. 빠른 배달의 아래에는 항로와 규제라는 뼈대가 함께 가야 한다.",
    idea:
      "드론이 먼저 다니는 하늘은 곧 비행 자동차와 도시 항공 교통이 이어받는다.",
    branches: [
      {
        id: "drone.drone-delivery",
        label: "드론 배달의 시대",
        memo: "작은 화물을 바로 문 앞까지 — 하늘 배송의 일상화.",
        idea:
          "드론이 내려앉지 않아도 받을 수 있는 '하늘 위 물류창고'가 배달 시간을 결정한다.",
        links: [],
        leaves: [
          {
            id: "drone.drone-delivery.sky-warehouse",
            label: "하늘 위의 물류창고",
            memo:
              "땅이 아니라 하늘에 떠 있는 물류 거점. 드론이 내려오지 않고도 화물을 받아 간다.",
            idea: "지하 터널 물류와 하늘 물류창고를 잇는 '층별 물류망'.",
            links: [
              { to: "iot.smart-city.underground-tunnel", reason: "지하-하늘로 층을 나눈 물류" },
            ],
          },
          {
            id: "drone.drone-delivery.food-delivery",
            label: "음식 배달",
            memo: "따뜻할 때 도착해야 하는 음식을 드론으로 나르기.",
            idea: "배달원의 마지막 1km를 드론이 맡고, 음식은 보온 상자로.",
            links: [],
          },
        ],
      },
      {
        id: "drone.drone-airway",
        label: "대한민국 드론 항로",
        memo: "드론이 다니는 길 — 도심 항공 교통의 항로 설계.",
        idea:
          "항로는 '어디로 나는가'보다 '어디에선 안 나는가'를 정하는 일에 가깝다.",
        links: [],
        leaves: [
          {
            id: "drone.drone-airway.safety-regulation",
            label: "안정성, 규제",
            memo:
              "하늘을 안전하게 나누려면 항로·소음·추락·프라이버시 규제가 함께 설계되어야 한다.",
            idea:
              "규제가 분명해야 날아다니는 자동차와 드론 배달이 같은 하늘에서 공존할 수 있다.",
            links: [
              { to: "iot.smart-city.flying-car", reason: "하늘을 나누는 규칙은 드론과 비행 자동차가 공유한다" },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "assistant",
    label: "AI 비서",
    tone: "blue",
    tagline: "내 하루를 가장 가까이에서 돕는 지능",
    memo:
      "말로 듣고 먼저 챙겨 주는 개인 비서의 축 — '트레이닝'으로 나를 키우고, '에어팟 AI'로 곁을 지킨다.",
    idea:
      "귀에 꽂는 순간부터 시작되는 비서는 결국 내 일정·길·기분을 이미 알고 있는 가장 가까운 AIoT 센서가 된다.",
    branches: [
      {
        id: "assistant.training",
        label: "트레이닝",
        memo: "나를 더 나아지게 하는 코칭형 비서.",
        idea: "가르치는 AI와 봐 주는 AI — 배움과 운동 모두 '피드백 루프'가 핵심.",
        links: [],
        leaves: [
          {
            id: "assistant.training.study-help",
            label: "공부 도와주기",
            memo: "순서대로 설명하고, 막히는 곳을 알아채 다시 묻는 학습 파트너.",
            idea: "정답을 말하기보다 어디서 막혔는지를 먼저 찾아 주는 친구.",
            links: [],
          },
          {
            id: "assistant.training.posture-coach",
            label: "운동 자세 봐주기",
            memo: "카메라로 자세를 보고 실시간으로 고쳐 주는 운동 코치.",
            idea: "자세 교정은 비서(카메라)와 헬스 케어(몸의 센서)가 만나는 지점.",
            links: [
              { to: "health.jarvis-suit.health-suit", reason: "카메라가 본 자세와 슈트가 읽은 몸의 신호를 합치면 더 정확해진다" },
            ],
          },
        ],
      },
      {
        id: "assistant.airpods-ai",
        label: "에어팟 AI (자비스)",
        memo: "귀에 꽂는 순간부터 곁을 지키는 올웨이즈 온 AI.",
        idea:
          "화면을 보지 않아도 귀에 대고 말하면 되는 것 — 가장 현실적인 공중 디스플레이 대안.",
        links: [],
        leaves: [
          {
            id: "assistant.airpods-ai.schedule-alarm",
            label: "일정 알람",
            memo: "말하지 않아도 흐름에 맞춰 알려 주는 일정·알림.",
            idea: "일정이 있는 곳까지의 이동 시간을 계산해 알람 시각이 스스로 당겨진다.",
            links: [
              { to: "assistant.airpods-ai.route-guide", reason: "일정과 길 안내는 한 흐름으로 이어진다" },
            ],
          },
          {
            id: "assistant.airpods-ai.morning-briefing",
            label: "오전 브리핑",
            memo: "잠에서 깬 순간, 오늘의 날씨·일정·소식을 귀로 먼저 정리해 준다.",
            idea:
              "침대 머리맡 공중에 오늘의 요약이 떠오르면(→ Aerial Projection) 눈으로 여는 아침 브리핑.",
            links: [
              { to: "keyword.aerial-projection", reason: "귀로 듣는 브리핑이 눈앞의 공중 화면으로도 이어진다" },
            ],
          },
          {
            id: "assistant.airpods-ai.route-guide",
            label: "길 경로 알려주기",
            memo: "지금의 위치와 상황에 맞는 가장 나은 길을 귀에 속삭인다.",
            idea: "걷는 중이면 이어폰, 운전 중이면 대시보드 — 상황을 알아서 골라 안내한다.",
            links: [
              { to: "assistant.airpods-ai.schedule-alarm", reason: "일정과 길 안내는 한 흐름으로 이어진다" },
            ],
          },
          {
            id: "assistant.airpods-ai.counseling",
            label: "심리상담, 말동무",
            memo: "판단하지 않고 들어 주는 대화 상대.",
            idea: "기록을 기억하는 말동무 — 오늘 무슨 일이 있었는지 먼저 물어본다.",
            links: [],
          },
          {
            id: "assistant.airpods-ai.music-on-demand",
            label: "원할 때 듣고 싶은 음악 틀어주기",
            memo: "기분을 읽고 곡을 고르는, 부탁하지 않아도 흐르는 음악.",
            idea: "오전 브리핑 끝에 오늘 기분에 맞는 첫 곡을 이어서.",
            links: [
              { to: "assistant.airpods-ai.morning-briefing", reason: "브리핑의 마무리로 흐르는 첫 곡" },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "health",
    label: "헬스 케어",
    tone: "amber",
    tagline: "몸과 신경까지 연결되는 돌봄",
    memo:
      "센서와 신경 인터페이스로 몸의 신호를 읽고, 잃은 감각을 다른 길로 이어 주는 축.",
    idea:
      "뇌와 연결된 IoT(뉴럴 링크)와 몸에 입는 IoT(자비스 슈트)가 만나면, 예방·재활·일상 돌봄이 한 줄로 이어진다.",
    branches: [
      {
        id: "health.neural-link",
        label: "뉴럴 링크",
        memo: "뇌와 기계를 잇는 신경 인터페이스 — 감각을 되찾는 방향으로.",
        idea:
          "IoT의 센서를 '감각의 우회로'로 쓴다: 카메라가 눈이 되고, 마이크가 귀가 된다.",
        links: [],
        leaves: [
          {
            id: "health.neural-link.brain-network",
            label: "IoT와 뇌신경망의 연결",
            memo: "사물의 센서(IoT)가 뇌신경 신호와 직접 대화하는 연결망.",
            idea: "센서의 신호를 뇌가 이해하는 언어로 번역하는 작은 칩.",
            links: [
              { to: "health.jarvis-suit.health-suit", reason: "뇌로 가는 신호와 몸에서 오는 신호가 한 시스템으로" },
            ],
          },
          {
            id: "health.neural-link.visual-impairment",
            label: "시각장애인",
            note: "카메라센서 안경과 시각 뇌신경을 잇다",
            memo: "카메라 센서 안경이 본 장면을 시각 뇌신경에 직접 전달한다.",
            idea: "안경이 본 글자·표지판을 시각 신경에 그려 넣는 길 안내.",
            links: [
              { to: "assistant.airpods-ai.route-guide", reason: "길 경로 안내가 시각 신경으로 직접 전해지면 더 안전해진다" },
            ],
          },
          {
            id: "health.neural-link.hearing-impairment",
            label: "청각장애인",
            note: "IoT와 청각 신경을 잇다",
            memo: "주변의 소리(IoT 센서)를 청각 신경에 잇는다.",
            idea: "소리를 놓치지 않도록 위험한 소리부터 청각 신경에 먼저 보낸다.",
            links: [],
          },
        ],
      },
      {
        id: "health.jarvis-suit",
        label: "자비스",
        memo: "입는 컴퓨터 — 슈트가 몸의 상태를 계속 읽는다.",
        idea: "에어팟 AI가 '곁의 자비스'라면, 슈트는 '몸의 자비스'다.",
        links: [
          { to: "assistant.airpods-ai", reason: "같은 이름의 자비스 — 곁의 비서와 몸의 슈트" },
        ],
        leaves: [
          {
            id: "health.jarvis-suit.health-suit",
            label: "슈트를 입으면 심박수, 혈압, 당, 건강 기능 측정",
            memo: "슈트를 입으면 심박수·혈압·당 등 건강 기능을 실시간으로 측정한다.",
            idea:
              "측정값은 에어팟 AI의 오전 브리핑으로 이어져, 오늘의 컨디션을 말로 먼저 알려 준다.",
            links: [
              { to: "assistant.airpods-ai.morning-briefing", reason: "밤사이 측정한 몸의 신호를 아침 브리핑에" },
              { to: "assistant.training.posture-coach", reason: "자세 교정에 몸의 센서 값을 더한다" },
            ],
          },
        ],
      },
    ],
  },
];

// 참고 GIF에서 가져온 보조 연구 키워드 — 공중 홀로그램 투영 디스플레이(Aerial Projection)
export const RESEARCH_KEYWORDS: ResearchKeyword[] = [
  {
    id: "keyword.aerial-projection",
    label: "공중 홀로그램 투영",
    en: "Aerial Projection",
    memo:
      "화면을 보는 대신 정보가 공중에 떠오르는 디스플레이. 냉장고 문의 스마트 화면, 오전 브리핑, 길 안내가 모두 '눈앞에 띄우는' 형태로 이어진다.",
    idea:
      "손을 대지 않아도 눈높이에 정보가 떠 있으면, 집(스마트 홈)과 비서(AI 비서)의 사용 순간이 하나로 합쳐진다.",
    links: [
      { to: "iot.smart-home.smart-fridge", reason: "냉장고 스마트 화면을 주방 공중으로 확장" },
      { to: "assistant.airpods-ai.morning-briefing", reason: "귀로 듣던 오전 브리핑을 눈앞에 띄우기" },
      { to: "assistant.airpods-ai.route-guide", reason: "길 안내를 보지 않고도 눈앞에서 걷기" },
    ],
  },
];

export const RESEARCH_FILTERS: {
  id: ResearchFilter;
  label: string;
  tone: ResearchPalette | null;
}[] = [
  { id: "all", label: "전체", tone: null },
  ...RESEARCH_AXES.map((axis) => ({
    id: axis.id as ResearchFilter,
    label: axis.label,
    tone: axis.tone as ResearchPalette,
  })),
];

// ── 조회/집계 도우미 (테스트 대상이 되는 순수 함수) ───────────────────

export interface ResearchNodeInfo {
  id: string;
  kind: ResearchNodeKind;
  label: string;
  note?: string;
  memo: string;
  idea: string;
  tone: ResearchPalette;
  axisId: ResearchAxisId | null;
  axisLabel: string | null;
  branchId: string | null;
  branchLabel: string | null;
  links: { to: string; label: string; reason: string; tone: ResearchPalette }[];
  siblings: { id: string; label: string; tone: ResearchPalette }[];
}

const AXIS_IDS = new Set<string>(RESEARCH_AXES.map((a) => a.id));

function buildNodeIndex(): Map<string, ResearchNodeInfo> {
  const index = new Map<string, ResearchNodeInfo>();
  const labelOf = new Map<string, { label: string; tone: ResearchPalette; axisId: ResearchAxisId | null }>();

  for (const axis of RESEARCH_AXES) {
    labelOf.set(axis.id, { label: axis.label, tone: axis.tone, axisId: axis.id });
    for (const branch of axis.branches) {
      labelOf.set(branch.id, { label: branch.label, tone: axis.tone, axisId: axis.id });
      for (const leaf of branch.leaves) {
        labelOf.set(leaf.id, { label: leaf.label, tone: axis.tone, axisId: axis.id });
      }
    }
  }
  for (const kw of RESEARCH_KEYWORDS) {
    labelOf.set(kw.id, { label: `${kw.label} · ${kw.en}`, tone: "coral", axisId: null });
  }
  labelOf.set(RESEARCH_HUB_ID, { label: RESEARCH_HUB.label, tone: "coral", axisId: null });

  const toLinks = (links: ResearchLink[]) =>
    links.map((l) => {
      const meta = labelOf.get(l.to);
      if (!meta) throw new Error(`research-map: 알 수 없는 연결 대상 ${l.to}`);
      return { to: l.to, label: meta.label, reason: l.reason, tone: meta.tone };
    });

  index.set(RESEARCH_HUB_ID, {
    id: RESEARCH_HUB_ID,
    kind: "hub",
    label: RESEARCH_HUB.label,
    memo: RESEARCH_HUB.memo,
    idea: RESEARCH_HUB.idea,
    tone: "coral",
    axisId: null,
    axisLabel: null,
    branchId: null,
    branchLabel: null,
    links: RESEARCH_AXES.map((axis) => ({
      to: axis.id,
      label: axis.label,
      reason: axis.tagline,
      tone: axis.tone,
    })),
    siblings: [],
  });

  for (const axis of RESEARCH_AXES) {
    index.set(axis.id, {
      id: axis.id,
      kind: "axis",
      label: axis.label,
      memo: axis.memo,
      idea: axis.idea,
      tone: axis.tone,
      axisId: axis.id,
      axisLabel: axis.label,
      branchId: null,
      branchLabel: null,
      links: axis.branches.map((b) => ({
        to: b.id,
        label: b.label,
        reason: b.memo,
        tone: axis.tone,
      })),
      siblings: RESEARCH_AXES.filter((a) => a.id !== axis.id).map((a) => ({
        id: a.id,
        label: a.label,
        tone: a.tone,
      })),
    });

    for (const branch of axis.branches) {
      index.set(branch.id, {
        id: branch.id,
        kind: "branch",
        label: branch.label,
        memo: branch.memo,
        idea: branch.idea,
        tone: axis.tone,
        axisId: axis.id,
        axisLabel: axis.label,
        branchId: branch.id,
        branchLabel: branch.label,
        links: toLinks(branch.links),
        siblings: axis.branches
          .filter((b) => b.id !== branch.id)
          .map((b) => ({ id: b.id, label: b.label, tone: axis.tone })),
      });

      for (const leaf of branch.leaves) {
        index.set(leaf.id, {
          id: leaf.id,
          kind: "leaf",
          label: leaf.label,
          note: leaf.note,
          memo: leaf.memo,
          idea: leaf.idea,
          tone: axis.tone,
          axisId: axis.id,
          axisLabel: axis.label,
          branchId: branch.id,
          branchLabel: branch.label,
          links: toLinks(leaf.links),
          siblings: branch.leaves
            .filter((l) => l.id !== leaf.id)
            .map((l) => ({ id: l.id, label: l.label, tone: axis.tone })),
        });
      }
    }
  }

  for (const kw of RESEARCH_KEYWORDS) {
    index.set(kw.id, {
      id: kw.id,
      kind: "keyword",
      label: `${kw.label} · ${kw.en}`,
      memo: kw.memo,
      idea: kw.idea,
      tone: "coral",
      axisId: null,
      axisLabel: "연구 키워드",
      branchId: null,
      branchLabel: null,
      links: toLinks(kw.links),
      siblings: [],
    });
  }

  return index;
}

const NODE_INDEX = buildNodeIndex();

export function findResearchNode(id: string): ResearchNodeInfo | null {
  return NODE_INDEX.get(id) ?? null;
}

/** 마인드맵에서 이 노드까지 이어지는 경로 id 목록 (hub → axis → branch → leaf) */
export function getLineageIds(id: string): string[] {
  if (!NODE_INDEX.has(id)) return [];
  if (id === RESEARCH_HUB_ID) return [RESEARCH_HUB_ID];
  if (id.startsWith("keyword.")) return [id];
  const parts = id.split(".");
  const lineage: string[] = [RESEARCH_HUB_ID];
  for (let i = 1; i <= parts.length; i += 1) {
    lineage.push(parts.slice(0, i).join("."));
  }
  return lineage;
}

/** 이 노드가 속한 축(필터) id — 키워드는 null */
export function getAxisIdForNode(id: string): ResearchAxisId | null {
  if (AXIS_IDS.has(id)) return id as ResearchAxisId;
  const first = id.split(".")[0];
  return AXIS_IDS.has(first) ? (first as ResearchAxisId) : null;
}

export function countResearchNodes(): {
  axes: number;
  branches: number;
  leaves: number;
  keywords: number;
  total: number;
} {
  let branches = 0;
  let leaves = 0;
  for (const axis of RESEARCH_AXES) {
    branches += axis.branches.length;
    for (const branch of axis.branches) leaves += branch.leaves.length;
  }
  return {
    axes: RESEARCH_AXES.length,
    branches,
    leaves,
    keywords: RESEARCH_KEYWORDS.length,
    total: 1 + RESEARCH_AXES.length + branches + leaves + RESEARCH_KEYWORDS.length,
  };
}
