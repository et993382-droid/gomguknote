import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  RESEARCH_AXES,
  RESEARCH_FILTERS,
  RESEARCH_HUB,
  RESEARCH_HUB_ID,
  RESEARCH_KEYWORDS,
  RESEARCH_TITLE,
  countResearchNodes,
  findResearchNode,
  getAxisIdForNode,
  getLineageIds,
} from "../src/lib/research-map";

// ── 원본 마인드맵(은선's research) 문구 100% 반영 확인 ────────────────
test("은선's research — 제목·허브·4개 축·필터 순서", () => {
  assert.equal(RESEARCH_TITLE, "은선's research");
  assert.equal(RESEARCH_HUB.label, "AIoT");
  assert.equal(RESEARCH_HUB_ID, "aiot");

  assert.deepEqual(
    RESEARCH_AXES.map((a) => [a.label, a.tone]),
    [
      ["IoT", "blue"],
      ["드론의 시대", "amber"],
      ["AI 비서", "blue"],
      ["헬스 케어", "amber"],
    ],
  );

  assert.deepEqual(
    RESEARCH_FILTERS.map((f) => f.label),
    ["전체", "IoT", "드론의 시대", "AI 비서", "헬스 케어"],
  );
});

test("모든 가지와 리프 노드 문구가 원본과 일치한다", () => {
  const expected: Record<string, { branches: string[]; leaves: string[] }> = {
    iot: {
      branches: ["스마트 시티", "스마트 홈"],
      leaves: [
        "에너지(전기가 최선의 답인가)",
        "날아다니는 자동차",
        "지하 터널",
        "하저 터널",
        "스마트 창문 및 커튼",
        "스마트 가전",
        "스마트 냉장고",
      ],
    },
    drone: {
      branches: ["드론 배달의 시대", "대한민국 드론 항로"],
      leaves: ["하늘 위의 물류창고", "음식 배달", "안정성, 규제"],
    },
    assistant: {
      branches: ["트레이닝", "에어팟 AI (자비스)"],
      leaves: [
        "공부 도와주기",
        "운동 자세 봐주기",
        "일정 알람",
        "오전 브리핑",
        "길 경로 알려주기",
        "심리상담, 말동무",
        "원할 때 듣고 싶은 음악 틀어주기",
      ],
    },
    health: {
      branches: ["뉴럴 링크", "자비스"],
      leaves: [
        "IoT와 뇌신경망의 연결",
        "시각장애인",
        "청각장애인",
        "슈트를 입으면 심박수, 혈압, 당, 건강 기능 측정",
      ],
    },
  };

  for (const axis of RESEARCH_AXES) {
    const exp = expected[axis.id];
    assert.ok(exp, `알 수 없는 축 ${axis.id}`);
    assert.deepEqual(axis.branches.map((b) => b.label), exp.branches, `${axis.label} 가지`);
    assert.deepEqual(
      axis.branches.flatMap((b) => b.leaves.map((l) => l.label)),
      exp.leaves,
      `${axis.label} 리프`,
    );
  }
});

test("원본 부연 메모(괄호 설명)도 그대로 담는다", () => {
  assert.equal(
    findResearchNode("iot.smart-home.smart-fridge")?.note,
    "학습된 음식 재료 이미지를 통하여 냉장고 안에 재료가 얼마나 있는지 냉장고 스마트 화면에 노출",
  );
  assert.equal(
    findResearchNode("health.neural-link.visual-impairment")?.note,
    "카메라센서 안경과 시각 뇌신경을 잇다",
  );
  assert.equal(
    findResearchNode("health.neural-link.hearing-impairment")?.note,
    "IoT와 청각 신경을 잇다",
  );
});

test("보조 키워드 — 공중 홀로그램 투영(Aerial Projection)이 IoT·스마트 홈에 연결된다", () => {
  assert.equal(RESEARCH_KEYWORDS.length, 1);
  const kw = RESEARCH_KEYWORDS[0];
  assert.equal(kw.label, "공중 홀로그램 투영");
  assert.equal(kw.en, "Aerial Projection");
  const targets = kw.links.map((l) => l.to);
  assert.ok(targets.includes("iot.smart-home.smart-fridge"));
  assert.ok(targets.includes("assistant.airpods-ai.morning-briefing"));
  assert.equal(findResearchNode(kw.id)?.kind, "keyword");
});

