// C5 보이싱 선택(v2.12.0, 순수 함수): 같은 진행을 여러 보이싱으로
//  바꿔 치기   : 보이싱 묶음(바레·트라이어드·셸·Drop 2·텐션)마다 진행 전체 운지(앞 코드와 가까운 것)
//  포지션 고정 : 정한 프렛 구간 안에서만 진행 전체 운지
//  맨 위 음 이어가기: 맨 위 음이 가장 조금 움직이도록 진행 전체 운지(동적 계획)
//  상황 카드   : 연주 상황 → 알맞은 보이싱 묶음과 이유
import { PROGRESSIONS, parseRoman, chordName } from "../../audio/backing.js";
import { closeTriads, dropVoicings, shellVoicings, barreVoicings, tensionVoicings, openVoicingsOf, spreadTriads, powerVoicings, isPlayable } from "../../theory/voicings.js";

const mod = n => ((n % 12) + 12) % 12;
// 진행 코드 종류 → 운지 엔진 코드 종류
const TYPE = { "": "maj", m: "m", "7": "7", maj7: "maj7", m7: "m7", "ø7": "m7b5", "7♭9": "7" };
const TRIAD = { maj: "maj", m: "m", "7": "maj", maj7: "maj", m7: "m", m7b5: "dim" };
const SEVENTH = { maj: "maj7", m: "m7", "7": "7", maj7: "maj7", m7: "m7", m7b5: "m7b5" };
const TENSION = { maj: "maj9", maj7: "maj9", "7": "9", m: "m9", m7: "m9" };
const NAMES = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];

// 연습에 쓰는 진행(장르별 백킹 묶음과 같은 아이디)
export const VOICING_PROGS = [
  ["major251", "메이저 ii–V–I"], ["1625", "I–vi–ii–V"], ["minor251", "마이너 ii–V–i"], ["rnb-1-4", "Imaj7–IVmaj7"],
  ["pop", "팝 I–V–vi–IV"], ["pop-6415", "팝 vi–IV–I–V"], ["blues12", "12마디 블루스"]
];

export const FAMILIES = {
  barre: { name: "바레·오픈 코드", fn: (r, t) => [...openVoicingsOf(r, t), ...barreVoicings(r, t)], why: "근음이 낮게 울리고 소리가 꽉 참" },
  "triad-top": { name: "트라이어드 (1~3번 줄)", fn: (r, t) => closeTriads(r, TRIAD[t], { sets: [[3, 2, 1]] }), why: "높은 음역의 가볍고 밝은 소리, 다른 악기와 덜 겹침" },
  "triad-mid": { name: "트라이어드 (2~4번 줄)", fn: (r, t) => closeTriads(r, TRIAD[t], { sets: [[4, 3, 2]] }), why: "가운데 음역, 두 번째 기타가 쓰기 좋음" },
  spread: { name: "펼친 트라이어드(Open Voicing)", fn: (r, t) => spreadTriads(r, TRIAD[t]), why: "음 사이가 넓어 피아노 같은 울림" },
  shell: { name: "셸 보이싱 (근음·3·7)", fn: (r, t) => shellVoicings(r, SEVENTH[t]), why: "코드 성격을 정하는 3·7음만, 재즈 반주의 기본" },
  drop2: { name: "Drop 2 (1~4번 줄)", fn: (r, t) => dropVoicings(r, SEVENTH[t], { drop: 2, sets: [[4, 3, 2, 1]] }), why: "맨 위 음을 멜로디처럼 움직이기 좋음" },
  "drop2-low": { name: "Drop 2 (2~5번 줄)", fn: (r, t) => dropVoicings(r, SEVENTH[t], { drop: 2, sets: [[5, 4, 3, 2]] }), why: "근음을 엄지 쪽에 두고 위 3음으로 반주" },
  tension: { name: "텐션 (9th)", fn: (r, t) => (TENSION[t] ? tensionVoicings(r, TENSION[t]) : dropVoicings(r, SEVENTH[t], { drop: 2 })), why: "9음을 얹어 세련된 색깔" },
  power: { name: "파워 코드", fn: r => powerVoicings(r), why: "근음·5음만, 디스토션에서도 탁하지 않음" }
};
// 진행 종류에 따라 바꿔 칠 묶음
const SEVENTH_SET = ["barre", "shell", "drop2", "drop2-low", "tension"];
const TRIAD_SET = ["barre", "triad-top", "triad-mid", "spread"];

