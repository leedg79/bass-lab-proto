// 모듈·레벨·과제·완료 단위 정의표
// 학습 콘텐츠(문제 출제, 지판 표시 등)는 2단계 이후 각 모듈에서 구현함
// 이 파일은 세션 기록과 학습일지가 사용하는 "목록"만 정의함

// 완료 단위 종류
// cycle   : 정해진 순환을 한 바퀴 돌면 1회 (예: 12개 음 1순환)
// count   : 정해진 문제 수를 풀면 1회 (예: 24문제)
// blocks  : 정해진 블록 수를 한 사이클 돌면 1회 (예: 5개 블록)
// mission : 과제별로 정한 미션을 완료하면 1회
export const UNIT = {
  noteCycle: { kind: "cycle", size: 12, label: "12개 음 1순환 = 1회" },
  ear24: { kind: "count", size: 24, label: "24문제 = 1회" },
  ear10: { kind: "count", size: 10, label: "10문제 = 1회" },
  ear5: { kind: "count", size: 5, label: "프레이즈 5개 = 1회" },
  blocks5: { kind: "blocks", size: 5, label: "5개 블록 1사이클 = 1회" },
  positions7: { kind: "positions", size: 7, label: "7개 포지션 1사이클 = 1회" },
  mission: { kind: "mission", size: 1, label: "과제 미션 완료 = 1회" },
  shapeCycle: { kind: "blocks", size: 0, label: "모든 블록(모드는 포지션 7개) 1사이클 = 1회" },
  root12: { kind: "cycle", size: 12, label: "12개 근음 1순환 = 1회" },
  allDegrees: { kind: "count", size: 0, label: "스케일의 모든 음에서 1번씩 시작 = 1회" },
  modeCycle: { kind: "cycle", size: 0, label: "고른 모드 1순환 = 1회" },
  keys12: { kind: "cycle", size: 12, label: "12개 키 확인 = 1회" },
  none: { kind: "none", size: 0, label: "근음·코드 종류별 자주 쓰는 운지 검색 · 기록 없음" },
  listOnly: { kind: "none", size: 0, label: "목록 보기·좋음/삭제 후보 표시 · 기록 없음" },
  licks10: { kind: "count", size: 10, label: "릭 10개 = 1회" },
  pattern8: { kind: "mission", size: 1, label: "패턴 1개를 8마디(같이·혼자 치기) = 1회" },
  reading10: { kind: "count", size: 10, label: "10문제 = 1회" },
  tech3: { kind: "mission", size: 3, label: "박자 판정 통과 3회 = 1회" },
  phrase8: { kind: "mission", size: 1, label: "프레이즈 1개를 8마디(같이·혼자 치기) = 1회" }
};

// 세션 유형
export const SESSION_TYPES = {
  finding: "찾기",
  bpm: "연속 찾기",
  play: "연주",
  block: "블록 연습",
  scale: "스케일 연습",
  pattern: "패턴 연습",
  ear: "청음",
  transcribe: "채보",
  reference: "사전",
  lick: "릭 연습",
  technique: "테크닉"
};

const CHORD_TASKS = [
  { id: "random-chord", name: "Random Chord Finding", type: "finding", unit: UNIT.mission },
  { id: "bpm-chord", name: "연속 코드 찾기 · Sequential Chord Finding", type: "bpm", unit: UNIT.mission },
  { id: "play-session", name: "Play Session", type: "play", unit: UNIT.mission },
  { id: "chord-dictionary", name: "Chord Dictionary", type: "reference", unit: UNIT.none, reference: true }
];

// Scales: 레벨 = 스케일 종류, 과제 = 숙련 단계(모양 → 근음 위치(무작위·4도·반음) → 시작음 → (모드 전환) → 블록 연결 → 화성 적용)
// 구체적인 스케일은 학습 주제로 고름
function scaleTasks({ modes = false, chordTones = false } = {}) {
  const w = modes ? "포지션" : "블록";
  return [
    { id: "shape-learning", name: "기본 모양 익히기 · Shape Learning", type: "scale", unit: UNIT.shapeCycle },
    { id: "shape-root", name: "근음 위치 익히기 · Root Position", type: "scale", unit: UNIT.root12 },
    { id: "start-note", name: "시작음 바꿔 치기 · Start Note", type: "finding", unit: UNIT.allDegrees },
    ...(modes ? [{ id: "mode-switch", name: "모드 전환 · Mode Switch", type: "scale", unit: UNIT.modeCycle }] : []),
    { id: "neck-transition", name: `${w} 연결 · ${modes ? "Position" : "Block"} Transition`, type: "scale", unit: UNIT.mission },
    // v2.12.0: 스케일마다 대표 반주 2~3개(장르별 백킹 묶음). S4는 마디 코드의 코드톤
    { id: "chord-scale", name: chordTones ? "반주와 함께 코드톤 · Chord Tones over Backing" : "반주와 함께 치기 · Play over Backing", type: "play", unit: { kind: "mission", size: 1, label: "진행 2바퀴 = 1회" } }
  ];
}

