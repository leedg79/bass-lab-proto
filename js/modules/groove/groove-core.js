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
export const ALL_DRILLS = [...SPIDER_DRILLS, ...RHYTHM_DRILLS, ...LINE_DRILLS, ...USER_DRILLS];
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
  const all = ALL_DRILLS.filter(x => x.mod === m && x.level === level && !x.user);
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
