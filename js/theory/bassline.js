// 베이스 라인 엔진: "코드 근음 기준 도수"로 적은 라인을 키·진행에 맞춰 4현 지판 자리(줄-프렛)로 바꿈
// (화면과 무관한 순수 함수. 키를 바꾸면 같은 라인이 새 자리로 다시 만들어짐)
//
// 라인 형식: "도수:길이기법" 공백 구분, "|"는 마디 구분(읽기용)
//   도수: R b2 2 #2 b3 3 4 #4 b5 5 #5 b6 6 b7 7 8 b9 9 #9 10, 앞에 "_" = 한 옥타브 아래, "^" = 한 옥타브 위
//         "<" = 다음 음 반음 아래, ">" = 다음 음 반음 위, "<<" = 다음 음 온음 아래(접근음, 끝 음이면 첫 음 기준)
//         "x" = 고스트 노트(앞 음 자리를 뮤트), "-" = 쉼표
//   길이: w h q. q e. e s t(8분 셋잇단), 기법: h 해머온, p 풀오프, sl 슬라이드, ~ 비브라토, T 슬랩 엄지, P 슬랩 팝
// 진행: 마디마다 로마 숫자 코드(backing.js 형식), "/"는 한 마디를 반씩. 진행이 1개면 모든 마디에 같은 코드
// 운지: 왼손 한 자리 4프렛(1손가락 1프렛), 넓히기·자리 옮기기 감점, 같은 음은 같은 자리, 해머·풀·슬라이드는 같은 줄, 15프렛 안
//       슬랩 엄지(T)는 4·3번 줄, 팝(P)은 2·1번 줄을 우선

import { TUNING, LOWEST } from "./notes.js";
import { parseRoman, QUALITY } from "../audio/backing.js";