// 이전 구성(v1.7.0까지)의 레벨·과제 이름: 학습일지에 남은 기록 표시용
const LEGACY_SCALE_LEVELS = { s1: "S1", s2: "S2", s3: "S3", s4: "S4", s5: "S5", s6: "S6" };
// Rhythm: 예전 R3 Picking은 Technique 모듈로 옮김(기록 표시용)
const LEGACY_RHYTHM = { levels: { r3: "R3 Picking (Technique로 이동)" }, tasks: { picking: "피킹 연습 (Technique로 이동)", "rest-sustain": "쉼표·지속음 (음 길이로 바뀜)" } };
const LEGACY_SCALE_TASKS = {
  "interval-finding": "Scale Interval Finding",
  "block-learning": "Block Scale Learning",
  "block-transition": "Block Transition Practice",
  "block-root": "Block + Root Memorization",
  "root-cycle": "근음 이동하며 익히기 · Root Cycle"
};

// Licks: 레벨 = 릭 분류, 학습 주제 = 하위 분류
export const LICK_LEVELS = [
  { id: "l1", name: "L1 Pentatonic & Blues", desc: "마이너·메이저 펜타토닉, 블루스 스케일, 메이저·마이너 혼합", subs: [["minor-penta", "마이너 펜타토닉"], ["major-penta", "메이저 펜타토닉"], ["blues", "블루스 스케일"], ["mixed", "메이저·마이너 혼합"]] },
  { id: "l2", name: "L2 Major & Minor", desc: "메이저, 내추럴 마이너, 하모닉 마이너", subs: [["major", "메이저"], ["natural-minor", "내추럴 마이너"], ["harmonic-minor", "하모닉 마이너"]] },
  { id: "l3", name: "L3 Mode Colors", desc: "도리안 6 · 믹솔리디안 ♭7 · 리디안 ♯4 · 프리지안 ♭2 색깔음", subs: [["dorian", "Dorian"], ["mixolydian", "Mixolydian"], ["lydian", "Lydian"], ["phrygian", "Phrygian"]] },
  { id: "l4", name: "L4 Progressions", desc: "메이저 ii–V–I, 마이너 ii–V–i(♭9♭13·얼터드), V7 → I", subs: [["major-251", "메이저 ii–V–I"], ["minor-251", "마이너 ii–V–i"], ["v-i", "V7 → I"]] },
  { id: "l5", name: "L5 Chord Tones", desc: "코드톤·아르페지오, 두 코드 연결", subs: [["arpeggio", "한 코드 아르페지오"], ["two-chord", "두 코드 연결"]] },
  { id: "l6", name: "L6 Blues Forms", desc: "12마디 블루스의 인트로, IV 전환, 턴어라운드, 엔딩, 셔플", subs: [["intro", "인트로"], ["iv-change", "IV 전환"], ["turnaround", "턴어라운드"], ["ending", "엔딩"], ["shuffle", "셔플 리프·필인"]] },
  { id: "l7", name: "L7 My Licks", desc: "유튜브·교재 등에서 배운 릭을 직접 입력해 같은 방식으로 연습", subs: [["my", "내 릭"]] }
];
const LICK_TASKS = [
  { id: "lick-learn", name: "릭 익히기 · Lick Learning", type: "lick", unit: UNIT.licks10 },
  { id: "lick-list", name: "릭 목록·표시 · Lick List", type: "reference", unit: UNIT.listOnly, reference: true },
  { id: "lick-move", name: "키·구간 옮기기 · Transpose", type: "finding", unit: { kind: "count", size: 10, label: "10개 = 1회" } },
  { id: "lick-backing", name: "백킹 위에 주고받기 · Call & Response", type: "play", unit: { kind: "count", size: 4, label: "릭 4개 주고받기 = 1회" } },
  { id: "lick-vary", name: "변형하기 · Variation", type: "finding", unit: { kind: "count", size: 10, label: "10개 = 1회" } }
];

