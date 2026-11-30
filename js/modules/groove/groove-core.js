// RHYTHM · GROOVE · BASSLINE · SLAP 공용 엔진 (순수 함수)
// 연습 단위(drill): { id, kind, mod, level, topic, lv, name, tip, feel, style, bpm{start,target}, keyDefault, transposable, build(key) }
//   kind "time"(박자만 판정: RHYTHM·SLAP) | "line"(음 높이+박자: GROOVE·BASSLINE, 연주 평가를 켜면)
//   build(key) → { events, ticks, bars, chords }  (key 없으면 기본 키)
// 클릭 방식: 매 박 → 2·4박만 → 1박만 → 2마디에 한 번 → 무음 마디. 반주(드럼·코드)가 있는 연습은 마디째 빠지는 방식만

import { parseToken } from "../licks/lick-core.js";
import { buildLine, patternLine, KEYS } from "../../theory/bassline.js";
import { buildBacking, swingBeat } from "../../audio/backing.js";
import { PATTERNS as RHYTHMS, PATTERN_TOPICS, CLICK_MODES } from "./groove-data.js";
import { LINES, LINE_TOPICS, GENRE_STYLE, GENRE_NAMES, PROGS, LEVEL_PROGS, PATTERNS as BEAT_PATTERNS, TASK_PATTERNS } from "../../data/lines.js";
import { USER_LINES } from "../../data/user-lines.js";
import { SPIDER, SPIDER_TOPICS, START_FRETS } from "../../data/spider.js";

export { SPIDER_TOPICS, START_FRETS, PATTERN_TOPICS, CLICK_MODES, LINE_TOPICS, GENRE_NAMES, PROGS, LEVEL_PROGS, BEAT_PATTERNS, TASK_PATTERNS };

const BAR = 48;
const mod = n => ((n % 12) + 12) % 12;

export function parseTab(str) {
  const events = str.trim().split(/\s+/).map(parseToken);
  let t = 0;
  for (const e of events) { e.at = t; t += e.dur; }
  return { events, ticks: t, bars: Math.ceil(t / BAR), chords: [] };
}

// 스윙·셔플: 박 안 8분 뒤쪽(0.5)을 셋잇단 3번째(2/3)로
export function feelBeat(beat, feel) {
  return feel === "shuffle" || feel === "swing" ? swingBeat(beat, "shuffle") : beat;
}

const judged = e => !e.rest && !e.h && !e.p && !e.sl;
const keyPcOf = k => (typeof k === "number" ? mod(k) : KEYS[String(k).replace(",", "")]);
const DEFAULT_BPM = { time: [70, 130], straight: [70, 120], shuffle: [70, 120], swing: [90, 160], slap: [60, 100] };