const mod = n => ((n % 12) + 12) % 12;
export const DUR = { w: 48, h: 24, "q.": 18, q: 12, "e.": 9, e: 6, s: 3, t: 4 };
const DEG = { R: 0, b2: 1, 2: 2, "#2": 3, b3: 3, 3: 4, 4: 5, "#4": 6, b5: 6, 5: 7, "#5": 8, b6: 8, 6: 9, b7: 10, 7: 11, 8: 12, b9: 13, 9: 14, "#9": 15, b10: 15, 10: 16 };
export const KEYS = { C: 0, "C#": 1, Db: 1, D: 2, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
const SHARP = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
const FLAT = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
const FLAT_KEYS = new Set([5, 10, 3, 8, 1, 6]);
const SUFFIX = { "": "", m: "m", "7": "7", maj7: "maj7", m7: "m7", "ø7": "m7♭5", "7♭9": "7(♭9)" };
export const keyName = pc => (FLAT_KEYS.has(mod(pc)) ? FLAT : SHARP)[mod(pc)];
export const chordLabel = (pc, q) => keyName(pc) + (SUFFIX[q] ?? q);
const MAXF = 15;

// 진행 → 코드 목록 [{ at(틱), root(키 기준 반음), quality, tok }]
export function parseProg(str, bars) {
  const toks = str.trim().split(/\s+/);
  const list = toks.length === 1 ? Array(bars).fill(toks[0]) : toks;
  const out = [];
  list.forEach((t, b) => t.split("/").forEach((h, i, a) => { const c = parseRoman(h); out.push({ at: b * 48 + i * (48 / a.length), root: c.root, quality: c.quality, tok: h, beats: 4 / a.length }); }));
  return out;
}
const chordAt = (chords, tick) => { let c = chords[0]; for (const x of chords) if (x.at <= tick) c = x; return c; };

// 손 자리(lo = 검지 프렛)에서 프렛 f를 누르는 감점. 못 누르면 null
function reach(lo, f) {
  if (f === 0) return lo <= 3 ? 0 : null;
  if (f >= lo && f <= lo + 3) return 0;
  if (f === lo + 4 || f === lo - 1) return 0.8;
  return null;
}

// spec: { line, prog, key("A" | "E," | pc 숫자), low(낮은 음역) }
// → { events:[{ at, dur, notes:[{s,f}], rest, ghost, thumb, pop, h, p, sl, vib, app }], ticks, bars, chords:[{ name, at, pc, quality }], key }
export function buildLine({ line, prog = "I", key = "A", low = null }) {
  const keyStr = typeof key === "number" ? null : String(key);
  const isLow = low ?? (keyStr ? keyStr.endsWith(",") : false);
  const keyPc = typeof key === "number" ? mod(key) : KEYS[keyStr.replace(",", "")];
  if (keyPc == null) throw new Error(`키 해석 불가: ${key}`);
  const toks = line.replace(/\|/g, " ").split(/\s+/).filter(Boolean);
  let t = 0;
  const evs = toks.map(tok => {
    const i = tok.lastIndexOf(":");
    const p = tok.slice(0, i), spec = tok.slice(i + 1);
    const m = /^(w|h|q\.|q|e\.|e|s|t)(.*)$/.exec(spec);
    if (!m) throw new Error(`길이 해석 불가: ${tok}`);
    if (!/^(h|p|sl|~|T|P)*$/.test(m[2])) throw new Error(`기법 해석 불가: ${tok}`);
    const e = { p, dur: DUR[m[1]], tech: m[2], at: t };
    t += e.dur;
    return e;
  });
  if (t % 48) throw new Error(`길이 ${t}틱(마디 단위 아님)`);
  const bars = t / 48;
  const chords = parseProg(prog, bars);
  // 코드 근음 음높이: 첫 코드는 정한 음역(기본 F1~E2, 낮은 음역 E1~D♯2), 다음 코드는 앞 근음과 가까운 옥타브(28~45)
  const base = isLow ? 28 : 29;
  let prev = null;
  for (const c of chords) {
    const pc = mod(keyPc + c.root);
    let m;
    if (prev == null) m = base + mod(pc - mod(base));
    else { m = prev + mod(pc - prev); if (m - prev > 6) m -= 12; while (m < 28) m += 12; while (m > 45) m -= 12; }
    c.midi = m; c.pc = pc; prev = m;
  }
  const isApp = p => p === "<" || p === ">" || p === "<<";
  for (const e of evs) {
    if (e.p === "-" || e.p === "x" || isApp(e.p)) continue;
    const m = /^([_^]*)(.+)$/.exec(e.p);
    const deg = DEG[m[2]];
    if (deg == null) throw new Error(`도수 해석 불가: ${e.p}`);
    const oct = [...m[1]].reduce((a, ch) => a + (ch === "_" ? -12 : 12), 0);
    const c = chordAt(chords, e.at);
    e.midi = c.midi + deg + oct;
    if (e.midi < 28) e.midi += 12;
  }
  const real = evs.filter(e => e.midi != null);
  if (!real.length) throw new Error("음이 없음");
  for (let i = evs.length - 1; i >= 0; i--) {
    const e = evs[i];
    if (!isApp(e.p)) continue;
    let tgt = null;
    for (let j = i + 1; j < evs.length; j++) if (evs[j].midi != null && !isApp(evs[j].p)) { tgt = evs[j].midi; break; }
    if (tgt == null) tgt = real[0].midi;
    e.midi = tgt + (e.p === "<" ? -1 : e.p === ">" ? 1 : -2);
    if (e.midi < 28) e.midi = tgt + (e.p === "<<" ? 2 : 1);
    e.app = true;
  }
  for (let i = 0; i < evs.length; i++) if (evs[i].p === "x") {
    let j = i - 1; while (j >= 0 && evs[j].midi == null) j--;
    if (j < 0) { j = i + 1; while (evs[j].midi == null) j++; }
    evs[i].ghostOf = j;
  }
  const pos = finger(evs);
  const events = evs.map((e, i) => {
    const base = { at: e.at, dur: e.dur, bend: 0, rel: false, h: /h/.test(e.tech), p: /p/.test(e.tech), sl: /sl/.test(e.tech), vib: /~/.test(e.tech), chrom: false, grace: 0, thumb: /T/.test(e.tech), pop: /P/.test(e.tech) };
    if (e.p === "-") return { ...base, rest: true, notes: [] };
    const ps = pos[i];
    return { ...base, rest: false, ghost: e.ghostOf != null, app: !!e.app, notes: [{ s: ps.s, f: ps.f }] };
  });
  return {
    events, ticks: t, bars, key: keyPc,
    chords: chords.map(c => ({ name: chordLabel(c.pc, c.quality), at: c.at, pc: c.pc, quality: c.quality, beats: c.beats, tok: c.tok }))
  };
}

// 운지 DP: 상태 = (줄, 프렛, 손 자리 lo)
function finger(evs) {
  const idx = evs.map((e, i) => i).filter(i => evs[i].midi != null || evs[i].ghostOf != null);
  let layer = new Map();
  const first = evs[idx[0]];
  const pref = (e, s) => (/T/.test(e.tech) ? (s === 1 ? 8 : s === 2 ? 1.5 : 0) : 0) + (/P/.test(e.tech) ? (s === 4 ? 8 : s === 3 ? 3 : 0) : 0);
  for (let s = 1; s <= LOWEST; s++) {
    const f = first.midi - TUNING[s - 1];
    if (f < 0 || f > MAXF) continue;
    for (let lo = Math.max(1, f - 4); lo <= Math.max(1, f + 1); lo++) {
      const r = reach(lo, f); if (r == null) continue;
      layer.set(`${s}|${f}|${lo}`, { s, f, lo, cost: r + f * 0.04 + (s <= 2 ? 0.6 : 0) + pref(first, s), prev: null, i: idx[0] });
    }
  }
  for (let k = 1; k < idx.length; k++) {
    const e = evs[idx[k]];
    const next = new Map();
    for (const p of layer.values()) {
      const cands = [];
      if (e.ghostOf != null) cands.push({ s: p.s, f: p.f, forced: true });
      else for (let s = 1; s <= LOWEST; s++) { const f = e.midi - TUNING[s - 1]; if (f >= 0 && f <= MAXF) cands.push({ s, f }); }
      const pm = TUNING[p.s - 1] + p.f;
      for (const c of cands) {
        const legato = /h|p|sl/.test(e.tech);
        if (legato && c.s !== p.s) continue;
        if (/h/.test(e.tech) && c.f <= p.f) continue;
        if (/p/.test(e.tech) && c.f >= p.f) continue;
        const samePitch = !c.forced && e.midi === pm;
        const base = p.cost + Math.abs(c.s - p.s) * 0.12 + (samePitch && (c.s !== p.s || c.f !== p.f) ? 3 : 0) + c.f * 0.01 + pref(e, c.s);
        const tryLo = (lo, extra) => {
          const r = reach(lo, c.f); if (r == null) return;
          const st = { s: c.s, f: c.f, lo, cost: base + r + extra, prev: p, i: idx[k] };
          const key = `${c.s}|${c.f}|${lo}`;
          if (!next.has(key) || next.get(key).cost > st.cost) next.set(key, st);
        };
        tryLo(p.lo, 0);
        if (c.f > 0) for (let lo = Math.max(1, c.f - 3); lo <= c.f; lo++) if (lo !== p.lo) tryLo(lo, (/sl/.test(e.tech) ? 0.5 : 2.5) + Math.abs(lo - p.lo) * 0.3);
      }
    }
    if (!next.size) throw new Error(`운지 불가 (${k}번째 음)`);
    layer = next;
  }
  let best = null;
  for (const st of layer.values()) if (!best || st.cost < best.cost) best = st;
  const pos = {};
  for (let x = best; x; x = x.prev) pos[x.i] = { s: x.s, f: x.f };
  return pos;
}

// 진행 위 코드톤 라인(BASSLINE): 패턴(박마다 도수)과 진행으로 라인 문자열을 만듦
// pattern: 4박 배열. "R" "3" "5" "7" "8" "app"(다음 코드 근음으로 반음 접근) "-"(쉼)
// 3·7은 코드 종류에 맞게(마이너 ♭3, 도미넌트 ♭7). 7이 없는 코드는 8
export function patternLine(prog, pattern, bars, { half = false, eighth = false } = {}) {
  const chords = parseProg(prog, bars);
  const out = [];
  for (let b = 0; b < bars; b++) {
    if (half || eighth) {
      const c0 = chordAt(chords, b * 48), c2 = chordAt(chords, b * 48 + 24);
      if (half) out.push("R:h", c2 !== c0 ? "R:h" : "R:h");
      else for (let k = 0; k < 8; k++) out.push("R:e");
      if (b < bars - 1) out.push("|");
      continue;
    }
    for (let k = 0; k < 4; k++) {
      const c = chordAt(chords, b * 48 + k * 12);
      const iv = QUALITY[c.quality] || [0, 4, 7];
      const pt = Array.isArray(pattern[0]) ? pattern[b % pattern.length] : pattern;
      const d = pt[k % pt.length];
      let deg;
      if (d === "-") deg = "-";
      else if (d === "app") deg = "<";
      else if (d === "3") deg = iv[1] === 3 ? "b3" : "3";
      else if (d === "5") deg = iv[2] === 6 ? "b5" : "5";
      else if (d === "7") deg = iv.length >= 4 ? (iv[3] === 10 ? "b7" : iv[3] === 11 ? "7" : "6") : "8";
      else deg = d;
      out.push(`${deg}:q`);
    }
    if (b < bars - 1) out.push("|");
  }
  return out.join(" ");
}
