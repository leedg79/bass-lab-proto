// 악보·TAB 위 틀린 자리 빨간 표시
import { scoreSvg } from "./score.js";
import { tabSvg } from "./tab.js";
// 악보(scoreSvg)와 TAB(tabSvg)는 음표 그림에 data-ev(이벤트 번호)를 붙여 둠 → 그 그림에 클래스만 붙임
// marks: Map 또는 객체 { 이벤트 번호: 단계 1~3 } (3 = 가장 진한 빨강)

export function applyMarks(el, marks) {
  if (!el) return;
  el.querySelectorAll(".ev-bad1, .ev-bad2, .ev-bad3").forEach(x => x.classList.remove("ev-bad1", "ev-bad2", "ev-bad3"));
  if (!marks) return;
  const list = marks instanceof Map ? [...marks.entries()] : Object.entries(marks);
  for (const [i, lv] of list) {
    const level = Math.max(1, Math.min(3, Number(lv) || 1));
    el.querySelectorAll(`[data-ev="${i}"]`).forEach(x => x.classList.add(`ev-bad${level}`));
  }
}

// 누적 횟수 → 단계: 시도 대비 비율이 높을수록 진하게
export function heatLevels(bad, tries) {
  const out = {};
  for (const [i, n] of Object.entries(bad || {})) {
    const r = tries ? n / tries : 1;
    out[i] = r >= 0.6 ? 3 : r >= 0.3 ? 2 : 1;
  }
  return out;
}

// 종료 화면에 다시 그릴 악보 자료(기록에 같이 저장): 이벤트를 그리기에 필요한 값만
export function scoreRef(key, title, events, { chords = [], ticks = 48, flats = false } = {}) {
  const pick = e => ({ at: e.at, dur: e.dur, rest: !!e.rest, notes: (e.notes || []).map(n => ({ s: n.s, f: n.f })), bend: e.bend || 0, rel: !!e.rel, h: !!e.h, p: !!e.p, sl: !!e.sl, vib: !!e.vib, grace: e.grace || 0, graceHP: !!e.graceHP, chrom: !!e.chrom });
  return { key, kind: "score", title, events: events.map(pick), chords: chords.map(c => ({ at: c.at, name: c.name })), ticks, flats };
}
export function paintRef(el, ref, marks = null) {
  if (!el || !ref) return;
  const ok = scoreSvg(el, ref.events, { chords: ref.chords, ticks: ref.ticks, flats: ref.flats });
  if (!ok) el.innerHTML = tabSvg(ref.events, { chords: ref.chords, ticks: ref.ticks });
  applyMarks(el, marks);
}