// RHYTHM: 절대 자리(개방 A) 리듬 패턴
const rhythmDrill = ([id, level, topic, lv, name, str, bpm, tip]) => {
  const built = parseTab(str);
  return { id, kind: "time", mod: "rhythm", level, topic, lv, name, tip, feel: "straight", style: null, bpm: { start: bpm[0], target: bpm[1] }, keyDefault: null, transposable: false, bars: built.bars, build: () => built };
};
// GROOVE·BASSLINE·SLAP: 도수 라인
function lineDrill([id, m, level, topic, lv, name, key, feel, prog, line, tip], extra = {}) {
  const slap = m === "slap", rhythm = m === "rhythm";
  const style = rhythm ? null : slap ? (topic === "disco" ? "disco" : "funk") : m === "bassline" && level === "walk" ? "swing" : GENRE_STYLE[topic] || (feel === "shuffle" ? "shuffle" : feel === "swing" ? "swing" : "straight");
  const b = DEFAULT_BPM[slap ? "slap" : feel] || DEFAULT_BPM.straight;
  const base = buildLine({ line, prog, key });
  return {
    id, kind: slap ? "time" : "line", mod: m, level, topic, lv, name, tip, feel, style, comp: !slap && !rhythm,
    bpm: { start: b[0], target: b[1] }, keyDefault: base.key, keyLow: String(key).endsWith(","), transposable: true, bars: base.bars, src: { line, prog }, row: [id, m, level, topic, lv, name, key, feel, prog, line, tip],
    build: k => (k == null || k === base.key ? base : buildLine({ line, prog, key: k, low: k === 4 && String(key).endsWith(",") })),
    ...extra
  };
}
export const RHYTHM_DRILLS = RHYTHMS.map(rhythmDrill);
// RHYTHM L0 피지컬 기초: 절대 자리, 시작 프렛을 고르면 프렛을 통째로 옮김(shiftable). 음 높이가 정해져 있어 연주 평가는 음까지 봄
const spiderDrill = ([id, topic, lv, name, str, , bpm, tip]) => {
  const base = parseTab(str);
  const cache = {};
  const build = (k = 1) => {
    const d = (k || 1) - 1;
    if (!d) return base;
    if (!cache[d]) cache[d] = { ...base, events: base.events.map(e => ({ ...e, notes: e.notes.map(n => ({ ...n, f: n.f + d })) })) };
    return cache[d];
  };
  return { id, kind: "line", mod: "rhythm", level: "r0", topic, lv, name, tip, feel: "straight", style: null, bpm: { start: bpm[0], target: bpm[1] }, keyDefault: null, transposable: false, shiftable: true, bars: base.bars, build };
};
export const SPIDER_DRILLS = SPIDER.map(spiderDrill);
export const LINE_DRILLS = LINES.map(r => lineDrill(r));
export const USER_DRILLS = USER_LINES.map(r => lineDrill(r, { user: true }));
// ── v1.2.0 RHYTHM 기계 훈련: 박 위치(지정한 칸에만 소리) · 음 길이(정해진 길이만큼 울리고 끊기) ──
// 레벨 = 박 단위: r1 4비트(칸 = 4분) · r2 8비트(8분) · r3 16비트(16분) · r4 셋잇단(8분 셋잇단)
export const LEVEL_GRID = { r1: 4, r2: 8, r3: 16, r4: 12 };
export const GRID_LABELS = {
  4: ["1", "2", "3", "4"],
  8: ["1", "&", "2", "&", "3", "&", "4", "&"],
  16: ["1", "e", "&", "a", "2", "e", "&", "a", "3", "e", "&", "a", "4", "e", "&", "a"],
  12: ["1", "tri", "let", "2", "tri", "let", "3", "tri", "let", "4", "tri", "let"]
};
// 틱 길이 → 길이 토큰(붙임줄 +로 이음). 셋잇단 격자는 t(4틱) 단위
export function durTok(L) {
  const out = [];
  if (L % 3 !== 0 || L % 12 === 4 || L % 12 === 8) {
    let r = L;
    while (r >= 12 && r % 4 === 0 && (r - 12) % 4 === 0 && r >= 12) { out.push("q"); r -= 12; }
    while (r > 0) { out.push("t"); r -= 4; }
    return out.join("+");
  }
  let r = L;
  for (const [n, tk] of [[48, "w"], [24, "h"], [18, "q."], [12, "q"], [9, "e."], [6, "e"], [3, "s"]]) while (r >= n) { out.push(tk); r -= n; }
  return out.join("+");
}
// 칸 문자열("x"/"." = 쉬는 칸, 그 밖 = 치는 칸, "r" = 끊기) → 라인 문자열
//  박 위치: 치는 칸은 한 칸 길이, 쉬는 칸은 쉼표(또는 고스트)
//  음 길이: 치는 칸부터 다음 치는 칸·끊기 칸까지 울림
function cellsToTab(cells, grid, { mode, ghost = false }) {
  const u = 48 / grid, toks = [];
  if (mode === "pos") {
    for (const c of cells) toks.push(/[x.]/.test(c) ? (ghost ? `3-0:${durTok(u)}m` : `-:${durTok(u)}`) : `3-0:${durTok(u)}`);
    return toks.join(" ");
  }
  let i = 0;
  while (i < cells.length) {
    const c = cells[i];
    let j = i + 1;
    while (j < cells.length && cells[j] === ".") j++;
    const L = (j - i) * u;
    toks.push(c === "r" || c === "." ? `-:${durTok(L)}` : `3-0:${durTok(L)}`);
    i = j;
  }
  return toks.join(" ");
}
const combos = (n, k) => { const out = []; const rec = (st, acc) => { if (acc.length === k) { out.push(acc); return; } for (let j = st; j < n; j++) rec(j + 1, [...acc, j]); }; rec(0, []); return out; };
function seeded(seed) { let a = seed; return () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; }; }
const POS_BPM = { 4: [60, 140], 8: [60, 140], 16: [55, 120], 12: [55, 120] };
const TIP_POS = "지정한 칸에서만 소리를 냄. 오른손은 칸마다 계속 움직이고(쉬는 칸은 줄 위에서 헛손질 또는 고스트), 박 머리를 발로 셈";
// [번호, 레벨, 주제, 이름, 칸 문자열, 격자]
function positionRows() {
  const rows = [];
  for (const [lvl, grid] of Object.entries(LEVEL_GRID)) {
    const lab = GRID_LABELS[grid];
    if (grid === 4) {
      [1, 2, 3].forEach(k => combos(4, k).forEach((set, n) => rows.push([`BP4-${k}${n + 1}`, lvl, ["", "one", "two", "three"][k], `${set.map(i => `${i + 1}박`).join("·")}`, [0, 1, 2, 3].map(i => (set.includes(i) ? "h" : "x")).join(""), grid])));
      const rnd = seeded(4141);
      for (let n = 1; n <= 4; n++) { let str; do { str = Array.from({ length: 8 }, () => (rnd() < 0.5 ? "h" : "x")).join(""); } while ((str.match(/h/g) || []).length < 3 || (str.match(/h/g) || []).length > 6 || str[0] === "x" && str[4] === "x"); rows.push([`BP4-R${n}`, lvl, "rand", `무작위 ${n} · 2마디`, str, grid]); }
      continue;
    }
    const c = grid / 4, P = lab.slice(0, c);
    for (let k = 1; k < c; k++) combos(c, k).forEach((set, n) => rows.push([`BP${grid}-${k}${n + 1}`, lvl, ["", "one", "two", "three"][k], `박마다 ${set.map(j => P[j]).join("·")}`, Array.from({ length: grid }, (_, i) => (set.includes(i % c) ? "h" : "x")).join(""), grid]));
    const all = Array.from({ length: c - 1 }, (_, k) => combos(c, k + 1)).flat();
    const rnd = seeded(20141 + grid);
    for (let n = 1; n <= (grid === 16 ? 8 : grid === 8 ? 6 : 4); n++) {
      const sets = []; while (sets.length < 4) { const x = all[Math.floor(rnd() * all.length)]; if (!sets.length || sets[sets.length - 1].join() !== x.join()) sets.push(x); }
      rows.push([`BP${grid}-R${n}`, lvl, "rand", `박마다 다르게 ${n} · ${sets.map(x => x.map(j => P[j]).join("")).join(" / ")}`, sets.map(set => Array.from({ length: c }, (_, j) => (set.includes(j) ? "h" : "x")).join("")).join(""), grid]);
    }
  }
  return rows;
}
// 음 길이: h = 치기, . = 울림 유지, r = 왼손을 풀어 끊기
export const LENGTH_ROWS = [
  ["NL4-1", "r1", "온음표", "h...", 4], ["NL4-2", "r1", "2분 + 2분", "h.h.", 4], ["NL4-3", "r1", "2분 + 4분 + 4분", "h.hh", 4], ["NL4-4", "r1", "점2분 + 4분", "h..h", 4],
  ["NL4-5", "r1", "4분 + 2분 + 4분", "hh.h", 4], ["NL4-6", "r1", "2분 + 2분 쉼표", "h.r.", 4], ["NL4-7", "r1", "4분 + 4분 쉼표 반복", "hrhr", 4], ["NL4-8", "r1", "점2분 + 끊기", "h..r", 4],
  ["NL8-1", "r2", "점4분 + 8분", "h..hh..h", 8], ["NL8-2", "r2", "8분 + 점4분", "hh..hh..", 8], ["NL8-3", "r2", "4분 + 8분 8분", "h.hhh.hh", 8], ["NL8-4", "r2", "8분 쉼표로 시작", "rh.hrh.h", 8],
  ["NL8-5", "r2", "붙임줄로 박 넘기기", "h.hh..h.", 8], ["NL8-6", "r2", "8분 스타카토", "hrhrhrhr", 8], ["NL8-7", "r2", "4분 + 4분 쉼표", "h.r.h.r.", 8], ["NL8-8", "r2", "2분 + 8분 8분 끊기", "h...hhr.", 8],
  ["NL16-1", "r3", "점8분 + 16분", "h..hh..hh..hh..h", 16], ["NL16-2", "r3", "16분 + 점8분", "hh..hh..hh..hh..", 16], ["NL16-3", "r3", "16분 + 8분 + 16분", "hh.hhh.hhh.hhh.h", 16], ["NL16-4", "r3", "16분 쉼표로 시작", "rhhhrhhhrhhhrhhh", 16],
  ["NL16-5", "r3", "16분 스타카토(8분 자리)", "hrhrhrhrhrhrhrhr", 16], ["NL16-6", "r3", "4분 길게 + 16분 짧게", "h...hhr.h...hhr.", 16], ["NL16-7", "r3", "점8분 + 16분 쉼표", "h..rh..rh..rh..r", 16], ["NL16-8", "r3", "붙임줄 당김", "h..h....h..h....", 16],
  ["NL12-1", "r4", "셔플(4분 셋잇단 + 8분 셋잇단)", "h.hh.hh.hh.h", 12], ["NL12-2", "r4", "셋잇단 첫 음 짧게", "hrhhrhhrhhrh", 12], ["NL12-3", "r4", "박마다 4분음표", "h..h..h..h..", 12],
  ["NL12-4", "r4", "4분 셋잇단(2박에 3개)", "h.h.h.h.h.h.", 12], ["NL12-5", "r4", "셋잇단 쉼표로 시작", "rhhrhhrhhrhh", 12], ["NL12-6", "r4", "4분 + 4분 쉼표", "h..r..h..r..", 12]
];
const TIP_LEN = "친 뒤 표시된 길이만큼 울리고 쉼표 자리에서 왼손 힘을 빼 정확히 끊음(판정은 끊는 순간도 봄)";
const genDrill = (id, lvl, topic, name, tab, grid, extra = {}) => {
  const built = parseTab(tab);
  const b = POS_BPM[grid];
  return { id, kind: "time", mod: "rhythm", level: lvl, topic, lv: 1, name, tip: extra.tip || TIP_POS, feel: "straight", style: null, bpm: { start: b[0], target: b[1] }, keyDefault: null, transposable: false, bars: built.bars, grid, gen: true, build: () => built, ...extra };
};
export const POSITION_DRILLS = positionRows().flatMap(([id, lvl, topic, name, cells, grid]) => [
  genDrill(id, lvl, topic, name, cellsToTab(cells, grid, { mode: "pos" }), grid, { cells, fill: "rest" }),
  genDrill(`${id}g`, lvl, topic, `${name} (쉬는 칸 고스트)`, cellsToTab(cells, grid, { mode: "pos", ghost: true }), grid, { cells, fill: "ghost" })
]);
export const LENGTH_DRILLS = LENGTH_ROWS.map(([id, lvl, name, cells, grid]) => genDrill(id, lvl, "length", name, cellsToTab(cells, grid, { mode: "len" }), grid, { cells, tip: TIP_LEN, cuts: true }));
export const POSITION_TOPICS = { one: "한 칸", two: "두 칸 조합", three: "세 칸 조합", rand: "박마다 무작위" };
export function positionDrills(level, topics = [], fill = "rest") {
  const all = POSITION_DRILLS.filter(x => x.level === level && x.fill === (fill === "ghost" ? "ghost" : "rest"));
  const t = (topics || []).filter(x => all.some(e => e.topic === x));
  return t.length ? all.filter(e => t.includes(e.topic)) : all;
}
export const lengthDrills = level => LENGTH_DRILLS.filter(x => x.level === level);