export function progChords(progId, key) {
  const P = PROGRESSIONS[progId];
  const out = [];
  P.bars.forEach((tok, bar) => tok.split("|").forEach((t, k, a) => {
    const c = parseRoman(t);
    out.push({ bar, beats: 4 / a.length, rootPc: mod(key + c.root), type: TYPE[c.quality] || "maj", name: chordName(key, t) });
  }));
  return out;
}
export function familiesFor(progId) {
  const sev = PROGRESSIONS[progId].bars.some(t => /7|ø/.test(t));
  return sev ? SEVENTH_SET : TRIAD_SET;
}

const frettedOf = v => v.notes.filter(n => n.f > 0).map(n => n.f);
export const center = v => { const f = frettedOf(v); return f.length ? (Math.min(...f) + Math.max(...f)) / 2 : 1.5; };
const top = v => Math.max(...v.notes.map(n => n.midi));
export function distance(a, b) {
  const pa = a.notes.map(n => n.midi).sort((x, y) => y - x), pb = b.notes.map(n => n.midi).sort((x, y) => y - x);
  let d = 0; for (let i = 0; i < Math.min(pa.length, pb.length); i++) d += Math.abs(pa[i] - pb[i]);
  return d + Math.abs(center(a) - center(b)) * 1.5;
}
const usable = v => v.notes.length >= 2 && isPlayable(v.frets) && Math.max(...v.notes.map(n => n.f)) <= 15;
export function candidates(family, rootPc, type) {
  const F = FAMILIES[family];
  return F ? F.fn(rootPc, type).filter(usable) : [];
}

// 바꿔 치기: 묶음 하나로 진행 전체(첫 코드는 5~7프렛 근처, 다음부터 앞 코드와 가장 가까운 운지)
export function familyPlan(chords, family, anchor = 6) {
  let prev = null;
  return chords.map(c => {
    const list = candidates(family, c.rootPc, c.type);
    if (!list.length) return null;
    const pick = list.slice().sort((x, y) => (prev ? distance(prev, x) - distance(prev, y) : Math.abs(center(x) - anchor) - Math.abs(center(y) - anchor)))[0];
    prev = pick;
    return pick;
  });
}

// 포지션 고정: 구간 [lo, hi] 안의 운지(누르는 프렛이 모두 구간 안, 개방현은 1~4 구간만)
export const REGIONS = [[1, 4], [3, 6], [5, 8], [7, 10], [9, 12]];
const ALL_FAMILIES = ["barre", "triad-top", "triad-mid", "shell", "drop2", "drop2-low", "tension", "spread"];
export function inRegion(v, lo, hi) {
  const f = frettedOf(v);
  if (!f.length) return false;
  if (v.notes.some(n => n.f === 0) && lo > 1) return false;
  return f.every(x => x >= lo && x <= hi);
}
export function regionPlan(chords, lo, hi, families = ALL_FAMILIES) {
  let prev = null;
  return chords.map(c => {
    const list = families.flatMap(fm => candidates(fm, c.rootPc, c.type).map(v => ({ ...v, family: fm }))).filter(v => inRegion(v, lo, hi) && v.notes.length >= 3);
    if (!list.length) return null;
    const pick = list.sort((x, y) => (prev ? distance(prev, x) - distance(prev, y) : center(x) - center(y)) || y.notes.length - x.notes.length)[0];
    prev = pick;
    return pick;
  });
}

