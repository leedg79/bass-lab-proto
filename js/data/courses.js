// 레벨별 코스: L1 ~ L4 + 워킹 베이스
// 항목 = 기존 과제로 가는 바로가기 + 미리 고른 학습 주제·설정(그 세션에만 적용)
// 기록은 원래 모듈·레벨·과제 기준으로 쌓임
// pending: 아직 콘텐츠가 없는 자리(메뉴만 두고 "준비 중")

export const STEPS = [
  { id: 1, tag: "L1", name: "기초", goal: "크로매틱 스파이더로 손 풀기, 개방현~5프렛 음 위치, 4분·8분을 클릭에 고르게, 근음 4분음표 그루브, 한 코드 근음, 엄지 슬랩" },
  { id: 2, tag: "L2", name: "초급", goal: "자연음 전체, 8분 리듬·쉼표·지속음, 근음·5도·옥타브 8분 그루브, 2~4코드 진행 근음" },
  { id: 3, tag: "L3", name: "중급", goal: "♯·♭ 포함 전체, 16분 조합, 펜타토닉·연결음·접근음, 근음–5음–옥타브 라인, 고스트·해머·풀 슬랩" },
  { id: 4, tag: "L4", name: "응용", goal: "포지션·옥타브, 싱코페이션·타이·당김음, 장르 그루브·필인, 코드톤·접근음, 펑크·디스코 슬랩" },
  { id: 5, tag: "W", name: "워킹", goal: "2-feel에서 시작해 코드톤·스케일·크로매틱 접근음으로 걷고, 12마디 블루스와 ii–V–I를 쉬지 않고" }
];

// 항목 만들기: I(모듈, 레벨, 과제, 주제[], 제목, 설명, 설정{})
const I = (mod, lvl, task, topics, title, note = "", set = {}) => ({ mod, lvl, task, topics, title, note, set });