// 끊어야 할 순간(초, 첫 박 기준): 소리 나는 음 바로 뒤에 오는 쉼표의 시작
export function expectedCuts(x, built, bpm, loops = 1) {
  const spb = 60 / bpm, out = [];
  for (let l = 0; l < loops; l++) built.events.forEach((e, idx) => {
    const prev = built.events[idx - 1];
    if (!e.rest || !prev || prev.rest || prev.ghost) return;
    out.push({ t: feelBeat((l * built.ticks + e.at) / 12, x.feel) * spb, idx, loop: l });
  });
  return out;
}
// 끊기 판정: 끊어야 할 순간마다 [−70ms, +120ms] 안에 소리가 끊겼는지(끊는 동작은 조금 늦게 잡히는 편)
export function matchCuts(cuts, drops, early = 0.07, late = 0.12) {
  const used = new Set();
  return cuts.map(c => {
    let best = -1, bd = Infinity;
    (drops || []).forEach((d, j) => { const dt = d - c.t; if (!used.has(j) && dt >= -early && dt <= late && Math.abs(dt) < bd) { bd = Math.abs(dt); best = j; } });
    if (best >= 0) used.add(best);
    return { ...c, dt: best >= 0 ? drops[best] - c.t : null };
  });
}

export const ALL_DRILLS = [...SPIDER_DRILLS, ...RHYTHM_DRILLS, ...LINE_DRILLS, ...USER_DRILLS, ...POSITION_DRILLS, ...LENGTH_DRILLS];
export const drillById = id => ALL_DRILLS.find(x => x.id === id) || null;

