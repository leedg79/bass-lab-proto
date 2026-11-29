// 연주 평가 실행기 (세션 하나에 하나)
// 마이크 소리 → 음 높이(YIN)·크로마·어택 → 지금 문제(target)를 판정하고 세션 기록에 넣음
// 화면(모듈)은 평가가 꺼져 있어도 prompt / end / expect 를 그냥 부르면 됨(꺼져 있으면 아무것도 안 함)
import { openMic, closeMic, listen, isMicOpen, micInfo, micHandle, listenerCount, micLevel } from "../audio/mic.js";
import { getAudioContext } from "../audio/context.js";
import { getSetting } from "../core/storage.js";
import { yin, nearestNote, chroma, dbToMag } from "./pitch-core.js";
import * as E from "./eval-core.js";

let on = false;
let cur = null;          // 진행 중 시도
let pendingTarget = null;
let sink = null;         // 기록 함수(세션)
let analyser = null, poll = null, offListen = null;
let held = null, cand = null, candN = 0, onsetSince = false;
let lastText = "";
let lastNote = null;
const subs = new Set();
const heardSubs = new Set();   // 들린 음(대상과 무관): 혼자 익히기 등
const recSubs = new Set();     // 판정 기록이 날 때
let grace = null;              // 순서 대상: 구간이 바뀐 직후 앞 구간의 늦은 음을 받아 주는 여유 { a, until, id }
let lastWrong = null;          // 순서 대상: 방금 틀림으로 센 음(다음 구간 첫 음을 미리 친 경우 옮겨 줌)
const now = () => { try { return getAudioContext().currentTime; } catch (_) { return performance.now() / 1000; } };

export const isOn = () => on;
export const lastFeedback = () => lastText;
export const heard = () => lastNote;
export function setSink(fn) { sink = fn; }
export function onChange(fn) { subs.add(fn); return () => subs.delete(fn); }
export function onHeard(fn) { heardSubs.add(fn); return () => heardSubs.delete(fn); }
export function onRecord(fn) { recSubs.add(fn); return () => recSubs.delete(fn); }
function emit(text, kind = "") { if (text != null) lastText = text; for (const f of subs) { try { f({ text: lastText, kind }); } catch (_) {} } }

function record(r) {
  if (sink) sink(r);
  for (const f of recSubs) { try { f(r); } catch (_) {} }
  const tm = r.timeMs != null ? ` · ${(r.timeMs / 1000).toFixed(1)}초` : r.meanMs != null ? ` · 오차 ${r.meanMs}ms` : "";
  const ms = r.mistakes && r.mistakes.length ? ` · 실수: ${r.mistakes.slice(0, 2).join(", ")}${r.mistakes.length > 2 ? " 외" : ""}` : "";
  emit(`${r.ok ? "통과" : "미통과"} · ${r.label} · 정확도 ${Math.round((r.score || 0) * 100)}%${tm}${ms}`, r.ok ? "ok" : "bad");
}

