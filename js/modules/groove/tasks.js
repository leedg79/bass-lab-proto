// BASS LAB 과제 → 연습 화면(모듈/과제 키)
import * as G from "./groove-core.js";
import { makeLineTask } from "./line-view.js";
import { makeJamTask } from "./jam-task.js";
import { BeatPlacement } from "./beat-view.js";

const pool = (mod, level = null, only = null) => s0 => {
  const lvl = level || s0.level;
  const t = (s0.topics || []).length ? s0.topics : only || [];
  return G.drillsFor(mod, lvl, t);
};
const progPool = task => s0 => {
  const ids = G.LEVEL_PROGS[s0.level] || [];
  const progs = (s0.topics || []).filter(x => ids.includes(x));
  const pats = G.TASK_PATTERNS[task === "chord-root" ? "progression" : task];
  return (progs.length ? progs : ids).flatMap(p => pats.map((pt, i) => G.progDrill(p, pt, i + 1)));
};
const ALL = ["along", "alone", "judge"];

export const BASS_CONTENT = {
  "rhythm/rhythm-loop": makeLineTask({ id: "rhythm-loop", mod: "rhythm", pool: pool("rhythm"), modes: ALL }),
  "rhythm/metronome-challenge": makeLineTask({ id: "metro", mod: "rhythm", pool: pool("rhythm"), modes: ["judge", "alone"], defMode: "judge" }),
  "rhythm/rhythm-reading": makeLineTask({ id: "reading", mod: "rhythm", pool: pool("rhythm"), modes: ["alone", "judge"], reading: true }),
  "rhythm/beat-placement": BeatPlacement,
  "rhythm/rest-sustain": makeLineTask({ id: "rest-sustain", mod: "rhythm", pool: pool("rhythm", null, ["rest", "sustain", "tie"]), modes: ALL }),
  "groove/groove-practice": makeLineTask({ id: "groove", mod: "groove", pool: pool("groove"), modes: ALL }),
  "groove/groove-variation": makeLineTask({ id: "variation", mod: "groove", pool: pool("groove"), modes: ALL, variation: true }),
  "groove/with-drums": makeLineTask({ id: "drums", mod: "groove", pool: pool("groove"), modes: ALL, drumsOnly: true }),
  "groove/ghost-note": makeLineTask({ id: "ghost", mod: "groove", pool: pool("groove", "ghost"), modes: ALL }),
  "groove/muting": makeLineTask({ id: "muting", mod: "groove", pool: pool("groove", "muting"), modes: ALL }),
  "groove/finger-pick": makeLineTask({ id: "finger", mod: "groove", pool: pool("groove", "finger"), modes: ALL }),
  "groove/my-lines": makeLineTask({ id: "mine-groove", mod: "groove", mine: true, modes: ALL }),
  "bassline/chord-root": makeLineTask({ id: "chord-root", mod: "bassline", pool: progPool("chord-root"), modes: ALL }),
  "bassline/progression": makeLineTask({ id: "progression", mod: "bassline", pool: progPool("progression"), modes: ALL }),
  "bassline/root-fifth": makeLineTask({ id: "root-fifth", mod: "bassline", pool: progPool("root-fifth"), modes: ALL }),
  "bassline/octave-line": makeLineTask({ id: "octave-line", mod: "bassline", pool: progPool("octave-line"), modes: ALL }),
  "bassline/chord-tones": makeLineTask({ id: "chord-tones", mod: "bassline", pool: progPool("chord-tones"), modes: ALL }),
  "bassline/approach": makeLineTask({ id: "approach", mod: "bassline", pool: progPool("approach"), modes: ALL }),
  "bassline/walking": makeLineTask({ id: "walking", mod: "bassline", pool: pool("bassline", "walk"), modes: ALL }),
  "bassline/builder": makeJamTask("builder"),
  "bassline/jam": makeJamTask("jam"),
  "bassline/my-lines": makeLineTask({ id: "mine-bassline", mod: "bassline", mine: true, modes: ALL }),
  "slap/slap-drill": makeLineTask({ id: "slap", mod: "slap", pool: pool("slap"), modes: ["judge", "along", "alone"], defMode: "judge" }),
  "slap/my-lines": makeLineTask({ id: "mine-slap", mod: "slap", mine: true, modes: ["judge", "along", "alone"], defMode: "judge" })
};