// BASSLINE: 진행 × 패턴 → 라인
export function progDrill(progId, patId, lv = 1) {
  const p = PROGS.find(x => x[0] === progId), pt = BEAT_PATTERNS[patId];
  const bars = p[2].split(/\s+/).length;
  const line = patternLine(p[2], pt.beats, bars, pt);
  return lineDrill([`${progId}|${patId}`, "bassline", "prog", progId, lv, `${p[1]} · ${pt.name}`, p[4], p[3] === "swing" ? "swing" : p[3] === "shuffle" ? "shuffle" : "straight", p[2], line, ""], { style: p[3], prog: progId, pattern: patId });
}

// 사용자 라인(앱 안에서 넣은 것): { id, name, key, feel, prog, line(도수) | tab(줄-프렛) }
export function userDrill(u, m = "groove") {
  if (u.tab) {
    const built = parseTab(u.tab);
    return { id: u.id, kind: m === "slap" ? "time" : "line", mod: m, level: "mine", topic: "mine", lv: 1, name: u.name, tip: u.tip || "", feel: u.feel || "straight", style: u.style || (u.feel === "shuffle" ? "shuffle" : "straight"), comp: false, bpm: { start: u.bpm || 80, target: (u.bpm || 80) + 40 }, keyDefault: null, transposable: false, bars: built.bars, build: () => built, user: true };
  }
  return lineDrill([u.id, m, "mine", "mine", 1, u.name, u.key || "A", u.feel || "straight", u.prog || "I", u.line, u.tip || ""], { user: true });
}