// ── 대상 ──
// 박 대상(timing·follow): 반주가 박을 미리 예약하므로 예약된 박은 공용 목록(sched)에 모아 두고,
// 시도를 마감할 때 그 시도 구간 [시작 − 50ms, 다음 시도 시작 − 50ms) 안의 박만 씀
const timed = c => c && (c.target.kind === "timing" || c.target.kind === "follow");
let sched = [];
let closeTimer = null;
function withExpected(c, until = Infinity) {
  if (!timed(c)) return c;
  const ex = sched.filter(e => e.t >= c.t0 - 0.05 && e.t < until);
  return { ...c, expected: ex };
}
function flushClosing() { if (closeTimer) { clearTimeout(closeTimer.id); const c = closeTimer.c; closeTimer = null; if (c && !c.reported) { const keep = cur; cur = withExpected(c, c.until); settle(); cur = keep; } } }
export function prompt(target) {
  pendingTarget = target;
  if (!on) return;
  flushClosing();
  const t = now();
  const before = lastText;
  let carry = null;
  settleGrace();
  if (cur && !cur.reported && cur.target.kind === "seq" && target.kind === "seq" && !cur.finished) {
    // 다음 구간 첫 음을 박보다 조금 먼저 친 경우: 앞 구간의 틀림에서 빼고 새 구간으로 넘김
    if (lastWrong && t - lastWrong.t < 0.25 && seqOk(target, 0, lastWrong.midi)) {
      carry = lastWrong;
      cur = { ...cur, wrong: cur.wrong.slice(0, -1), notes: cur.notes.slice(0, -1) };
    }
    // 앞 구간 끝 음이 조금 늦게 들어오는 몫은 0.3초 동안 받아 줌
    const id = setTimeout(settleGrace, 320);
    grace = { a: cur, until: t + 0.3, id };
  } else if (cur && !cur.reported) { cur = withExpected(cur, t - 0.05); settle(); }
  lastWrong = null;
  cur = { ...E.startAttempt(target, t), reported: false };
  if (carry) { const r = E.feedNote(cur, carry.midi, carry.t); cur = { ...r.a, reported: false }; }
  sched = sched.filter(e => e.t > t - 10);
  // 방금 앞 시도 결과를 냈으면 그 결과를 그대로 보여 줌
  if (lastText === before) emit(`평가 중 · ${target.label}`, "");
}
const mod12 = n => ((n % 12) + 12) % 12;
function seqOk(T, i, m) {
  if (!T.midis || i >= T.midis.length) return false;
  const list = (T.alts && T.alts[i]) || [T.midis[i]];
  return T.octaveFree ? list.some(x => mod12(x) === mod12(m)) : list.includes(m);
}
function settleGrace() {
  if (!grace) return;
  clearTimeout(grace.id);
  const g = grace; grace = null;
  if (g.a.reported) return;
  const keep = cur; cur = g.a; settle(); cur = keep;
}
export function end() {
  pendingTarget = null;
  settleGrace();
  if (!on || !cur || cur.reported) { cur = null; return; }
  if (timed(cur)) {
    // 마지막 박 뒤 어택·음 높이가 늦게 들어오는 몫을 기다렸다가 마감
    flushClosing();
    const c = { ...cur, until: now() + 0.05 };
    cur = null;
    closeTimer = { c, id: setTimeout(() => { closeTimer = null; const keep = cur; cur = withExpected(c, c.until); if (!c.reported) settle(); cur = keep; }, 400) };
    return;
  }
  settle();
  cur = null;
}
// 박 위치(타이밍 대상): t = 오디오 시각(없으면 지금)
export function expect(label = "", t = null, extra = {}) {
  if (!on) return;
  const tt = t ?? now();
  const last = sched[sched.length - 1];
  if (last && Math.abs(last.t - tt) < 0.03) return;   // 같은 순간에 여러 줄(핑거링·화음)은 어택 1번
  sched.push({ t: tt, label, ...extra });
}
// 따라 치기 중간 결과: [from, to) 시각의 기대음마다 { i, ok, why } (마디 끝 빨간 표시용, 기록 없음)
export function followPeek(from, to) {
  if (!on) return [];
  const a = cur && !cur.reported && cur.target.kind === "follow" ? cur : closeTimer && closeTimer.c && closeTimer.c.target.kind === "follow" ? closeTimer.c : null;
  if (!a) return [];
  const ex = sched.filter(e => e.t >= from && e.t < to);
  return E.followStatus(ex, a.notes, a.onsets, a.target.window || 0.12);
}
// 순서 대상에서 틀린 자리(기대한 음 번호)를 알려 줌: fn({ idx, midi, label })
const missSubs = new Set();
export function onMiss(fn) { missSubs.add(fn); return () => missSubs.delete(fn); }
// 안내 문구만 표시(판정 없음)
export function info(text) { if (on) emit(text, ""); }
// 모듈이 직접 판정한 결과(테크닉 등)
export function report(r) { if (on) record(r); }

