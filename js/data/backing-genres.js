// 장르별 백킹 묶음(v2.12.0): 장르 → 그 장르 진행 → 그 장르 리듬
// 백킹 트랙, 스케일 "반주와 함께 치기", 장르별 컴핑이 같은 묶음을 씀
// 진행 아이디는 audio/backing.js의 PROGRESSIONS, 리듬 아이디는 STYLES
// 보사노바는 재즈, 레게는 팝 리듬으로. 컨트리는 뺌

export const BACKING_GENRES = [
  { id: "blues", name: "블루스", progs: ["blues12", "blues12-quick", "minor-blues", "blues8", "jazz-blues"], styles: ["shuffle", "slow-blues", "straight"] },
  { id: "rnb", name: "R&B", progs: ["rnb-4-5-3-6", "rnb-1-4", "dorian-vamp"], styles: ["rnb", "half-time"] },
  { id: "pop", name: "팝", progs: ["pop", "pop-6415", "pop-1645"], styles: ["straight", "half-time"] },
  { id: "funk", name: "펑크(Funk)", progs: ["mixo-vamp", "dorian-vamp", "funk-i9"], styles: ["funk"] },
  { id: "rock", name: "록", progs: ["rock", "rock-minor", "blues12"], styles: ["rock", "straight"] },
  { id: "disco", name: "디스코", progs: ["dorian-vamp", "rnb-1-4", "pop-6415"], styles: ["disco"] },
  { id: "reggae", name: "레게", progs: ["pop", "rnb-1-4", "rock-minor"], styles: ["reggae"] },
  { id: "jazz", name: "재즈", progs: ["major251", "minor251", "1625", "jazz-blues", "lydian-vamp"], styles: ["swing", "bossa", "smooth-jazz"] }
];

export const genreById = id => BACKING_GENRES.find(g => g.id === id) || null;
// 진행이 속한 첫 장르(예전 설정을 새 화면으로 옮길 때)
export const genreOfProg = prog => BACKING_GENRES.find(g => g.progs.includes(prog)) || BACKING_GENRES[0];
// 장르 안에서 쓸 리듬: 진행의 기본 리듬이 그 장르 리듬이면 그것, 아니면 장르 첫 리듬
export function styleFor(genre, progDefault, wanted = null) {
  if (wanted && genre.styles.includes(wanted)) return wanted;
  return genre.styles.includes(progDefault) ? progDefault : genre.styles[0];
}