// 레벨·주제로 고르기(쉬운 것부터)
export function drillsFor(m, level, topics = []) {
  const all = ALL_DRILLS.filter(x => x.mod === m && x.level === level && !x.user && !x.gen);
  const t = (topics || []).filter(x => all.some(e => e.topic === x));
  return (t.length ? all.filter(e => t.includes(e.topic)) : all).slice().sort((a, b) => a.lv - b.lv);
}

export function validateDrill(x) {
  const errs = [];
  const b = x.build();
  if (b.ticks % BAR !== 0) errs.push(`길이 ${b.ticks}틱이 마디의 배수가 아님`);
  if (!b.events.some(e => judged(e) && !e.ghost)) errs.push("판정할 음 없음");
  for (const e of b.events) for (const n of e.notes) if (n.s < 1 || n.s > 4 || n.f < 0 || n.f > 17) errs.push(`음 위치 ${n.s}-${n.f}`);
  if (!(x.bpm.start >= 40 && x.bpm.target > x.bpm.start && x.bpm.target <= 200)) errs.push("권장 BPM");
  if (!(x.lv >= 1 && x.lv <= 4)) errs.push("난이도");
  return errs;
}

export const modesFor = x => (x.style ? ["beat", "drop", "drop4"] : Object.keys(CLICK_MODES));
const MIN_BARS = { drop: 4, drop4: 8, cbar2: 4 };
export function loopsFor(bars, runBars, mode) {
  return Math.max(1, Math.ceil(Math.max(runBars, MIN_BARS[mode] || 0) / bars));
}