function settle() {
  if (!cur) return;
  const r = E.finishAttempt(cur, now(), { minNotes: 3 });
  cur = { ...cur, reported: true };
  // 아무 소리도 없던 타이밍 대상(박 0개)은 기록하지 않음
  if ((r.kind === "timing" || r.kind === "follow") && !r.total) return;
  record(r);
}

function onNote(midi, t) {
  lastNote = { midi, name: E.noteName(midi), t };
  for (const f of heardSubs) { try { f(lastNote); } catch (_) {} }
  // 구간이 막 바뀐 직후: 앞 구간에서 기다리던 음이면 앞 구간으로
  if (grace && t <= grace.until && seqOk(grace.a.target, grace.a.idx, midi)) {
    const r = E.feedNote(grace.a, midi, t);
    grace.a = { ...r.a, reported: false };
    if (r.event === "ok") settleGrace();
    return;
  }
  if (closeTimer && closeTimer.c.target.kind === "follow") closeTimer.c = { ...E.feedNote(closeTimer.c, midi, t).a, reported: false };
  if (!cur || cur.reported) { emit(null); return; }
  const k = cur.target.kind;
  if (k === "follow") { cur = { ...E.feedNote(cur, midi, t).a, reported: false }; emit(`들린 음 ${E.noteName(midi)} · ${cur.target.label}`); return; }
  if (k !== "note" && k !== "set" && k !== "seq" && k !== "count") { emit(null); return; }
  const r = E.feedNote(cur, midi, t);
  cur = { ...r.a, reported: false };
  if (k === "seq" && r.event === "wrong") { lastWrong = { midi, t }; for (const f of missSubs) { try { f({ idx: cur.idx, midi, label: cur.target.label }); } catch (_) {} } }
  if (r.event === "ok" && (k === "note" || k === "seq" || k === "count")) {
    settle();
    // 반복 대상(릭 익히기 등): 다 친 뒤 같은 대상으로 다시 시작
    if (cur.target.repeat) cur = { ...E.startAttempt(cur.target, now()), reported: false };
    return;
  }
  if (r.event === "wrong") emit(`틀림 · ${E.noteName(midi)} · ${cur.target.label}`, "bad");
  else if (k === "count") emit(`${cur.hits}/${cur.target.need}음 · ${cur.target.label}`, "");
  else if (k === "seq" && r.event === "progress") emit(`${cur.idx}/${cur.target.midis.length}음 · ${cur.target.label}`, "");
  else if (k === "set") emit(`${cur.covered.length}/${new Set(cur.target.pcs.map(p => ((p % 12) + 12) % 12)).size}음 · 밖 ${cur.wrong.length} · ${cur.target.label}`, "");
  else emit(null);
}
function onChroma(ch, t, loud) {
  if (!cur || cur.reported || cur.target.kind !== "chord") return;
  const r = E.feedChroma(cur, ch, t, loud);
  cur = { ...r.a, reported: false };
  if (r.event === "ok") settle();
  else if (r.event === "wrong") emit(`다시 · ${cur.wrong[cur.wrong.length - 1]} · ${cur.target.label}`, "bad");
}
function onOnset(t) {
  onsetSince = true;
  if (closeTimer) closeTimer.c = { ...E.feedOnset(closeTimer.c, t - getSetting("tech.latency", 0.06)), reported: false };
  if (!cur || cur.reported || (cur.target.kind !== "timing" && cur.target.kind !== "follow")) return;
  const lat = getSetting("tech.latency", 0.06);
  cur = { ...E.feedOnset(cur, t - lat), reported: false };
}

// ── 마이크 ──
const micOpts = () => {
  const ratio = { low: 6, mid: 4, high: 2.8 }[getSetting("tech.sens", "mid")] || 4;
  return { floor: getSetting("tech.floor", 2e-6), ratio, deviceId: getSetting("audio.input", "") };
};
let attached = null, reopening = false;
// 마이크가 다시 열리면(입력 장치 변경·다른 화면이 닫고 엶) 분석기를 새 입력에 다시 연결
function attach() {
  const m = micHandle();
  if (!m) {
    if (!reopening) { reopening = true; openMic(micOpts()).catch(() => {}).finally(() => { reopening = false; }); }
    return false;
  }
  const ctx = getAudioContext();
  if (attached === m && analyser && analyser.context === ctx) return true;
  try { analyser && analyser.disconnect(); } catch (_) {}
  analyser = ctx.createAnalyser();
  analyser.fftSize = 4096;
  analyser.smoothingTimeConstant = 0;
  m.src.connect(analyser);
  if (offListen) offListen();
  offListen = listen({ onOnset });
  attached = m;
  return true;
}

