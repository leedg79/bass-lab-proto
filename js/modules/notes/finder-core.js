// Note Finder 출제 규칙 (순수 함수)
// - 12개 음높이를 섞어 한 번씩 출제 → 12개 모두 정답 확인까지 마치면 완료 1회
// - 순환이 바뀔 때 같은 음이 연달아 나오지 않게 함
// 베이스 4레벨
// - N1(L1) 개방현~5프렛, 12음, 4줄 전체 / N2(L2) 자연음 7개, 0~12프렛, 무작위 1~2줄
// - N3(L3) 샵·플랫 포함 12음, 0~12프렛, 4줄 전체(제한시간 도전) / N4(L4) 옥타브 찾기: 지판에 찍힌 음과 같은 음을 0~15프렛 전체에서
// - 제한시간은 세션의 "실제 연습시간" 기준으로 계산 → 일시정지·앱 이탈 중에는 자동으로 멈춤

import { spell, ALL_STRINGS, positionsOf, TUNING } from "../../theory/notes.js";

export const CYCLE_SIZE = 12;
const NATURALS = [0, 2, 4, 5, 7, 9, 11];
export const LEVEL_CFG = {
  n1: { pcs: null, maxFret: 5, strings: "all", label: "개방현~5프렛" },
  n2: { pcs: NATURALS, maxFret: 12, strings: "rand", label: "자연음 · 0~12프렛" },
  n3: { pcs: null, maxFret: 12, strings: "all", label: "샵·플랫 포함 · 0~12프렛" },
  n4: { pcs: null, maxFret: 15, strings: "all", octave: true, label: "옥타브·같은 음 · 0~15프렛" }
};
export const cfgOf = level => LEVEL_CFG[level] || LEVEL_CFG.n3;
export const cycleSize = level => (cfgOf(level).pcs || Array.from({ length: 12 }, (_, i) => i)).length;
export const TIME_MIN = 1;
export const TIME_MAX = 15;

export function clampTime(sec) {
  const v = Math.round(Number(sec));
  return Number.isFinite(v) ? Math.min(TIME_MAX, Math.max(TIME_MIN, v)) : 5;
}

export function shuffledCycle(rand = Math.random, avoidFirst = null, pcs = null) {
  const a = pcs ? [...pcs] : Array.from({ length: CYCLE_SIZE }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  if (avoidFirst != null && a[0] === avoidFirst) {
    const k = 1 + Math.floor(rand() * (a.length - 1));
    [a[0], a[k]] = [a[k], a[0]];
  }
  return a;
}

export function pickStrings(level, rand = Math.random) {
  if (cfgOf(level).strings !== "rand") return [];
  const count = rand() < 0.5 ? 1 : 2;
  const pool = [...ALL_STRINGS];
  const out = [];
  while (out.length < count) out.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  return out;
}

// 옥타브 찾기: 0~15프렛 안에서 같은 음이 3곳 이상 있는 자리 중 하나를 문제로 찍음
export function pickGiven(pc, rand = Math.random) {
  const ps = positionsOf(pc, ALL_STRINGS, 15);
  return ps[Math.floor(rand() * ps.length)];
}

// 이 문제의 정답 자리(문제 줄·프렛 범위 안). 옥타브 찾기는 찍힌 자리를 뺀 나머지
export function answerPositions(level, c) {
  const cfg = cfgOf(level);
  const ps = positionsOf(c.pc, c.strings && c.strings.length ? c.strings : ALL_STRINGS, cfg.maxFret);
  return c.given ? ps.filter(p => !(p.s === c.given.s && p.f === c.given.f)) : ps;
}

export function initFinder({ level, timeLimit }) {
  return {
    level,
    timeLimit: clampTime(timeLimit),
    cycle: [],
    index: -1,          // 현재 순환에서 몇 번째 문제인지 (0~11)
    revealedInCycle: 0, // 현재 순환에서 정답 확인까지 마친 문제 수
    cyclesDone: 0,
    promptNo: 0,
    current: null       // { pc, name, strings, startActiveMs, revealed, timedOut }
  };
}

// 다음 문제. activeMs = 세션의 현재 실제 연습시간(ms)
export function nextPrompt(st, activeMs, rand = Math.random) {
  let { cycle, index, revealedInCycle } = st;
  if (index + 1 >= cycle.length) {
    const last = cycle.length ? cycle[cycle.length - 1] : null;
    cycle = shuffledCycle(rand, last, cfgOf(st.level).pcs);
    index = -1;
    revealedInCycle = 0;
  }
  index += 1;
  const pc = cycle[index];
  return {
    ...st,
    cycle, index, revealedInCycle,
    promptNo: st.promptNo + 1,
    current: { pc, name: spell(pc, rand), strings: pickStrings(st.level, rand), given: cfgOf(st.level).octave ? pickGiven(pc, rand) : null, startActiveMs: activeMs, revealed: false, timedOut: false }
  };
}

export function remainingMs(st, activeMs) {
  if (!st.current || st.current.revealed) return 0;
  return Math.max(0, st.timeLimit * 1000 - (activeMs - st.current.startActiveMs));
}

// 정답 확인 (직접 누름 또는 시간 종료). 순환 12개를 모두 마치면 completedUnit = true
export function reveal(st, { timedOut = false } = {}) {
  if (!st.current || st.current.revealed) return { state: st, completedUnit: false };
  const revealedInCycle = st.revealedInCycle + 1;
  const size = cycleSize(st.level);
  const completedUnit = revealedInCycle >= size;
  return {
    completedUnit,
    state: {
      ...st,
      revealedInCycle: completedUnit ? size : revealedInCycle,
      cyclesDone: st.cyclesDone + (completedUnit ? 1 : 0),
      current: { ...st.current, revealed: true, timedOut }
    }
  };
}

// 연습 중 제한시간 변경: 현재 문제는 바뀐 시간으로 처음부터 다시 셈
export function changeTime(st, sec, activeMs) {
  const next = { ...st, timeLimit: clampTime(sec) };
  if (st.current && !st.current.revealed) next.current = { ...st.current, startActiveMs: activeMs };
  return next;
}

export function cycleProgress(st) {
  const size = cycleSize(st.level);
  return { done: Math.min(st.revealedInCycle, size), size };
}