// 마디별 로마 숫자 토큰(반주용): "iim7|V7"
function barTokens(built) {
  const out = [];
  for (let b = 0; b < built.bars; b++) {
    const cs = built.chords.filter(c => c.at >= b * BAR && c.at < (b + 1) * BAR);
    const last = built.chords.filter(c => c.at < b * BAR).pop();
    const list = cs.length ? cs : last ? [last] : [];
    out.push(list.length ? list.map(c => c.tok).join("|") : "I");
  }
  return out;
}

// 한 번 칠 계획: 반복 횟수, 재생 이벤트, 클릭, 반주(드럼·코드), 구간(소리 있음/없음)
export function runPlan(x, built, runBars, mode = "beat", { comp = true } = {}) {
  if (!modesFor(x).includes(mode)) mode = "beat";
  const loops = loopsFor(built.bars, runBars, mode);
  const bars = built.bars * loops;
  const audible = b => (mode === "drop" ? Math.floor(b / 2) % 2 === 0 : mode === "drop4" ? Math.floor(b / 4) % 2 === 0 : true);
  const sections = [];
  for (let b = 0; b < bars; b++) {
    const on = audible(b), last = sections[sections.length - 1];
    if (!last || last.click !== on) sections.push({ from: b, to: b + 1, click: on }); else last.to = b + 1;
  }
  const clicks = [];
  if (!x.style) for (let b = 0; b < bars; b++) {
    if (!audible(b)) continue;
    for (let k = 0; k < 4; k++) {
      const on = mode === "c24" ? k === 1 || k === 3 : mode === "c1" ? k === 0 : mode === "cbar2" ? k === 0 && b % 2 === 0 : true;
      if (on) clicks.push({ beat: b * 4 + k, vel: mode === "c24" ? 0.8 : k === 0 ? 0.8 : 0.45 });
    }
  }
  const backing = [];
  if (x.style) {
    const song = buildBacking({ prog: { bars: barTokens(built), style: x.style }, key: built.key ?? 9, comp: comp && x.comp !== false }, () => 0.5);
    for (let l = 0; l < loops; l++) for (const e of song.events) {
      if (e.part === "bass") continue;
      const beat = l * built.bars * 4 + e.beat;
      if (!audible(Math.floor(beat / 4 + 1e-9))) continue;
      backing.push({ ...e, beat, at: swingBeat(e.beat, song.style) + l * built.bars * 4 });
    }
  }
  const events = [];
  for (let l = 0; l < loops; l++) for (const e of built.events) events.push({ ...e, at: e.at + l * built.ticks });
  return { mode, loops, bars, line: { events, ticks: built.ticks * loops, feel: x.feel }, clicks, backing, sections, chords: built.chords };
}

// 기대 어택(초, 첫 박 기준)
export function expectedOnsets(x, built, bpm, loops = 1) {
  const spb = 60 / bpm, out = [];
  for (let l = 0; l < loops; l++) built.events.forEach((e, idx) => {
    if (e.rest) return;
    out.push({ t: feelBeat((l * built.ticks + e.at) / 12, x.feel) * spb, idx, loop: l, optional: !judged(e) || !!e.ghost, notes: e.notes });
  });
  return out;
}