// 릭 1개 연습(v2.10.0): 기본 릭 모음·장르·전체 목록에서 릭을 골라 들어감(과제 목록에는 안 보임)
export const LICK_ONE = { id: "lick-one", name: "릭 연습 · Lick Practice", type: "lick", unit: { kind: "count", size: 1, label: "끝까지 3번 = 1회 (판정 켜면 통과 2번 = 1회)" }, hidden: true };
// 장르 메뉴(이름만, 기타리스트는 licks/genre-data.js)
export const LICK_GENRES = [["blues", "블루스"], ["neosoul", "네오소울"], ["rnb", "R&B"], ["pop", "팝"], ["funk", "펑크"], ["rock", "록"], ["metal", "메탈"], ["jazz", "재즈"]];

const MY_LICK_TASKS = [
  { id: "my-edit", name: "릭 입력·편집 · My Lick Editor", type: "reference", unit: UNIT.listOnly, reference: true },
  ...LICK_TASKS
];

// v2.12.0 Chords 재편: C5 보이싱 선택 / C6 장르별 컴핑 / C7 코드 멜로디
const DICT_TASK = CHORD_TASKS.find(t => t.id === "chord-dictionary");
const VOICING_TASKS = [
  { id: "voicing-switch", name: "보이싱 바꿔 치기 · Voicing Switch", type: "play", unit: { kind: "mission", size: 1, label: "보이싱 묶음 전부 한 바퀴씩 = 1회" } },
  { id: "position-lock", name: "포지션 고정 미션 · Position Lock", type: "play", unit: { kind: "mission", size: 1, label: "진행 한 바퀴 = 1회" } },
  { id: "top-note", name: "맨 위 음 이어가기 · Top-Note Line", type: "play", unit: { kind: "mission", size: 1, label: "진행 한 바퀴 = 1회" } },
  { id: "situation-card", name: "상황 카드 · Situation Cards", type: "play", unit: { kind: "mission", size: 1, label: "카드 5장 = 1회" } },
  DICT_TASK
];
const COMP_TASKS = [
  { id: "genre-comping", name: "장르별 컴핑 · Genre Comping", type: "play", unit: { kind: "mission", size: 1, label: "진행 2바퀴 = 1회" } },
  DICT_TASK
];
const MELODY_TASKS = [
  { id: "chord-melody", name: "코드 멜로디 · Chord Melody", type: "play", unit: { kind: "mission", size: 1, label: "곡 끝까지 따라 치기 = 1회" } }
];

// ── BASS LAB 모듈(v1.0.0): NOTE · RHYTHM · GROOVE · BASSLINE · SLAP ──
// 기타 앱에서 온 Chords·Scales·Licks·Technique·Ear Lab 화면 코드는 남겨 두고 메뉴에서만 뺌
const LINE_UNIT = { kind: "mission", size: 3, label: "끝까지 3번(판정은 통과 3번) = 1회" };
const lt = (id, name, type = "pattern", unit = LINE_UNIT) => ({ id, name, type, unit });
// v1.2.0: 레벨 = 박 단위(4·8·16비트·셋잇단), 과제마다 하는 일이 다름
//  박 위치(지정 칸에만) · 음 길이(울리고 끊기, 끊는 순간도 판정) · 패턴 익히기 · 클릭 사다리(통과하면 클릭이 줄어듦) · 리듬 읽기 · 받아 적기
const RHYTHM_TASKS = () => [
  lt("beat-position", "박 위치 · Beat Position"),
  lt("note-length", "음 길이 · Note Length"),
  lt("rhythm-loop", "패턴 익히기 · Pattern Loop"),
  lt("metronome-challenge", "클릭 사다리 · Click Ladder", "technique"),
  lt("rhythm-reading", "리듬 읽기 · Rhythm Reading", "finding", { kind: "count", size: 10, label: "10문제 = 1회" }),
  lt("beat-placement", "받아 적기 · Dictation", "finding", { kind: "count", size: 10, label: "10문제 = 1회" })
];
const GROOVE_TASKS = [
  lt("groove-practice", "그루브 연습 · Groove Practice"),
  lt("groove-variation", "그루브 변형 · Groove Variation"),
  lt("with-drums", "드럼과 함께 · with Drums")
];
const JAM_UNIT = { kind: "mission", size: 4, label: "진행 4바퀴 = 1회" };
const BUILD = lt("builder", "베이스라인 만들기 · Bassline Builder", "play", JAM_UNIT);
const JAM = lt("jam", "잼 · Jam", "play", JAM_UNIT);
const MY_LINES = lt("my-lines", "내 라인 · My Lines");

