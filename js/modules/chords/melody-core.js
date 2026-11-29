// 코드 멜로디(C7, v2.12.0 새로 만듦, 순수 함수)
// 저작권이 끝난 멜로디만, 가사 없음. 같은 곡을 3레벨로 편곡
//  레벨 1 트라이어드: 메이저·마이너 3화음 + 멜로디
//  레벨 2 경과 코드: 7th 코드, 부속 도미넌트(A7→Dm7), ii–V로 사이를 채움
//  레벨 3 텐션: maj9·m9·9·13 등 텐션 코드
// 규칙: 코드는 4분음표 이상 길이의 멜로디 음에서만 바뀜(8·16분음표는 멜로디 음만 더함)
//       코드가 바뀌는 음은 멜로디가 맨 윗음인 운지(폭 4프렛 안, 손가락 4개, 맨 위 음 = 멜로디)
// 곡은 C장조 기준(MIDI, 실제 음높이 C4 = 60), 4분음표 = 12틱, 4/4박

import { isPlayable } from "../../theory/voicings.js";
import { TUNING } from "../../theory/notes.js";

const mod = n => ((n % 12) + 12) % 12;
const D = { w: 48, h: 24, "q.": 18, q: 12, e: 6 };
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
// "E4:q" → [64, 12]
const parse = s => s.split(" ").map(t => { const [p, d] = t.split(":"); const m = /^([A-G])(#?)(\d)$/.exec(p); return [12 * (Number(m[3]) + 1) + NOTE[m[1]] + (m[2] ? 1 : 0), D[d]]; });

// 코드 종류: 구성음(근음 기준 반음), 필수음(3음·7음)
export const CHORD = {
  "": [0, 4, 7], m: [0, 3, 7], "7": [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], m7b5: [0, 3, 6, 10],
  "9": [0, 4, 7, 10, 14], maj9: [0, 4, 7, 11, 14], m9: [0, 3, 7, 10, 14], "13": [0, 4, 7, 10, 14, 21]
};
export function parseChord(name) {
  const m = /^([A-G])([#b]?)(.*)$/.exec(name);
  const root = mod(NOTE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0));
  const type = m[3];
  if (!CHORD[type]) throw new Error(`코드 종류 모름: ${name}`);
  return { root, type };
}

export const LEVELS = [[1, "레벨 1 트라이어드"], [2, "레벨 2 경과 코드"], [3, "레벨 3 텐션"]];

// 레벨마다 "코드@틱"(C장조)
export const TUNES = {
  twinkle: {
    name: "반짝반짝 작은 별 (프랑스 민요)",
    melody: "C4:q C4:q G4:q G4:q A4:q A4:q G4:h F4:q F4:q E4:q E4:q D4:q D4:q C4:h G4:q G4:q F4:q F4:q E4:q E4:q D4:h G4:q G4:q F4:q F4:q E4:q E4:q D4:h C4:q C4:q G4:q G4:q A4:q A4:q G4:h F4:q F4:q E4:q E4:q D4:q D4:q C4:h",
    levels: {
      1: "C@0 F@48 C@72 F@96 C@120 G@144 C@168 C@192 F@216 C@240 G@264 C@288 F@312 C@336 G@360 C@384 F@432 C@456 F@480 C@504 G@528 C@552",
      2: "C@0 C7@24 F@48 C@72 Dm7@96 Am7@120 Dm7@144 G7@156 C@168 C@192 Am7@204 Dm7@216 G7@228 Em7@240 A7@252 G7@264 C@288 Am7@300 Dm7@312 G7@324 Em7@336 A7@348 G7@360 C@384 C7@408 F@432 C@456 F@480 Fm@492 C@504 A7@516 Dm7@528 G7@540 C@552",
      3: "Cmaj7@0 C9@24 Fmaj7@48 Cmaj9@72 Dm9@96 Am9@120 Dm9@144 G13@156 Cmaj7@168 Cmaj9@192 Am9@204 Dm9@216 G9@228 Em7@240 A9@252 G13@264 Cmaj9@288 Am9@300 Dm9@312 G9@324 Em7@336 A9@348 G13@360 Cmaj7@384 C9@408 Fmaj7@432 F#m7b5@444 Cmaj9@456 Fmaj7@480 Fm7@492 Em7@504 A9@516 Dm9@528 G13@540 Cmaj9@552"
    }
  },
  airplane: {
    name: "떴다 떴다 비행기 (미국 민요 Mary Had a Little Lamb)",
    melody: "E4:q D4:q C4:q D4:q E4:q E4:q E4:h D4:q D4:q D4:h E4:q G4:q G4:h E4:q D4:q C4:q D4:q E4:q E4:q E4:q E4:q D4:q D4:q E4:q D4:q C4:w",
    levels: {
      1: "C@0 C@48 G@96 C@144 C@192 C@240 G@288 C@312 G@324 C@336",
      2: "C@0 G7@12 C@24 G7@36 C@48 A7@72 Dm7@96 G7@120 C@144 Em7@156 C7@168 Fmaj7@192 G7@204 Am7@216 D7@228 C@240 A7@264 Dm7@288 G7@300 C@312 G7@324 C@336",
      3: "Cmaj9@0 G13@12 Cmaj7@24 G13@36 Cmaj9@48 A9@72 Dm9@96 G13@120 Cmaj9@144 Em7@156 C9@168 Fmaj9@192 G13@204 Am9@216 D9@228 Cmaj9@240 A9@264 Dm9@288 G13@300 Cmaj9@312 G13@324 Cmaj9@336"
    }
  },
  "ode-to-joy": {
    name: "환희의 송가 (베토벤)",
    melody: "E4:q E4:q F4:q G4:q G4:q F4:q E4:q D4:q C4:q C4:q D4:q E4:q E4:q. D4:e D4:h E4:q E4:q F4:q G4:q G4:q F4:q E4:q D4:q C4:q C4:q D4:q E4:q D4:q. C4:e C4:h",
    levels: {
      1: "C@0 G@48 C@72 G@84 C@96 C@144 G@168 C@192 G@240 C@264 G@276 C@288 G@336 C@360",
      2: "C@0 Am7@12 Dm7@24 G7@36 Em7@48 Dm7@60 C@72 G7@84 Am7@96 F@108 G7@120 C@132 Am7@144 G7@168 C@192 A7@204 Dm7@216 G7@228 Em7@240 Dm7@252 C@264 G7@276 Am7@288 F@300 G7@312 C@324 G7@336 C@360",
      3: "Cmaj9@0 Am9@12 Dm9@24 G13@36 Em7@48 Dm9@60 Cmaj9@72 G13@84 Am9@96 Fmaj9@108 G13@120 Cmaj9@132 Am9@144 G13@168 Cmaj9@192 A9@204 Dm9@216 G13@228 Em7@240 Dm9@252 Cmaj9@264 G13@276 Am9@288 Fmaj9@300 G13@312 Cmaj9@324 G13@336 Cmaj9@360"
    }
  },
  "jingle-bells": {
    name: "징글벨 후렴 (피어폰트)",
    melody: "E4:q E4:q E4:h E4:q E4:q E4:h E4:q G4:q C4:q. D4:e E4:w F4:q F4:q F4:q. F4:e F4:q E4:q E4:q E4:e E4:e E4:q D4:q D4:q E4:q D4:h G4:h",
    levels: {
      1: "C@0 C@48 C@96 C@144 F@192 F@240 C@252 C@288 G@300 C@324 G@336",
      2: "C@0 C7@24 Fmaj7@48 C@72 C@96 Em7@108 Am7@120 C@144 F@192 Fm@204 Dm7@216 F@240 C@252 A7@264 D7@300 G7@312 C@324 D7@336 G7@360",
      3: "Cmaj7@0 C9@24 Fmaj9@48 Cmaj9@72 Cmaj9@96 Em7@108 Am9@120 Cmaj9@144 Fmaj9@192 Fm9@204 Dm9@216 Fmaj9@240 Cmaj9@252 A9@264 D9@300 G13@312 Cmaj9@324 D9@336 G13@360"
    }
  }
};

export const KEYS = [[0, "C"], [7, "G"], [2, "D"], [9, "A"], [5, "F"]];
const KEY_NAMES = ["C", "D♭", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
const TYPE_LABEL = { "": "", m: "m", "7": "7", maj7: "maj7", m7: "m7", m7b5: "m7♭5", "9": "9", maj9: "maj9", m9: "m9", "13": "13" };

export function tuneData(id, key = 0, level = 1) {
  const t = TUNES[id];
  const mel = parse(t.melody);
  const lv = t.levels[level] ? level : 1;
  const chords = t.levels[lv].split(" ").map(x => {
    const [n, at] = x.split("@");
    const c = parseChord(n);
    const root = mod(c.root + key);
    return { at: Number(at), root, type: c.type, name: KEY_NAMES[root] + TYPE_LABEL[c.type] };
  });
  // 멜로디 음역: 가장 높은 음이 1번 줄 15프렛(G5) 안에서 되도록 높게(맨 위 음 아래로 코드 2~3음이 들어갈 자리)
  let shift = key > 6 ? key - 12 : key;
  const hi = Math.max(...mel.map(m => m[0]));
  while (hi + shift + 12 <= 79) shift += 12;
  while (hi + shift > 79) shift -= 12;
  let at = 0;
  const notes = mel.map(([m, d]) => { const n = { midi: m + shift, at, dur: d }; at += d; return n; });
  return { id, name: t.name, key, level: lv, notes, chords, ticks: at };
}

// 멜로디 음 아래로 코드음을 쌓은 운지(맨 위 = 멜로디)
// level 1: 근음·3음 필수 / 2: 3음·7음 필수(있으면), 근음 권장 / 3: 3음·7음 필수, 근음 생략 가능
export function voiceUnder(midi, chord, level = 1, hand = 5) {
  const iv = CHORD[chord.type];
  const pcs = iv.map(x => mod(chord.root + x));
  const third = mod(chord.root + iv[1]);
  const seventh = iv.length >= 4 ? mod(chord.root + iv[3]) : null;
  const need = [third];
  if (level === 1) need.push(chord.root);
  if (level >= 2 && seventh != null && chord.type !== "13") need.push(seventh);
  if (chord.type === "13") need.push(mod(chord.root + 10));
  let best = null;
  for (let ts = 1; ts <= 3; ts++) {
    const tf = midi - TUNING[ts - 1];
    if (tf < 0 || tf > 15) continue;
    const lower = [];
    for (let s = ts + 1; s <= 6; s++) lower.push(s);
    // 아래 줄에서 2~3줄 고르기
    const combos = [];
    const pick = (i, acc) => { if (acc.length >= 2) combos.push(acc); if (acc.length === 3) return; for (let k = i; k < lower.length; k++) pick(k + 1, [...acc, lower[k]]); };
    pick(0, []);
    for (const strs of combos) {
      const opts = strs.map(s => {
        const out = [];
        for (let f = 0; f <= 15; f++) {
          const m = TUNING[s - 1] + f;
          if (m >= midi || !pcs.includes(mod(m))) continue;
          if (f > 0 && Math.abs(f - tf) > 3 && tf > 0) continue;
          out.push({ s, f, midi: m });
        }
        return out;
      });
      if (opts.some(o => !o.length)) continue;
      const walk = (i, acc) => {
        if (i === opts.length) {
          const notes = [{ s: ts, f: tf, midi }, ...acc];
          const frets = [null, null, null, null, null, null];
          for (const n of notes) frets[n.s - 1] = n.f;
          if (!isPlayable(frets)) return;
          const have = new Set(notes.map(n => mod(n.midi)));
          if (need.some(p => !have.has(p))) return;
          // 아래로 갈수록 낮은 음(줄 순서대로 음높이가 내려가야 손으로 잡기 자연스러움)
          const srt = [...notes].sort((a, b) => a.s - b.s);
          for (let k = 1; k < srt.length; k++) if (srt[k].midi >= srt[k - 1].midi) return;
          const bass = srt[srt.length - 1];
          const fr = notes.filter(n => n.f > 0).map(n => n.f);
          const cen = fr.length ? (Math.min(...fr) + Math.max(...fr)) / 2 : 1.5;
          const dup = notes.length - have.size;
          const gaps = srt[srt.length - 1].s - srt[0].s - (srt.length - 1);
          let sc = Math.abs(cen - hand) * 0.45 + (ts - 1) * 0.35 + dup * 0.6 + gaps * 0.5 + (notes.length < 4 ? 0.3 : 0);
          if (mod(bass.midi) !== chord.root) sc += level === 1 ? 2.5 : level === 2 ? 1.2 : 0.2;
          if (level === 3 && iv.length >= 5 && !have.has(mod(chord.root + iv[4]))) sc += 0.6;   // 텐션음이 들어가면 좋음
          if (!best || sc < best.sc) best = { sc, notes: srt };
          return;
        }
        for (const n of opts[i]) walk(i + 1, [...acc, n]);
      };
      walk(0, []);
    }
  }
  return best ? best.notes.map(n => ({ s: n.s, f: n.f, midi: n.midi })) : null;
}

const posOf = midi => { const out = []; for (let s = 1; s <= 6; s++) { const f = midi - TUNING[s - 1]; if (f >= 0 && f <= 15) out.push({ s, f }); } return out; };

// 운지 배치: 코드가 바뀌는 음, 또는 마디 첫 박·셋째 박의 4분음표 이상 음은 코드와 함께, 나머지는 멜로디만
export function arrange(data) {
  let hand = 5;
  const events = [];
  const chordAt = t => { let c = null; for (const x of data.chords) if (x.at <= t) c = x; return c; };
  const onsets = new Set(data.chords.map(c => c.at));
  for (const n of data.notes) {
    const c = chordAt(n.at);
    // 코드가 바뀌는 음은 항상, 마디 1·3박의 4분음표 이상 음은 멜로디가 코드음일 때만 다시 화음으로
    const harmonize = c && n.dur >= 12 && (onsets.has(n.at) || (n.at % 24 === 0 && CHORD[c.type].some(x => mod(c.root + x) === mod(n.midi))));
    let ev = null;
    if (harmonize) {
      const v = voiceUnder(n.midi, c, data.level || 1, hand);
      if (v) {
        const fr = v.filter(x => x.f > 0).map(x => x.f);
        if (fr.length) hand = (Math.min(...fr) + Math.max(...fr)) / 2;
        ev = { at: n.at, dur: n.dur, notes: v.map(x => ({ s: x.s, f: x.f })), chord: c.name, voiced: true };
      }
    }
    if (!ev) {
      const p = posOf(n.midi).filter(x => x.s <= 3).sort((a, b) => Math.abs(a.f - hand) - Math.abs(b.f - hand))[0] || posOf(n.midi)[0];
      ev = { at: n.at, dur: n.dur, notes: [p], chord: harmonize ? c.name : null, voiced: false };
    }
    events.push(ev);
  }
  return { ...data, events: events.map(e => ({ ...e, rest: false, bend: 0 })), chordMarks: data.chords.map(c => ({ at: c.at, name: c.name })) };
}
