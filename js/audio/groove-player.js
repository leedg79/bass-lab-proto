// RHYTHM·GROOVE·BASSLINE·SLAP 재생기: 준비 박 → 클릭·반주(드럼·코드)·시범 베이스를 박 스케줄러로 예약
// plan(groove-core runPlan 결과) 한 바퀴 = plan.bars 마디. loop면 멈출 때까지 반복
// 판정할 때는 시범 베이스 없이(silent). 반주 드럼·코드는 그대로
import { unlockAudio, getAudioContext, onAudioReset, onAudioRelease } from "./context.js";
import { BeatScheduler } from "./scheduler.js";
import { loadInstrument, playNote, strum, masterOut } from "./sampler.js";
import { drum } from "./drums.js";
import { swingBeat } from "./backing.js";
import { TUNING } from "../theory/notes.js";

let sched = null, bus = null, timers = [];
const LEVELS = { click: 0.9, drums: 0.75, comp: 0.5, bass: 0.85 };

export function stopGroove() {
  if (sched) sched.stop(); sched = null;
  timers.forEach(clearTimeout); timers = [];
  if (bus) { try { bus.gain.setTargetAtTime(0, bus.context.currentTime, 0.01); const b = bus; setTimeout(() => { try { b.disconnect(); } catch (_) {} }, 120); } catch (_) {} bus = null; }
}
onAudioReset(() => stopGroove());
onAudioRelease(() => stopGroove());
export const isGrooveRunning = () => !!sched;

const later = (ctx, t, fn) => timers.push(setTimeout(fn, Math.max(0, (t - ctx.currentTime) * 1000)));
const feel = (beat, f) => (f === "shuffle" || f === "swing" ? swingBeat(beat, "shuffle") : beat);

// opts: { countIn, loop, silent(시범 베이스 끔), comp(코드 반주), drums(반주 드럼), demoGain,
//         onBeat(b, time) 준비 박은 음수, onNote(e, time, loop) 판정할 음 예약 시각, onEnd(), onLoop(loop) }
// 반환: { start(첫 박 시각), beats(한 바퀴 박 수), end(loop 아니면 끝 시각) }
export async function playGroove(plan, bpm, opts = {}) {
  stopGroove();
  const { countIn = 4, loop = false, silent = false, comp = true, drums = true, demoGain = LEVELS.bass } = opts;
  await unlockAudio();
  const loads = [];
  if (!silent) loads.push(loadInstrument("bass"));
  if (comp && plan.backing.some(e => e.part === "comp")) loads.push(loadInstrument("acoustic"));
  await Promise.all(loads);
  const ctx = getAudioContext();
  bus = ctx.createGain(); bus.gain.value = 1; bus.connect(masterOut(ctx));
  const out = bus;
  const beats = plan.line.ticks / 12;
  const f = plan.line.feel;
  // 박별로 미리 묶음
  const byBeat = Array.from({ length: Math.ceil(beats) }, () => ({ clicks: [], back: [], notes: [] }));
  const slot = b => byBeat[Math.min(byBeat.length - 1, Math.max(0, Math.floor(b + 1e-9)))];
  for (const c of plan.clicks) slot(c.beat).clicks.push(c);
  for (const e of plan.backing) if ((e.part === "drums" && drums) || (e.part === "comp" && comp)) slot(e.beat).back.push(e);
  for (const e of plan.line.events) if (!e.rest) slot(e.at / 12).notes.push(e);
  const s = new BeatScheduler(ctx);
  sched = s;
  s.setBpm(bpm);
  const t0 = ctx.currentTime + 0.25;
  let startTime = t0 + countIn * (60 / bpm);
  s.onBeat = (time, idx) => {
    if (sched !== s) return;
    const spb = 60 / s.bpm;
    if (idx < countIn) {
      drum("click", time, idx === 0 ? 1 : 0.7, out);
      later(ctx, time, () => opts.onBeat && opts.onBeat(idx - countIn, time));
      if (idx === countIn - 1) startTime = time + spb;
      return;
    }
    const b = idx - countIn, lp = Math.floor(b / beats), inLoop = b - lp * beats;
    if (!loop && lp >= 1) {
      if (inLoop === 0) { later(ctx, time, () => { if (sched === s) { stopGroove(); opts.onEnd && opts.onEnd(); } }); }
      return;
    }
    if (inLoop === 0 && lp > 0) later(ctx, time, () => opts.onLoop && opts.onLoop(lp));
    later(ctx, time, () => opts.onBeat && opts.onBeat(b, time));
    const g = byBeat[inLoop]; if (!g) return;
    for (const c of g.clicks) drum("click", time + (c.beat - inLoop) * spb, c.vel * LEVELS.click, out);
    for (const e of g.back) {
      const t = time + (e.at - inLoop) * spb;
      if (e.part === "drums") drum(e.kind, t, e.vel * LEVELS.drums, out);
      else strum("acoustic", e.midis, t, e.dur * spb, { gain: e.vel * LEVELS.comp, up: e.up, spread: e.mute ? 0.004 : 0.014, out });
    }
    for (const e of g.notes) {
      const t = time + (feel(e.at / 12, f) - inLoop) * spb;
      const end = time + (feel((e.at + e.dur) / 12, f) - inLoop) * spb;
      if (opts.onNote) opts.onNote(e, t, lp);
      if (silent) continue;
      for (const n of e.notes) {
        const midi = TUNING[n.s - 1] + n.f;
        if (e.ghost) playNote("bass", midi, t, 0.05, { gain: demoGain * 0.35, out });
        else playNote("bass", midi, t, Math.max(0.06, (end - t) * 0.92), { gain: demoGain * (e.pop ? 1.05 : 1), out });
      }
    }
  };
  s.start(t0);
  const spb = 60 / bpm;
  return { start: startTime, beats, end: loop ? null : t0 + (countIn + beats) * spb };
}
export function setGrooveBpm(bpm) { if (sched) sched.setBpm(bpm); }