export const MODULES = [
  {
    id: "notes", name: "NOTE", sub: "지판 음 위치 · 포지션 · 옥타브", stage: 1,
    levels: [
      { id: "n1", name: "L1 개방현 ~ 5프렛", desc: "4현 개방현부터 5프렛까지 음 위치", tasks: [{ id: "note-finder", name: "음 찾기 · Find Note", type: "finding", unit: UNIT.noteCycle, implemented: true }] },
      { id: "n2", name: "L2 자연음 전체", desc: "C D E F G A B 7음, 무작위로 정한 줄에서 12프렛까지", tasks: [{ id: "note-finder", name: "무작위 줄 · Random String", type: "finding", unit: { kind: "cycle", size: 7, label: "자연음 7개 1순환 = 1회" }, implemented: true }] },
      { id: "n3", name: "L3 ♯·♭ 포함 전체", desc: "12음 전체, 4현 모두에서 12프렛까지", tasks: [{ id: "note-finder", name: "포지션 챌린지 · Position Challenge", type: "finding", unit: UNIT.noteCycle, implemented: true }] },
      { id: "n4", name: "L4 여러 포지션 · 옥타브", desc: "주어진 음의 같은 음 이름을 다른 줄·옥타브에서(15프렛까지)", tasks: [{ id: "note-finder", name: "옥타브 찾기 · Octave Finder", type: "finding", unit: UNIT.noteCycle, implemented: true }] }
    ]
  },
  {
    id: "rhythm", name: "RHYTHM", sub: "박자 유지 · 템포 · 리듬 패턴", stage: 2,
    levels: [
      { id: "r0", name: "L0 피지컬 기초 · 크로매틱", desc: "크로매틱 스파이더, 손가락 독립, 포지션 이동, 줄 건너뛰기, 오른손 교대·피크", tasks: [lt("physical", "크로매틱 스파이더 · Chromatic Spider")] },
      { id: "r1", name: "L1 4비트 · 4분음표 단위", desc: "지정한 박에 치기, 온음표·2분·4분 길이, 4분 쉼표", tasks: RHYTHM_TASKS() },
      { id: "r2", name: "L2 8비트 · 8분음표 단위", desc: "앞박·뒷박 지정, 점4분·8분 길이, 8분 쉼표·스타카토, 8분 싱코페이션·붙임줄", tasks: RHYTHM_TASKS() },
      { id: "r3", name: "L3 16비트 · 16분음표 단위", desc: "1·e·&·a 지정, 점8분·16분 길이, 16분 쉼표, 16분 싱코페이션", tasks: RHYTHM_TASKS() },
      { id: "r4", name: "L4 셋잇단 · 셔플", desc: "1·tri·let 지정, 셔플, 4분 셋잇단, 박 쪼개기 바꾸기", tasks: RHYTHM_TASKS() }
    ]
  },
  {
    id: "groove", name: "GROOVE", sub: "장르별 그루브 · 드럼과 맞추기", stage: 3,
    levels: [
      { id: "g1", name: "L1 근음 4분음표", desc: "근음 중심 4분음표·2분음표, 단순 반복", tasks: GROOVE_TASKS },
      { id: "g2", name: "L2 8분 · 근음·5도·옥타브", desc: "8분음표 펌핑, 근음–5음, 옥타브", tasks: GROOVE_TASKS },
      { id: "g3", name: "L3 펜타토닉 · 연결음 · 접근음", desc: "펜타토닉 음, 6음·♭7 연결, 반음 접근", tasks: GROOVE_TASKS },
      { id: "g4", name: "L4 장르 그루브 · 싱코페이션 · 필인", desc: "펑크·R&B·레게·디스코·블루스 그루브, 16분 싱코페이션, 기본 필인", tasks: GROOVE_TASKS },
      { id: "gt", name: "기법 · 고스트 · 뮤팅", desc: "고스트 노트, 소리 끊기(뮤팅). 핑거·피크는 RHYTHM L0으로 옮김", tasks: [lt("ghost-note", "고스트 노트 · Ghost Note"), lt("muting", "뮤팅 · Muting")] },
      { id: "mine", name: "내 라인", desc: "직접 넣은(또는 악보로 받은) 그루브 라인", tasks: [MY_LINES] }
    ]
  },
  {
    id: "bassline", name: "BASSLINE", sub: "코드 진행 위 근음 · 코드톤 · 워킹", stage: 4,
    levels: [
      { id: "bl1", name: "L1 한 코드 근음", desc: "한 코드 위에서 근음을 4분·2분·8분으로", tasks: [lt("chord-root", "코드 근음 · Chord Root"), JAM] },
      { id: "bl2", name: "L2 2~4코드 진행 근음", desc: "I–IV, I–V, I–IV–V–I, I–V–vi–IV 등에서 코드가 바뀔 때 근음", tasks: [lt("progression", "진행 근음 · Progression"), BUILD, JAM] },
      { id: "bl3", name: "L3 근음 · 5도 · 옥타브", desc: "근음–5음, 근음–옥타브, 근음–5음–옥타브 라인", tasks: [lt("root-fifth", "근음과 5음 · Root & Fifth"), lt("octave-line", "옥타브 라인 · Octave Line"), BUILD, JAM] },
      { id: "bl4", name: "L4 코드톤 · 접근음", desc: "R–3–5–7 코드톤, 다음 코드로 반음 접근", tasks: [lt("chord-tones", "코드톤 · Chord Tones"), lt("approach", "접근음 · Approach Notes"), BUILD, JAM] },
      { id: "walk", name: "워킹 베이스 코스", desc: "2-feel → 코드톤 → 스케일 → 크로매틱 접근 → 12마디 블루스 → ii–V–I → 리듬 변형", tasks: [lt("walking", "워킹 베이스 · Walking Bass")] },
      { id: "mine", name: "내 라인", desc: "직접 넣은(또는 악보로 받은) 베이스라인, Builder로 만든 라인", tasks: [MY_LINES] }
    ]
  },
  {
    id: "slap", name: "SLAP", sub: "엄지 · 팝 · 고스트 · 펑크 슬랩", stage: 5,
    levels: [
      { id: "s1", name: "L1 엄지(Thumb)", desc: "엄지로 4·3번 줄 치기, 4분·8분", tasks: [lt("slap-drill", "슬랩 연습 · Slap Drill", "technique")] },
      { id: "s2", name: "L2 엄지 + 팝 옥타브", desc: "엄지 근음, 검지·중지 팝 옥타브", tasks: [lt("slap-drill", "슬랩 연습 · Slap Drill", "technique")] },
      { id: "s3", name: "L3 고스트 · 해머 · 풀", desc: "왼손 뮤트 고스트, 해머온·풀오프 섞기", tasks: [lt("slap-drill", "슬랩 연습 · Slap Drill", "technique")] },
      { id: "s4", name: "L4 펑크 · 디스코 슬랩 그루브", desc: "16분 펑크 슬랩, 디스코 옥타브 슬랩", tasks: [lt("slap-drill", "슬랩 연습 · Slap Drill", "technique")] },
      { id: "mine", name: "내 라인", desc: "직접 넣은(또는 악보로 받은) 슬랩 라인", tasks: [MY_LINES] }
    ]
  }
];

