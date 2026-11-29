// BASS LAB v1.0.0: 라인 엔진·연습 단위·클릭 계획·판정 분석·내 라인
import { test } from "node:test";
import assert from "node:assert/strict";
import * as G from "../js/modules/groove/groove-core.js";
import { buildLine, patternLine } from "../js/theory/bassline.js";
import { TUNING } from "../js/theory/notes.js";
import { MODULES, topicsFor } from "../js/data/catalog.js";
import { LINES, PROGS, PATTERNS } from "../js/data/lines.js";
import { USER_LINES } from "../js/data/user-lines.js";
import { beatQuestions } from "../js/modules/groove/beat-view.js";

const midi = n => TUNING[n.s - 1] + n.f;

test("모든 기본 연습 단위가 검사를 통과(마디 길이·자리·BPM)", () => {
  for (const x of G.ALL_DRILLS) assert.deepEqual(G.validateDrill(x), [], x.id);
  const ids = G.ALL_DRILLS.map(x => x.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(LINES.length >= 100);
  assert.deepEqual(USER_LINES, []);   // 사용자 라인 슬롯은 비어 있음
});

test("도수 라인: 키를 바꾸면 같은 도수가 새 음으로(15프렛 안)", () => {
  const x = G.drillById("RT-07");
  for (let k = 0; k < 12; k++) {
    const b = x.build(k);
    const first = b.events.find(e => !e.rest);
    assert.equal(((midi(first.notes[0]) - k) % 12 + 12) % 12, 0, `키 ${k} 첫 음 근음`);
    for (const e of b.events) for (const n of e.notes) assert.ok(n.f >= 0 && n.f <= 15);
  }
  // 접근음 "<": 다음 근음 반음 아래 (C 키 I→IV, 마지막 음 = E)
  const b = buildLine({ line: "R:q R:q R:q <:q | R:q R:q R:q R:q", prog: "I IV", key: "C" });
  assert.equal(midi(b.events[3].notes[0]) % 12, 4);
  assert.equal(midi(b.events[4].notes[0]) % 12, 5);
});

test("슬랩: 엄지(T)는 4·3·2번 줄, 팝(P)은 2·1번 줄", () => {
  for (const x of G.ALL_DRILLS.filter(d => d.mod === "slap")) {
    for (const e of x.build().events) {
      if (e.thumb && !e.ghost) assert.ok(e.notes[0].s >= 2 || e.notes[0].f === 0, `${x.id} 엄지 ${e.notes[0].s}`);
      if (e.pop) assert.ok(e.notes[0].s <= 2, `${x.id} 팝 ${e.notes[0].s}`);
    }
    assert.equal(x.kind, "time");
  }
});

test("BASSLINE 진행 × 패턴: 코드 종류에 맞는 3·7도, 모든 조합이 만들어짐", () => {
  for (const p of PROGS) for (const id of Object.keys(PATTERNS)) {
    const d = G.progDrill(p[0], id);
    assert.deepEqual(G.validateDrill(d), [], `${p[0]} ${id}`);
  }
  // Dm7(ii, C 키): R–3–5–7 = D F A C
  const line = patternLine("iim7", ["R", "3", "5", "7"], 1);
  const b = buildLine({ line, prog: "iim7", key: "C" });
  assert.deepEqual(b.events.map(e => midi(e.notes[0]) % 12), [2, 5, 9, 0]);
  // 마디마다 다른 박 표(Builder)
  const g = G.patternLineFromGrid("I V", [["R", "-", "5", "app"], ["R", "R", "R", "R"]]);
  assert.equal(g, "R:q -:q 5:q <:q | R:q R:q R:q R:q");
});

test("클릭 계획: 클릭 방식별 박, 무음 구간, 반주 연습은 마디째 빠지는 방식만", () => {
  const r = G.drillById("B4-01");
  const b = r.build();
  const p1 = G.runPlan(r, b, 4, "c24");
  assert.deepEqual(p1.clicks.slice(0, 2).map(c => c.beat), [1, 3]);
  const p2 = G.runPlan(r, b, 4, "drop");
  assert.deepEqual(p2.sections.map(s => [s.from, s.to, s.click]), [[0, 2, true], [2, 4, false]]);
  assert.ok(p2.clicks.every(c => c.beat < 8));
  const g = G.drillById("FK-01");
  assert.deepEqual(G.modesFor(g), ["beat", "drop", "drop4"]);
  const p3 = G.runPlan(g, g.build(), 8, "drop4");
  assert.equal(p3.bars, 8);
  assert.ok(p3.backing.length > 0 && p3.backing.every(e => e.beat < 16 && e.part !== "bass"));
  assert.ok(p3.backing.some(e => e.part === "comp"));
  assert.ok(!G.runPlan(g, g.build(), 8, "beat", { comp: false }).backing.some(e => e.part === "comp"));
});

test("기대 어택·템포 분석: 고스트는 선택, 느려지는 연주를 잡음", () => {
  const x = G.drillById("TG-01"), b = x.build();
  const ex = G.expectedOnsets(x, b, 100, 1);
  assert.ok(ex.some(e => e.optional) && ex.some(e => !e.optional));
  const r = G.drillById("B4-01"), rb = r.build();
  const pl = G.runPlan(r, rb, 4, "drop");
  const exp = G.expectedOnsets(r, rb, 120, pl.loops);
  // 한 박마다 5ms씩 늦어지는 연주
  const res = { notes: exp.map((e, i) => ({ ...e, dt: 0.005 * i })) };
  const t = G.analyzeTime(res, pl.sections, 120);
  assert.ok(t.playedBpm < 120 && t.playedBpm > 115);
  assert.ok(t.sections[1].meanMs > t.sections[0].meanMs);
});

test("그루브 변형: 길이는 그대로, 원래 번호 유지", () => {
  for (const x of G.LINE_DRILLS.filter(d => d.mod === "groove").slice(0, 40)) for (const k of Object.keys(G.VARIATIONS)) {
    const v = G.variedDrill(x, k);
    assert.equal(v.build().ticks, x.build().ticks, `${x.id} ${k}`);
    assert.equal(v.id, x.id);
  }
});

test("카탈로그: 레벨 주제마다 연습이 있음, 워킹 7단계", () => {
  for (const m of MODULES) for (const l of m.levels) for (const t of l.tasks) for (const tp of topicsFor(m.id, l.id, t.id)) {
    if ((m.id === "bassline" && l.id !== "walk") || l.id === "gt") continue;
    const mod = m.id === "notes" ? null : m.id;
    if (!mod) continue;
    assert.ok(G.drillsFor(mod, l.id, [tp.id]).length > 0, `${m.id}/${l.id}/${t.id} ${tp.id}`);
  }
  for (let i = 1; i <= 7; i++) assert.ok(G.drillsFor("bassline", "walk", [`w${i}`]).length >= 2, `w${i}`);
  for (const l of ["ghost", "muting"]) assert.ok(G.drillsFor("groove", l).length >= 4, l);
});

test("박 자리 찾기: 16분 격자 문제만, 답 칸은 0~15", () => {
  for (const l of ["r1", "r2", "r3", "r4"]) {
    const qs = beatQuestions(l, []);
    assert.ok(qs.length >= 5, l);
    for (const q of qs) assert.ok(q.cells.length && q.cells.every(c => Number.isInteger(c) && c >= 0 && c < 16), q.id);
  }
});

test("사용자 라인: 도수·TAB 둘 다 연습 단위가 됨", () => {
  const a = G.userDrill({ id: "U1", name: "a", key: "E", feel: "straight", prog: "I7", line: "R:e 8:e b7:e 5:e R:h" }, "groove");
  assert.deepEqual(G.validateDrill(a), []);
  assert.ok(a.transposable && a.user);
  const t = G.userDrill({ id: "U2", name: "t", tab: "4-0:q 4-0:q 3-2:q 2-2:q" }, "slap");
  assert.deepEqual(G.validateDrill(t), []);
  assert.equal(t.kind, "time");
});

test("RHYTHM L0 크로매틱 스파이더: 한 손가락 한 프렛, 시작 프렛 옮기기, 핑거·피크 옮겨 옴", () => {
  const r0 = G.drillsFor("rhythm", "r0");
  for (const t of ["spider", "order", "shift", "skip", "finger", "pick"]) assert.ok(r0.some(x => x.topic === t), t);
  assert.equal(G.drillsFor("groove", "finger").length, 0);
  const x = G.drillById("CS-02");
  const b1 = x.build(1), b5 = x.build(5);
  assert.deepEqual(b1.events.slice(0, 5).map(e => `${e.notes[0].s}-${e.notes[0].f}`), ["4-1", "4-2", "4-3", "4-4", "3-1"]);
  assert.deepEqual(b5.events.slice(0, 4).map(e => e.notes[0].f), [5, 6, 7, 8]);
  assert.equal(b1.ticks, 4 * 48);
  for (const d of r0.filter(y => y.shiftable)) for (const f of G.START_FRETS) {
    const b = d.build(f);
    const fr = b.events.flatMap(e => e.notes.map(n => n.f));
    assert.ok(Math.min(...fr) >= f && Math.max(...fr) <= f + 6, `${d.id} ${f}`);
  }
  // 손가락 독립 1-3-2-4: 첫 줄 프렛 1 3 2 4
  assert.deepEqual(G.drillById("FI-01").build(1).events.slice(0, 4).map(e => e.notes[0].f), [1, 3, 2, 4]);
  assert.equal(G.drillById("TF-01").style, null);   // 리듬 모듈은 클릭만
  assert.ok(G.runPlan(G.drillById("CS-01"), x.build(1), 8, "c24").clicks.length > 0);
});