// ── 데이터 무결성 ────────────────────────────────────────────────
test("모든 노드는 id가 겹치지 않고, 연결 대상과 메모가 모두 유효하다", () => {
  const ids = new Set<string>([RESEARCH_HUB_ID]);
  const all = [RESEARCH_HUB, ...RESEARCH_AXES];
  assert.ok(all.length > 0);

  for (const axis of RESEARCH_AXES) {
    assert.equal(ids.has(axis.id), false, `중복 id ${axis.id}`);
    ids.add(axis.id);
    assert.ok(axis.memo.trim().length > 0);
    assert.ok(axis.idea.trim().length > 0);
    for (const branch of axis.branches) {
      assert.equal(ids.has(branch.id), false, `중복 id ${branch.id}`);
      ids.add(branch.id);
      for (const leaf of branch.leaves) {
        assert.equal(ids.has(leaf.id), false, `중복 id ${leaf.id}`);
        ids.add(leaf.id);
      }
    }
  }
  for (const kw of RESEARCH_KEYWORDS) {
    assert.equal(ids.has(kw.id), false, `중복 id ${kw.id}`);
    ids.add(kw.id);
  }

  for (const id of ids) {
    const node = findResearchNode(id);
    assert.ok(node, `노드 ${id}`);
    assert.ok(node!.memo.trim().length > 0, `${id} memo`);
    assert.ok(node!.idea.trim().length > 0, `${id} idea`);
    for (const link of node!.links) {
      assert.ok(findResearchNode(link.to), `${id} → ${link.to} 연결 대상이 없다`);
      assert.ok(link.reason.trim().length > 0, `${id} → ${link.to} 연결 이유가 없다`);
    }
    for (const sibling of node!.siblings) {
      assert.ok(findResearchNode(sibling.id), `${id} 같은 가지 ${sibling.id}`);
    }
  }
});

test("노드 수 집계와 경로·축 조회", () => {
  assert.deepEqual(countResearchNodes(), {
    axes: 4,
    branches: 8,
    leaves: 21,
    keywords: 1,
    total: 35,
  });

  assert.deepEqual(getLineageIds("iot.smart-home.smart-fridge"), [
    "aiot",
    "iot",
    "iot.smart-home",
    "iot.smart-home.smart-fridge",
  ]);
  assert.deepEqual(getLineageIds("health.jarvis-suit.health-suit"), [
    "aiot",
    "health",
    "health.jarvis-suit",
    "health.jarvis-suit.health-suit",
  ]);
  assert.deepEqual(getLineageIds("aiot"), ["aiot"]);
  assert.deepEqual(getLineageIds("keyword.aerial-projection"), ["keyword.aerial-projection"]);
  assert.deepEqual(getLineageIds("없는노드"), []);

  assert.equal(getAxisIdForNode("drone.drone-airway.safety-regulation"), "drone");
  assert.equal(getAxisIdForNode("assistant"), "assistant");
  assert.equal(getAxisIdForNode("keyword.aerial-projection"), null);
  assert.equal(getAxisIdForNode("aiot"), null);

  // 같은 가지 형제: 리프 → 같은 가지의 다른 리프
  assert.deepEqual(
    findResearchNode("iot.smart-home.smart-fridge")?.siblings.map((s) => s.label),
    ["스마트 창문 및 커튼", "스마트 가전"],
  );
});

// ── 저작권·외부 자산 금지 ────────────────────────────────────────
test("마인드맵 데이터에는 외부 이미지·로고·워터마크 참조가 없다", () => {
  const serialized = JSON.stringify({
    RESEARCH_HUB,
    RESEARCH_AXES,
    RESEARCH_KEYWORDS,
  });
  assert.equal(/https?:\/\//i.test(serialized), false, "데이터에 외부 URL이 있다");
  assert.equal(/letsgodigital/i.test(serialized), false);
  assert.equal(/amazon/i.test(serialized), false);
});

test("src 소스 전체에 LetsGoDigital 워터마크·외부 인용 이미지가 없다", () => {
  const root = path.join(process.cwd(), "src");
  const offenders: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx|css|md)$/.test(entry.name)) {
        const text = fs.readFileSync(full, "utf8");
        if (/letsgodigital/i.test(text)) offenders.push(full);
      }
    }
  };
  walk(root);
  assert.deepEqual(offenders, []);
});