export const COURSES = {
  1: [
    I("rhythm", "r0", "physical", ["spider"], "크로매틱 스파이더", "1-2-3-4, 한 손가락 한 프렛 · 5프렛부터 권장"),
    I("notes", "n1", "note-finder", [], "개방현 ~ 5프렛 음 찾기", "4현, 음 이름 보고 위치"),
    I("rhythm", "r1", "rhythm-loop", ["quarter"], "4분·2분 박자 유지", "클릭에 맞춰 같은 길이로"),
    I("rhythm", "r1", "beat-position", ["one", "two"], "지정 박에 치기", "4분 칸 중 정한 박에만 소리"),
    I("rhythm", "r1", "metronome-challenge", ["quarter"], "클릭 사다리", "통과할 때마다 클릭이 줄어듦"),
    I("rhythm", "r1", "beat-placement", [], "받아 적기 4분", "듣고 음이 시작하는 박 고르기"),
    I("groove", "g1", "groove-practice", [], "근음 4분 그루브", "록·팝·블루스 드럼 위 근음"),
    I("bassline", "bl1", "chord-root", [], "한 코드 근음", "4분·2분·8분 근음"),
    I("slap", "s1", "slap-drill", [], "엄지 슬랩", "4·3번 줄 엄지, 박 판정")
  ],
  2: [
    I("notes", "n2", "note-finder", [], "자연음 · 무작위 줄", "12프렛까지"),
    I("rhythm", "r2", "rhythm-loop", [], "8분 리듬", "8분 조합·쉼표·지속음"),
    I("rhythm", "r2", "note-length", [], "음 길이 8분", "울릴 길이와 끊을 곳(끊기 판정)"),
    I("rhythm", "r2", "beat-position", ["one", "rand"], "앞박·뒷박 지정", "8분 칸 중 정한 자리에만"),
    I("rhythm", "r2", "rhythm-reading", [], "리듬 읽기 8분", "악보 보고 바로 치기"),
    I("groove", "g2", "groove-practice", [], "근음·5도·옥타브 8분 그루브", "펌핑·옥타브·근음–5음"),
    I("rhythm", "r0", "physical", ["order", "finger", "pick"], "손가락 독립 · 오른손", "1-3-2-4 순서 바꾸기, 핑거 교대·레이킹, 피크"),
    I("bassline", "bl2", "progression", [], "진행 근음", "I–IV, I–V, I–IV–V–I, I–V–vi–IV"),
    I("slap", "s2", "slap-drill", [], "엄지 + 팝 옥타브", "옥타브 손 모양 고정")
  ],
  3: [
    I("rhythm", "r0", "physical", ["shift", "skip"], "포지션 이동 · 줄 건너뛰기", "16분까지"),
    I("notes", "n3", "note-finder", [], "♯·♭ 포함 전체", "4현 모두, 12음"),
    I("rhythm", "r3", "beat-position", ["one", "two", "rand"], "16분 쪼개기", "1·e·&·a 중 정한 칸에만"),
    I("rhythm", "r3", "metronome-challenge", [], "16분 클릭 사다리", "16분·점8분+16분, 클릭이 점점 줄어듦"),
    I("rhythm", "r3", "rhythm-reading", [], "리듬 읽기 16분", ""),
    I("groove", "g3", "groove-practice", [], "펜타토닉·연결음 그루브", "모타운·부기·블루스"),
    I("groove", "g3", "groove-variation", [], "그루브 변형", "단순하게·접근음·옥타브·앞당기기"),
    I("groove", "gt", "muting", [], "뮤팅", "쉼표에서 소리 끊기, 엄지 앵커"),
    I("bassline", "bl3", "root-fifth", [], "근음과 5음", ""),
    I("bassline", "bl3", "octave-line", [], "옥타브 라인", ""),
    I("slap", "s3", "slap-drill", [], "고스트·해머·풀 슬랩", "")
  ],
  4: [
    I("notes", "n4", "note-finder", [], "옥타브 찾기", "다른 줄·옥타브에서 같은 음"),
    I("rhythm", "r2", "rhythm-loop", ["sync", "anticip"], "싱코페이션·당김음", ""),
    I("rhythm", "r4", "rhythm-loop", ["shuffle", "triplet"], "셔플·셋잇단", ""),
    I("rhythm", "r4", "note-length", [], "셋잇단 음 길이", "셔플·4분 셋잇단 길이와 끊기"),
    I("groove", "g4", "groove-practice", ["funk", "rnb"], "펑크·R&B 그루브", "16분 고스트·싱코페이션"),
    I("groove", "g4", "groove-practice", ["reggae", "disco"], "레게·디스코 그루브", "원 드롭·옥타브 디스코"),
    I("groove", "gt", "ghost-note", [], "고스트 노트", "16분 고스트 채우기"),
    I("groove", "g4", "with-drums", ["fill"], "드럼과 함께 · 필인", "드럼이 빠져도 같은 템포로"),
    I("bassline", "bl4", "chord-tones", [], "코드톤", "R–3–5–7"),
    I("bassline", "bl4", "approach", [], "접근음", "다음 코드 반음 아래·위"),
    I("bassline", "bl4", "jam", [], "잼", "반주 위에서 자유롭게, 코드톤 보며"),
    I("slap", "s4", "slap-drill", [], "펑크·디스코 슬랩", "")
  ],
  5: [
    I("bassline", "walk", "walking", ["w1"], "1 · 2-feel", "2분음표 근음·5음"),
    I("bassline", "walk", "walking", ["w2"], "2 · 4분 코드톤", "R–3–5–7로 걷기"),
    I("bassline", "walk", "walking", ["w3"], "3 · 스케일로 걷기", "스케일 음으로 이어 걷기"),
    I("bassline", "walk", "walking", ["w4"], "4 · 크로매틱 접근음", "4박에 다음 근음 반음"),
    I("bassline", "walk", "walking", ["w5"], "5 · 12마디 블루스 워킹", "12마디를 쉬지 않고"),
    I("bassline", "walk", "walking", ["w6"], "6 · ii–V–I 워킹", "메이저·마이너"),
    I("bassline", "walk", "walking", ["w7"], "7 · 리듬 변형", "스킵 8분·고스트·셋잇단")
  ]
};

export const courseItem = (step, idx) => (COURSES[step] || [])[idx] || null;

// 항목을 해 본 횟수: 같은 모듈·레벨·과제이고, 주제가 정해진 항목이면 그 주제 중 하나라도 포함한 세션
export function itemCount(item, records) {
  if (!item || item.pending) return 0;
  return records.filter(r => r.module === item.mod && r.level === item.lvl && r.task === item.task &&
    (!item.topics.length || (r.topics || []).some(t => item.topics.includes(t)))).length;
}