// ── 템포 분석 ──
const mean = a => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : null);
function slope(xs, ys) {
  const n = xs.length; if (n < 3) return null;
  const mx = mean(xs), my = mean(ys);
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) { num += (xs[i] - mx) * (ys[i] - my); den += (xs[i] - mx) ** 2; }
  return den ? num / den : null;
}
export function analyzeTime(res, sections, bpm) {
  const spb = 60 / bpm, barSec = 4 * spb;
  const hits = res.notes.filter(n => n.dt != null && !n.optional);
  const b = slope(hits.map(n => n.t), hits.map(n => n.t + n.dt));
  const playedBpm = b ? bpm / b : null;
  const secs = sections.map(sc => {
    const inRange = n => n.t >= sc.from * barSec - 1e-6 && n.t < sc.to * barSec - 1e-6;
    const inSec = hits.filter(inRange);
    const all = res.notes.filter(n => !n.optional && inRange(n));
    const drift = slope(inSec.map(n => n.t / barSec), inSec.map(n => n.dt * 1000));
    return { from: sc.from, to: sc.to, click: sc.click, n: all.length, hits: inSec.length, meanMs: mean(inSec.map(n => n.dt * 1000)), driftMsPerBar: drift };
  });
  const reentries = [];
  for (let i = 1; i < secs.length; i++) if (secs[i].click && !secs[i - 1].click) {
    const t0 = secs[i].from * barSec;
    const first = res.notes.filter(n => !n.optional && n.t >= t0 - 1e-6).sort((p, q) => p.t - q.t)[0];
    reentries.push(first && first.dt != null && first.t - t0 < spb + 1e-6 ? first.dt * 1000 : null);
  }
  return { playedBpm, sections: secs, reentries };
}

// ── 변형(GROOVE Groove Variation): 도수 라인을 규칙으로 바꿈 ──
export const VARIATIONS = {
  simple: "단순하게(박마다 첫 음 4분)",
  approach: "마디 끝 접근음",
  octave: "근음 일부를 옥타브로",
  push: "마지막 음 앞당기기"
};
export function varyLine(line, kind) {
  const bars = line.split("|").map(b => b.trim().split(/\s+/).filter(Boolean));
  const tok = t => { const i = t.lastIndexOf(":"); return [t.slice(0, i), t.slice(i + 1)]; };
  const len = d => ({ w: 48, h: 24, "q.": 18, q: 12, "e.": 9, e: 6, s: 3, t: 4 })[/^(w|h|q\.|q|e\.|e|s|t)/.exec(d)[1]];
  const out = bars.map(toks => {
    if (kind === "simple") {
      const res = []; let t = 0; const starts = toks.map(x => { const s = t; t += len(tok(x)[1]); return s; });
      for (let k = 0; k < 4; k++) { const i = starts.findIndex(s => s === k * 12); const p = i >= 0 ? tok(toks[i])[0] : "-"; res.push(`${p === "x" ? "-" : p}:q`); }
      return res;
    }
    if (kind === "approach") { const c = [...toks]; for (let i = c.length - 1; i >= 0; i--) { const [p, d] = tok(c[i]); if (p !== "-" && p !== "x") { c[i] = `<:${/^(w|h|q\.|q|e\.|e|s|t)/.exec(d)[1]}`; break; } } return c; }
    if (kind === "octave") { let n = 0; return toks.map(x => { const [p, d] = tok(x); if (p === "R" && n++ % 2 === 1) return `8:${d}`; return x; }); }
    if (kind === "push") { const c = [...toks]; const i = c.length - 1; const [p, d] = tok(c[i]); if (d.startsWith("q") && i > 0 && p !== "-") { c[i] = `-:e`; c.push(`${p}:e`); } return c; }
    return toks;
  });
  return out.map(b => b.join(" ")).join(" | ");
}

// 변형한 라인으로 새 연습 단위(같은 번호 + 변형 이름)
export function variedDrill(x, kind) {
  if (!kind || kind === "none" || !x.row) return x;
  const r = [...x.row];
  r[9] = varyLine(r[9], kind);
  const v = lineDrill(r, { user: x.user, style: x.style, prog: x.prog, pattern: x.pattern });
  return { ...v, name: `${x.name} · ${VARIATIONS[kind].split("(")[0]}`, bpm: x.bpm, comp: x.comp, kind: x.kind };
}

// 마디마다 4박 도수 표(BASSLINE Builder) → 라인 문자열
export const patternLineFromGrid = (prog, grid) => patternLine(prog, grid, grid.length);
export const lineDrillOf = (row, extra) => lineDrill(row, extra);