export function findModule(moduleId) {
  return MODULES.find(m => m.id === moduleId) || null;
}

export function findLevel(moduleId, levelId) {
  const m = findModule(moduleId);
  return m ? m.levels.find(l => l.id === levelId) || null : null;
}

export function findTask(moduleId, levelId, taskId) {
  const l = findLevel(moduleId, levelId);
  return l ? l.tasks.find(t => t.id === taskId) || null : null;
}

// 학습일지 표시용 이름 (기록에 남은 id가 목록에서 사라져도 id를 그대로 보여줌)
export function moduleName(id) {
  const m = findModule(id);
  return m ? m.name : id;
}

export function levelName(moduleId, levelId) {
  const l = findLevel(moduleId, levelId);
  if (l) return l.name;
  if (moduleId === "scales" && LEGACY_SCALE_LEVELS[levelId]) return `${LEGACY_SCALE_LEVELS[levelId]} (이전 구성)`;
  if (moduleId === "rhythm" && LEGACY_RHYTHM.levels[levelId]) return LEGACY_RHYTHM.levels[levelId];
  return levelId;
}

export function taskName(moduleId, levelId, taskId) {
  const t = findTask(moduleId, levelId, taskId);
  if (t) return t.name;
  if (moduleId === "scales" && LEGACY_SCALE_TASKS[taskId]) return `${LEGACY_SCALE_TASKS[taskId]} (이전 구성)`;
  if (moduleId === "rhythm" && LEGACY_RHYTHM.tasks[taskId]) return LEGACY_RHYTHM.tasks[taskId];
  if (moduleId === "chords" && taskId === "play-session" && levelId === "c5") return "Play Session (이전 C5 · 보이스 리딩)";
  if ((moduleId === "scales" || moduleId === "chords") && findModule(moduleId)) { for (const lv of findModule(moduleId).levels) { const x = lv.tasks.find(t => t.id === taskId); if (x) return x.name; } }
  return taskId;
}