let enabling = null;
export async function enable() {
  if (on) return true;
  if (enabling) return enabling;
  enabling = (async () => { try { return await doEnable(); } finally { enabling = null; } })();
  return enabling;
}
async function doEnable() {
  await openMic(micOpts());
  attach();
  const buf = new Float32Array(2048), fbuf = new Float32Array(2048);
  if (poll) clearInterval(poll);
  poll = setInterval(() => {
    if (window.__basslabEvalInject || !attach()) return;
    const ctx = getAudioContext();
    if (!ctx || analyser.context !== ctx) { attached = null; return; }
    analyser.getFloatTimeDomainData(buf);
    const r = yin(buf, ctx.sampleRate, { fmin: 38, fmax: 900 });   // 베이스: 개방 E(41Hz)까지
    const t = ctx.currentTime;
    const loud = r.rms > 0.004;
    if (cur && !cur.reported && cur.target.kind === "chord") {
      analyser.getFloatFrequencyData(fbuf);
      onChroma(chroma(dbToMag(fbuf), ctx.sampleRate, analyser.fftSize, { fmin: 38, fmax: 1200 }), t, loud);
    }
    if (!loud) { held = null; cand = null; candN = 0; return; }
    const nn = r.clarity > 0.82 ? nearestNote(r.freq) : null;
    if (!nn || nn.midi < 26 || nn.midi > 72) { cand = null; candN = 0; return; }
    if (cand === nn.midi) candN++; else { cand = nn.midi; candN = 1; }
    if (candN >= 2 && (held !== nn.midi || onsetSince)) { held = nn.midi; onsetSince = false; onNote(nn.midi, t - getSetting("tech.latency", 0.06)); }
  }, 25);
  on = true;
  if (pendingTarget) prompt(pendingTarget);
  emit(pendingTarget ? `평가 중 · ${pendingTarget.label}` : "평가 켜짐 · 문제가 나오면 판정 시작", "");
  return true;
}

export function disable({ keepMic = false } = {}) {
  flushClosing();
  settleGrace();
  if (cur && !cur.reported && on) { cur = withExpected(cur, Infinity); settle(); }
  sched = [];
  cur = null;
  on = false;
  if (poll) clearInterval(poll); poll = null;
  if (offListen) offListen(); offListen = null;
  try { analyser && analyser.disconnect(); } catch (_) {}
  analyser = null; attached = null; held = null; cand = null;
  // 다른 화면(테크닉 판정 등)이 마이크를 듣고 있으면 닫지 않음
  if (!keepMic && isMicOpen() && listenerCount() === 0) closeMic();
  emit("평가 꺼짐", "");
}

export const level = () => micLevel();
export const inputLabel = () => { const i = micInfo(); return i ? i.label || "기본 입력" : ""; };

// ── 테스트용: 마이크 없이 감지 결과를 넣음 ──
// window.__basslabEvalInject = true 로 실제 분석을 멈추고 아래 함수로 넣음
export const _test = {
  note: midi => onNote(midi, now()),
  chroma: ch => onChroma(ch, now(), true),
  onset: (t = null) => onOnset((t ?? now()) + getSetting("tech.latency", 0.06)),
  enableFake() { on = true; if (pendingTarget) prompt(pendingTarget); emit("평가 켜짐(테스트)"); },
  grace: () => settleGrace(),
  current: () => (cur ? withExpected(cur, Infinity) : null),
  flush: () => flushClosing()
};
if (typeof window !== "undefined") window.__basslabEval = _test;
