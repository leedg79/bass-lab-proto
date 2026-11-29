// 사용자 라인 슬롯(비어 있음)
// 사용자가 악보·TAB을 주면 Claude가 이 목록에 옮겨 넣어 배포함. 앱 안 "내 라인"에서 넣은 라인은 기기에만 저장됨
// 형식은 js/data/lines.js와 같음: [번호, 모듈("groove"|"bassline"|"slap"), "mine", 주제, 난이도(1~4), 이름, 키, 느낌, 진행, 라인(도수), 팁]
// 예: ["U-01", "groove", "mine", "funk", 3, "내 펑크 라인", "E,", "straight", "I7", "R:s x:s 8:s R:s ...", "출처·메모"]
export const USER_LINES = [];