export const MODULE_ORDER = MODULES.map(m => m.id);

// ── 학습 주제 (세션 시작 전 선택, 1개 이상 복수 선택 가능) ──
import { PATTERNS as RHYTHM_ROWS, PATTERN_TOPICS } from "../modules/groove/groove-data.js";
import { LINES, LINE_TOPICS, GENRE_NAMES, PROGS, LEVEL_PROGS } from "./lines.js";
import { SPIDER_TOPICS } from "./spider.js";
const tp = list => list.map(([id, name]) => ({ id, name }));
const uniq = a => [...new Set(a)];
const rhythmTopics = (lvl, only = null) => tp(uniq(RHYTHM_ROWS.filter(r => r[1] === lvl).map(r => r[2])).filter(t => !only || only.includes(t)).map(t => [t, PATTERN_TOPICS[t]]));
const lineTopics = (mod, lvl, names) => tp(uniq(LINES.filter(r => r[1] === mod && r[2] === lvl).map(r => r[3])).map(t => [t, names[t] || t]));
const progTopics = lvl => tp(LEVEL_PROGS[lvl].map(id => [id, PROGS.find(p => p[0] === id)[1]]));

const LEVEL_TOPICS = {
  "rhythm/r0": tp(Object.entries(SPIDER_TOPICS)),
  ...Object.fromEntries(["r1", "r2", "r3", "r4"].map(l => [`rhythm/${l}`, rhythmTopics(l)])),
  ...Object.fromEntries(["g1", "g2", "g3", "g4"].map(l => [`groove/${l}`, lineTopics("groove", l, GENRE_NAMES)])),
  ...Object.fromEntries(["s1", "s2", "s3", "s4"].map(l => [`slap/${l}`, lineTopics("slap", l, LINE_TOPICS.slap)])),
  ...Object.fromEntries(["bl1", "bl2", "bl3", "bl4"].map(l => [`bassline/${l}`, progTopics(l)])),
  "bassline/walk": tp(Object.entries(LINE_TOPICS.walk))
};
const TASK_TOPICS = {
  ...Object.fromEntries(["r1", "r2", "r3", "r4"].flatMap(l => [[`rhythm/${l}/beat-position`, tp([["one", "한 칸"], ["two", "두 칸 조합"], ["three", "세 칸 조합"], ["rand", "박마다 무작위"]].filter(([t]) => ({ r1: ["one", "two", "three", "rand"], r2: ["one", "rand"], r3: ["one", "two", "three", "rand"], r4: ["one", "two", "rand"] })[l].includes(t)))], [`rhythm/${l}/note-length`, []]])),
  ...Object.fromEntries(["bl1", "bl2", "bl3", "bl4"].flatMap(l => [[`bassline/${l}/jam`, []], [`bassline/${l}/builder`, []]])),
  "groove/gt/ghost-note": [], "groove/gt/muting": []
};

// 과제의 선택 가능한 학습 주제 (없으면 빈 배열 → 주제 선택 없이 시작)
export function topicsFor(moduleId, levelId, taskId) {
  const t = findTask(moduleId, levelId, taskId);
  if (!t || t.reference) return [];
  const k = `${moduleId}/${levelId}/${taskId}`;
  if (k in TASK_TOPICS) return TASK_TOPICS[k];
  return LEVEL_TOPICS[`${moduleId}/${levelId}`] || [];
}

export function topicName(moduleId, levelId, taskId, topicId) {
  const t = topicsFor(moduleId, levelId, taskId).find(x => x.id === topicId);
  return t ? t.name : topicId;
}

export function topicLabel(moduleId, levelId, taskId, ids) {
  return (ids || []).map(id => topicName(moduleId, levelId, taskId, id)).join(" + ");
}