// 맨 위 음 이어가기: 코드마다 후보(3음 이상) 중 맨 위 음 이동 + 손 이동 합이 가장 작은 길(동적 계획)
export function topLinePlan(chords, families = ["triad-top", "drop2", "triad-mid", "drop2-low", "shell", "tension"]) {
  const lists = chords.map(c => families.flatMap(fm => candidates(fm, c.rootPc, c.type).map(v => ({ ...v, family: fm }))).filter(v => v.notes.length >= 3 && Math.max(...v.notes.map(n => n.f)) <= 12));
  if (lists.some(l => !l.length)) return chords.map(() => null);
  const cost = (a, b) => Math.abs(top(a) - top(b)) * 2 + Math.abs(center(a) - center(b)) * 0.6;
  let dp = lists[0].map(v => ({ c: Math.abs(center(v) - 6) * 0.3, path: [v] }));
  for (let i = 1; i < lists.length; i++) {
    dp = lists[i].map(v => {
      let best = null;
      for (const p of dp) { const c = p.c + cost(p.path[p.path.length - 1], v); if (!best || c < best.c) best = { c, path: p.path }; }
      return { c: best.c, path: [...best.path, v] };
    });
    // 경로가 너무 많아지지 않게 상위만 남김
    dp = dp.sort((a, b) => a.c - b.c).slice(0, 60);
  }
  return dp.sort((a, b) => a.c - b.c)[0].path;
}
export const topName = v => { const m = top(v); return `${NAMES[mod(m)]}${Math.floor(m / 12) - 1}`; };
export const topString = v => v.notes.reduce((a, n) => (n.midi > a.midi ? n : a)).s;

// 상황 카드: 상황 → 알맞은 묶음(정답), 코드 종류
export const SITUATIONS = [
  { id: "keys", text: "키보드가 이미 중저음에서 코드를 치는 밴드에서 반주", family: "triad-top", types: ["maj", "m"], tip: "1~3번 줄 트라이어드로 높은 음역만 채워 키보드와 겹치지 않게" },
  { id: "solo-singer", text: "베이스 없이 기타 하나로 노래 반주", family: "barre", types: ["maj", "m", "7"], tip: "근음이 낮게 울리는 바레·오픈 코드로 베이스 역할까지" },
  { id: "jazz-trio", text: "베이스가 근음을 치는 재즈 트리오에서 컴핑", family: "shell", types: ["maj7", "7", "m7"], tip: "근음은 베이스에 맡기고 3·7음 중심의 셸 보이싱" },
  { id: "funk", text: "펑크 16비트 커팅, 짧고 날카롭게", family: "tension", types: ["7", "m7"], tip: "작은 9th 보이싱을 위쪽 줄에서 짧게 끊어 치기" },
  { id: "ballad-melody", text: "발라드에서 코드 맨 위 음을 멜로디처럼 들리게", family: "drop2", types: ["maj7", "m7", "7"], tip: "Drop 2(1~4번 줄)는 맨 위 음을 원하는 음으로 고르기 쉬움" },
  { id: "rock", text: "디스토션을 건 록 밴드 리듬 기타", family: "power", types: ["maj", "m"], tip: "3음을 뺀 파워 코드가 일그러진 소리에서도 깨끗함" },
  { id: "bossa", text: "보사노바, 엄지로 베이스를 치며 혼자 반주", family: "drop2-low", types: ["maj7", "m7", "7"], tip: "2~5번 줄 Drop 2, 근음 쪽을 엄지로 · 위 3음은 손가락으로" },
  { id: "second-guitar", text: "다른 기타가 같은 코드를 낮은 포지션에서 치고 있음", family: "triad-mid", types: ["maj", "m"], tip: "2~4번 줄 트라이어드로 다른 음역을 맡아 소리를 넓게" },
  { id: "piano-like", text: "어쿠스틱 발라드, 피아노처럼 넓게 울리는 반주", family: "spread", types: ["maj", "m"], tip: "가운데 음을 한 옥타브 올린 펼친 트라이어드" }
];
export function situationCard(rand = Math.random, avoid = null) {
  let s = SITUATIONS[Math.floor(rand() * SITUATIONS.length)];
  if (avoid && s.id === avoid && SITUATIONS.length > 1) s = SITUATIONS[(SITUATIONS.indexOf(s) + 1) % SITUATIONS.length];
  const type = s.types[Math.floor(rand() * s.types.length)];
  const rootPc = [0, 2, 4, 5, 7, 9][Math.floor(rand() * 6)];
  const list = candidates(s.family, rootPc, type).filter(v => Math.max(...v.notes.map(n => n.f)) <= 12);
  const answer = list.sort((a, b) => Math.abs(center(a) - 6) - Math.abs(center(b) - 6))[0] || null;
  const suffix = { maj: "", m: "m", "7": "7", maj7: "maj7", m7: "m7" }[type];
  return { ...s, type, rootPc, chord: NAMES[rootPc] + suffix, answer };
}
