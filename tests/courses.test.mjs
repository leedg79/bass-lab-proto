import { test } from "node:test";
import assert from "node:assert/strict";
import { STEPS, COURSES, itemCount } from "../js/data/courses.js";
import { findTask, topicsFor } from "../js/data/catalog.js";

test("레벨별 코스: L1~L4 + 워킹, 항목이 실제 과제·주제를 가리킴", () => {
  assert.deepEqual(STEPS.map(s => s.tag), ["L1", "L2", "L3", "L4", "W"]);
  for (const s of STEPS) {
    assert.ok(COURSES[s.id].length >= 7, s.name);
    for (const it of COURSES[s.id]) {
      const t = findTask(it.mod, it.lvl, it.task);
      assert.ok(t && !t.reference, `${it.title} 과제`);
      const ids = topicsFor(it.mod, it.lvl, it.task).map(x => x.id);
      for (const tp of it.topics) assert.ok(ids.includes(tp), `${it.title} 주제 ${tp}`);
    }
  }
  // 워킹 코스 7단계 = 주제 w1~w7
  assert.deepEqual(COURSES[5].map(x => x.topics[0]), ["w1", "w2", "w3", "w4", "w5", "w6", "w7"]);
});

test("코스 항목 해 본 횟수", () => {
  const it = COURSES[5][0];
  const recs = [
    { module: "bassline", level: "walk", task: "walking", topics: ["w1"] },
    { module: "bassline", level: "walk", task: "walking", topics: ["w2"] },
    { module: "bassline", level: "bl1", task: "walking", topics: ["w1"] }
  ];
  assert.equal(itemCount(it, recs), 1);
  assert.equal(itemCount(COURSES[1][0], [{ module: "notes", level: "n1", task: "note-finder", topics: [] }]), 1);
});

import { practiceSeries } from "../js/core/journal.js";
import { practiceChartSvg } from "../js/ui/practice-chart.js";
test("홈 연습량: 1주 7점·1달 4점, 모듈별 합계", () => {
  const recs = [
    { date: "2026-11-26", module: "rhythm", activeSec: 1200 },
    { date: "2026-11-26", module: "slap", activeSec: 300 },
    { date: "2026-11-24", module: "bassline", activeSec: 600 },
    { date: "2026-10-01", module: "notes", activeSec: 600 }
  ];
  const w = practiceSeries(recs, "2026-11-26", "week");
  assert.equal(w.length, 7);
  assert.deepEqual(w[6], { from: "2026-11-26", to: "2026-11-26", label: "목", harmony: 0, technique: 25, total: 25, notes: 0, rhythm: 20, groove: 0, bassline: 0, slap: 5 });
  assert.equal(w[4].bassline, 10);
  const m = practiceSeries(recs, "2026-11-26", "month");
  assert.equal(m.length, 4);
  assert.equal(m.reduce((a, p) => a + p.total, 0), 35);
  assert.equal((practiceChartSvg(w).match(/<polyline/g) || []).length, 1);
  assert.equal((practiceChartSvg(w, ["rhythm", "slap"]).match(/<polyline/g) || []).length, 3);
});
