// RHYTHM L0 피지컬 기초: 크로매틱 스파이더 · 손가락 독립 · 포지션 이동 · 줄 건너뛰기
// 1프렛 기준 절대 자리(줄-프렛). 연습 화면에서 시작 프렛(1·3·5·7)을 고르면 프렛을 통째로 옮김
// 손가락 번호 1~4 = 검지~새끼, 프렛 = 시작 프렛 + 손가락 - 1 (한 손가락 한 프렛)
// 형식: [번호, 주제, 난이도, 이름, 줄-프렛 목록, 길이(q·e·s), [시작 BPM, 목표 BPM], 팁]

const DUR_NAME = { q: "4분", e: "8분", s: "16분" };
const fing = order => order.split("").map(Number);
// 줄 순서대로 손가락 순서를 치고(올라감), 반대로 내려옴(손가락 순서도 거꾸로)
function upDown(order, strings = [4, 3, 2, 1], base = 1) {
  const f = fing(order);
  const up = strings.flatMap(s => f.map(k => [s, base + k - 1]));
  const down = [...strings].reverse().flatMap(s => [...f].reverse().map(k => [s, base + k - 1]));
  return [...up, ...down];
}
// 포지션 이동: 올라가며 한 바퀴 → 한 프렛 위에서 내려오며 한 바퀴 → … (4바퀴)
function shift(order) {
  const f = fing(order), out = [];
  for (let k = 0; k < 4; k++) {
    const strings = k % 2 === 0 ? [4, 3, 2, 1] : [1, 2, 3, 4];
    const ff = k % 2 === 0 ? f : [...f].reverse();
    for (const s of strings) for (const x of ff) out.push([s, 1 + k + x - 1]);
  }
  return out;
}
const tok = (notes, d) => notes.map(([s, f]) => `${s}-${f}:${d}`).join(" ");
const row = (id, topic, lv, name, notes, d, bpm, tip) => [id, topic, lv, `${name} · ${DUR_NAME[d]}`, tok(notes, d), d, bpm, tip];

const BPM = { q: [60, 140], e: [60, 120], s: [50, 100] };
export const SPIDER = [
  // 기본 1-2-3-4
  row("CS-01", "spider", 1, "스파이더 1-2-3-4 올라갔다 내려오기", upDown("1234"), "q", BPM.q, "손가락 하나가 프렛 하나. 치고 난 손가락은 바로 떼지 말고 다음 손가락이 누를 때까지 얹어 둠"),
  row("CS-02", "spider", 1, "스파이더 1-2-3-4 올라갔다 내려오기", upDown("1234"), "e", BPM.e, "오른손은 검지·중지 교대. 줄을 바꿀 때도 교대 순서를 지킴"),
  row("CS-03", "spider", 2, "스파이더 1-2-3-4 올라갔다 내려오기", upDown("1234"), "s", BPM.s, "16분은 손목·손가락 힘을 빼야 빨라짐. 소리 크기를 고르게"),
  row("CS-04", "spider", 1, "스파이더 4-3-2-1(새끼손가락부터)", upDown("4321"), "e", BPM.e, "새끼손가락으로 시작. 손가락을 미리 모두 얹고 하나씩 떼며 내려옴"),
  // 손가락 독립(순서 바꾸기)
  row("FI-01", "order", 2, "손가락 독립 1-3-2-4", upDown("1324"), "e", BPM.e, "검지–약지, 중지–새끼가 엇갈림. 느리게 정확히부터"),
  row("FI-02", "order", 2, "손가락 독립 1-2-4-3", upDown("1243"), "e", BPM.e, "새끼 → 약지로 돌아올 때 새끼를 떼며 약지를 누름"),
  row("FI-03", "order", 2, "손가락 독립 1-4-3-2", upDown("1432"), "e", BPM.e, "검지를 누른 채 새끼까지 벌림. 손목이 꺾이지 않게 엄지는 넥 뒤 가운데"),
  row("FI-04", "order", 3, "손가락 독립 1-3-4-2", upDown("1342"), "e", BPM.e, ""),
  row("FI-05", "order", 3, "손가락 독립 2-4-1-3", upDown("2413"), "e", BPM.e, "가장 어려운 엇갈림. 50 BPM부터"),
  row("FI-06", "order", 3, "손가락 독립 1-3-2-4", upDown("1324"), "s", BPM.s, ""),
  // 포지션 이동
  row("PS-01", "shift", 2, "포지션 이동(한 바퀴마다 한 프렛 위로)", shift("1234"), "e", BPM.e, "줄을 다 돌면 손 전체를 한 프렛 옮김. 옮기는 순간에도 박이 밀리지 않게"),
  row("PS-02", "shift", 3, "포지션 이동 1-3-2-4", shift("1324"), "e", BPM.e, ""),
  row("PS-03", "shift", 3, "포지션 이동(한 바퀴마다 한 프렛 위로)", shift("1234"), "s", BPM.s, ""),
  // 줄 건너뛰기
  row("SK-01", "skip", 2, "줄 건너뛰기 4·2번 → 3·1번 줄", upDown("1234", [4, 2, 3, 1]), "e", BPM.e, "건너뛴 줄은 오른손 엄지나 왼손 손가락으로 눌러 울리지 않게"),
  row("SK-02", "skip", 3, "줄 건너뛰기 4·2번 → 3·1번 줄", upDown("1234", [4, 2, 3, 1]), "s", BPM.s, ""),
  row("SK-03", "skip", 3, "줄 건너뛰기 1-3-2-4", upDown("1324", [4, 2, 3, 1]), "e", BPM.e, "")
];
export const SPIDER_TOPICS = { spider: "크로매틱 스파이더", order: "손가락 독립(순서 바꾸기)", shift: "포지션 이동", skip: "줄 건너뛰기", finger: "오른손 핑거(교대·레이킹)", pick: "피크" };
export const START_FRETS = [1, 3, 5, 7];
