// GROOVE · BASSLINE · SLAP 라인 데이터(기본 라인). 모두 록·팝·소울·펑크·재즈의 표준 베이스 어법으로 새로 작성함
// 형식: [번호, 모듈, 레벨, 주제, 난이도(1~4), 이름, 키, 느낌, 진행, 라인, 팁]
//   키: "A"·"E,"(쉼표 = 낮은 음역, 개방 E 근처). 느낌: straight / shuffle / swing
//   진행: 로마 숫자 코드(마디마다, "/" = 반 마디씩). 1개면 모든 마디 같은 코드
//   라인: 코드 근음 기준 도수(js/theory/bassline.js 형식). 지판 자리는 키를 바꿀 때마다 새로 계산됨
// 사용자 라인은 js/data/user-lines.js(빈 슬롯)와 앱 안 "내 라인"에 넣음

export const GENRE_STYLE = {
  rock: "rock", pop: "straight", blues: "shuffle", funk: "funk", disco: "disco", reggae: "reggae", rnb: "rnb",
  fill: "straight", swing: "swing", slap: "funk", "slap-disco": "disco", ballad: "half-time"
};
export const GENRE_NAMES = { rock: "록·팝 록", blues: "블루스", funk: "펑크", disco: "디스코", reggae: "레게", pop: "팝·발라드", rnb: "R&B", fill: "필인" };

const G = (id, level, topic, lv, name, key, feel, prog, line, tip) => [id, "groove", level, topic, lv, name, key, feel, prog, line, tip];
// RHYTHM L0 피지컬 기초(오른손): 개방현·근음 중심, 클릭만
const R0 = (id, level, topic, lv, name, key, feel, prog, line, tip) => [id, "rhythm", level, topic, lv, name, key, feel, prog, line, tip];
const S = (id, level, topic, lv, name, key, prog, line, tip, feel = "straight") => [id, "slap", level, topic, lv, name, key, feel, prog, line, tip];
const W = (id, step, lv, name, key, prog, line, tip, feel = "swing") => [id, "bassline", "walk", step, lv, name, key, feel, prog, line, tip];

export const LINES = [
  // ── GROOVE L1 루트 중심 · 4분음표 · 단순 반복 ──
  G("G1-01", "g1", "rock", 1, "록 4분 근음", "E,", "straight", "I", "R:q R:q R:q R:q", "드럼 킥에 맞춰 네 박을 같은 크기로. 음을 다음 박 직전까지 울림"),
  G("G1-02", "g1", "rock", 1, "록 4분 I–IV–V–I", "A", "straight", "I IV V I", "R:q R:q R:q R:q | R:q R:q R:q R:q | R:q R:q R:q R:q | R:q R:q R:q R:q", "코드가 바뀌는 1박에 새 근음. 왼손을 미리 옮겨 둠"),
  G("G1-03", "g1", "pop", 1, "팝 4분 I–V", "C", "straight", "I V", "R:q R:q R:q R:q | R:q R:q R:q R:q", "가장 기본적인 팝 베이스. 근음을 고르게"),
  G("G1-04", "g1", "pop", 1, "발라드 2분 근음 I–V–vi–IV", "G", "straight", "I V vi IV", "R:h R:h | R:h R:h | R:h R:h | R:h R:h", "2박씩 길게 울림. 발라드는 음 길이가 생명"),
  G("G1-05", "g1", "blues", 1, "블루스 4분 근음 I–IV", "A", "shuffle", "I7 IV7", "R:q R:q R:q R:q | R:q R:q R:q R:q", "셔플 드럼 위에서 4분 근음. 박 머리를 무겁게"),
  G("G1-06", "g1", "rnb", 1, "R&B 2분 근음 i–iv", "A", "straight", "im7 ivm7", "R:h R:h | R:h R:h", "R&B는 음을 길게, 박 뒤에 살짝 기대는 느낌"),
  G("G1-07", "g1", "disco", 1, "디스코 4분 근음", "G", "straight", "Imaj7 IVmaj7", "R:q R:q R:q R:q | R:q R:q R:q R:q", "4박 킥에 그대로 붙임"),
  G("G1-08", "g1", "reggae", 1, "레게 1·3박 근음", "D", "straight", "I IV", "R:q -:q R:q -:q | R:q -:q R:q -:q", "레게는 쉬는 자리가 중요. 2·4박은 완전히 비움"),
  // ── GROOVE L2 8분 · 루트·5도·옥타브 ──
  G("RT-01", "g2", "rock", 1, "록 8분 펌핑", "E,", "straight", "I", "R:e R:e R:e R:e R:e R:e R:e R:e", "8개 음을 같은 크기로, 박 머리를 살짝 강하게"),
  G("RT-04", "g2", "rock", 2, "8분 쉼 섞은 펌핑", "D", "straight", "I", "R:e R:e -:e R:e R:e -:e R:e R:e", "쉬는 &에서 줄을 뮤트해 소리를 끊음"),
  G("RT-07", "g2", "pop", 2, "팝 4분·8분 I–IV", "C", "straight", "I IV", "R:q R:e R:e R:q R:q | R:q R:e R:e R:q _7:q", "마지막 박 7음(B)으로 다음 마디 C를 끌어 줌"),
  G("R5-01", "g2", "pop", 1, "근음–5음 4분", "A", "straight", "I", "R:q 5:q R:q 5:q", "근음과 5음을 번갈아. 5음은 근음 한 줄 위 두 프렛"),
  G("R5-02", "g2", "pop", 1, "근음–5음 · 아래 5음", "G", "straight", "I", "R:q. 5:e R:q _5:q", "아래 5음은 근음과 같은 프렛 한 줄 아래"),
  G("R5-03", "g2", "pop", 2, "근음–5음 I–IV", "C", "straight", "I IV", "R:q 5:q R:q 5:q | R:q 5:q R:q _5:q", "코드가 바뀌어도 같은 손 모양"),
  G("R5-04", "g2", "rock", 2, "8분 근음·5음·옥타브", "E,", "straight", "i", "R:e R:e 5:e R:e 8:e R:e 5:e R:e", "근음을 축으로 5음·옥타브를 섞음"),
  G("R5-05", "g2", "rock", 2, "점4분 근음–5음 I–V", "D", "straight", "I V", "R:q. 5:e R:e 5:e R:q | R:q. 5:e R:e 5:e R:q", "점4분 뒤 8분이 &에 정확히"),
  G("OC-01", "g2", "disco", 2, "디스코 옥타브 8분", "A", "straight", "i", "R:e 8:e R:e 8:e R:e 8:e R:e 8:e", "낮은 음은 길게, 높은 음은 짧게"),
  G("OC-03", "g2", "pop", 2, "옥타브 4분·8분", "G", "straight", "I", "R:q 8:e R:e -:e 8:e R:q", "옥타브 손 모양(검지 근음, 약지·새끼 옥타브)을 고정"),
  G("OC-05", "g2", "disco", 2, "옥타브–5음 왕복", "C", "straight", "I", "R:e 8:e 5:e 8:e R:e 8:e 5:e 8:e", "옥타브와 5음을 오가며 8분 유지"),
  G("DS-05", "g2", "disco", 3, "디스코 점8분 옥타브", "C", "straight", "I", "R:e. 8:s R:e 8:e R:e. 8:s R:e 8:e", "16분 옥타브를 짧게 튕겨 줌"),
  G("G2-01", "g2", "reggae", 2, "레게 근음–5음", "A", "straight", "i", "R:q. R:e 5:q -:q", "4박은 비움. 음은 무겁고 짧게"),
  G("G2-02", "g2", "rnb", 2, "R&B 근음–옥타브", "F", "straight", "Imaj7 iiim7", "R:q. 8:e R:h | R:q. 8:e R:h", "길게 울리는 근음 사이에 옥타브 하나"),
  G("G2-03", "g2", "blues", 2, "셔플 근음–5음", "E,", "shuffle", "I7", "R:e R:e 5:e 5:e R:e R:e 5:e 5:e", "셔플 간격(따-ㄷ따)을 유지"),
  // ── GROOVE L3 펜타토닉 · 연결음 · 접근음 ──
  G("AP-01", "g3", "pop", 1, "반음 아래 접근음 I–IV", "C", "straight", "I IV", "R:q R:q R:q <:q | R:q R:q R:q <:q", "4박에 다음 근음 반음 아래 음으로 끌어 줌"),
  G("AP-02", "g3", "pop", 1, "반음 위 접근음 I–V", "G", "straight", "I V", "R:q 5:q R:q >:q | R:q 5:q R:q >:q", "다음 근음 반음 위에서 내려가며 들어감"),
  G("AP-03", "g3", "rock", 2, "점4분 · 5음 · 접근음", "A", "straight", "I IV", "R:q. R:e 5:q <:q | R:q. R:e 5:q <:q", ""),
  G("AP-05", "g3", "pop", 2, "근음–5음–6음–접근음 I–vi", "D", "straight", "I vi", "R:q 5:q 6:q <:q | R:q 5:q 8:q <:q", "6음·옥타브를 지나 다음 코드로"),
  G("AP-06", "g3", "pop", 2, "근음–3음–5음–접근음", "Bb", "straight", "I IV", "R:q 3:q 5:q <:q | R:q 3:q 5:q <:q", "코드톤으로 올라가 반음으로 연결"),
  G("RK-03", "g3", "rock", 2, "마이너 펜타 록 8분", "E,", "straight", "i", "R:e R:e b3:e R:e 4:e R:e b3:e R:e", "근음 사이에 펜타토닉 음(♭3·4)을 섞음"),
  G("RK-01", "g3", "rock", 2, "록 근음·옥타브·♭7", "E,", "straight", "I", "R:e R:e 8:e R:e 5:e R:e b7:e R:e", ""),
  G("MT-01", "g3", "rnb", 2, "모타운 6음 연결", "C", "straight", "I", "R:q. 5:e 6:e 5:e 3:e 5:e", "5–6–5–3 연결음이 모타운 느낌"),
  G("MT-04", "g3", "rnb", 2, "모타운 8분 연결", "Bb", "straight", "I", "R:e R:e 3:e 5:e 6:e 5:e 3:e 2:e", ""),
  G("BG-01", "g3", "blues", 2, "부기 R–3–5–6–♭7", "A", "shuffle", "I7", "R:e 3:e 5:e 6:e b7:e 6:e 5:e 3:e", "블루스 부기 베이스. 셔플 간격 유지"),
  G("BG-03", "g3", "blues", 1, "4분 부기", "G", "shuffle", "I7", "R:q 3:q 5:q 6:q | b7:q 6:q 5:q 3:q", ""),
  G("SH-02", "g3", "blues", 2, "셔플 4분 + 8분 연결", "A", "shuffle", "I7", "R:q 5:e 6:e b7:e 6:e 5:e 3:e", ""),
  G("MB-01", "g3", "blues", 3, "마이너 블루스 펜타", "A", "shuffle", "im7 ivm7", "R:e b3:e 4:e #4:e 5:e 4:e b3:e R:e | R:e b3:e 4:e 5:e b7:e 5:e 4:e <:e", "블루노트(♯4)를 지나는 연결"),
  G("DS-01", "g3", "disco", 3, "디스코 옥타브 + 연결음", "A", "straight", "im7 ivm7", "R:e 8:e R:e 8:e b7:e 8:e 5:e 8:e | R:e 8:e R:e 8:e R:e 8:e b3:e <:e", ""),
  G("RG-02", "g3", "reggae", 2, "레게 근음–5음–3음", "D", "straight", "I IV", "R:q. 5:e -:e 3:e 5:q | R:q. 5:e -:e 3:e 5:q", ""),
  G("RB-01", "g3", "rnb", 3, "R&B 마이너 연결", "A", "straight", "im7 ivm7", "R:q. 5:s 8:s b7:e 5:e 4:e b3:e | R:q. 5:s 8:s b7:e 5:e b3:e <:e", ""),
  // ── GROOVE L4 장르 그루브 · 싱코페이션 · 필인 ──
  G("FK-01", "g4", "funk", 3, "펑크 고스트 그루브", "E,", "straight", "I7", "R:s x:s R:s -:s 8:s -:s b7:s 5:s R:s x:s R:s x:s b7:s 8:s -:e", "x는 왼손으로 줄을 살짝 눌러 음정 없는 소리. 진짜 음은 또렷하게"),
  G("FK-02", "g4", "funk", 3, "펑크 마이너 16분", "A", "straight", "im7", "R:e -:s R:s x:s R:s b7:s 8:s -:e. R:s b3:s 4:s x:s 5:s", ""),
  G("FK-03", "g4", "funk", 4, "펑크 16분 하강", "G", "straight", "I7", "R:s -:s -:s R:s -:s R:s 5:s -:s b7:s 8:s -:s 8:s b7:s 5:s 4:s b3:s", ""),
  G("FK-04", "g4", "funk", 4, "펑크 고스트 연결", "D", "straight", "im7", "R:s R:s x:s 8:s R:s x:s b7:s 5:s b3:s x:s 4:s #4:s 5:e -:e", ""),
  G("RB-03", "g4", "rnb", 3, "R&B ii–V 싱코페이션", "Eb", "straight", "iim7 V7", "R:q b7:e. 8:s -:e 5:e b3:e 4:e | R:q b7:e. 8:s -:e 5:e 3:e <:e", ""),
  G("RB-05", "g4", "rnb", 4, "R&B 16분 고스트", "G", "straight", "im7", "R:e -:s R:s b7:e 8:e -:s 5:s b3:e 4:s x:s 5:e", ""),
  G("RG-01", "g4", "reggae", 3, "레게 원 드롭", "A", "straight", "i", "-:q R:e. R:s 5:q b3:e R:e", "1박을 비우고 들어감. 드럼의 3박 킥에 무게를"),
  G("RG-03", "g4", "reggae", 3, "레게 i–♭VII", "G", "straight", "i ♭VII", "R:e -:e R:e 5:e b7:e 8:q -:e | R:e -:e R:e 5:e 3:e R:q -:e", ""),
  G("RG-04", "g4", "reggae", 4, "레게 2박 쉬고", "E", "straight", "i", "-:h R:e. b3:s 5:e R:e", ""),
  G("DS-02", "g4", "disco", 3, "디스코 16분 옥타브", "E,", "straight", "im7", "R:s 8:s R:e R:s 8:s R:e R:s 8:s R:e b7:e 8:e", ""),
  G("DS-04", "g4", "disco", 3, "디스코 i–♭VII 접근음", "D", "straight", "i ♭VII", "R:e 8:e R:e 8:e R:e 8:e R:e 8:e | R:e 8:e R:e 8:e 5:e 8:e <<:e <:e", ""),
  G("RK-05", "g4", "rock", 3, "록 16분 + 연결", "D", "straight", "I", "R:s R:s R:e R:s R:s R:e 5:e 8:e b7:e 5:e", ""),
  G("RK-02", "g4", "rock", 3, "록 I–♭VII/IV", "A", "straight", "I ♭VII/IV", "R:e R:e R:e R:e R:e R:e 5:e R:e | R:e R:e R:e R:e R:e R:e R:e R:e", ""),
  G("PP-03", "g4", "pop", 3, "팝 16분 싱코페이션 I–V–vi–IV", "D", "straight", "I V vi IV", "R:e. R:s 5:e R:e 8:e R:e 5:e <:e | R:e. R:s 5:e R:e 8:e R:e 5:e <:e | R:e. R:s 5:e R:e 8:e R:e 5:e <:e | R:e. R:s 5:e R:e 8:e R:e 5:e <:e", ""),
  G("PP-05", "g4", "pop", 3, "팝 vi–IV–I–V", "E", "straight", "vi IV I V", "R:e R:e 8:e R:e 5:e R:e 8:e <:e | R:e R:e 8:e R:e 5:e R:e 8:e <:e | R:e R:e 8:e R:e 5:e R:e 8:e <:e | R:e R:e 8:e R:e 5:e R:e 8:e <:e", ""),
  G("TA-02", "g4", "blues", 3, "블루스 턴어라운드", "E", "shuffle", "I7 V7", "R:q 3:q 4:q #4:q | R:q b7:q 5:q >:q", "12마디 끝 두 마디. 반음씩 올라가 V로"),
  G("SH-03", "g4", "blues", 3, "셔플 I–IV 리프", "G", "shuffle", "I7 IV7", "R:q. R:e 5:e 6:e b7:e 5:e | R:q. R:e 5:e 6:e b7:e 5:e", ""),
  G("FS-01", "g4", "fill", 2, "필인 · 스케일 올라가기", "G", "straight", "I", "R:q R:q 3:e 5:e 6:e 7:e", "마지막 두 박에서 다음 마디 근음으로"),
  G("FC-01", "g4", "fill", 2, "필인 · 반음 올라가기", "E", "straight", "I", "R:h 5:e #5:e 6:e b7:e", ""),
  G("FO-01", "g4", "fill", 3, "필인 · 16분 옥타브", "A", "straight", "i", "R:h R:s 8:s R:s 8:s R:s 8:s b7:s 8:s", ""),
  G("FP-02", "g4", "fill", 3, "필인 · 펜타 16분", "E", "straight", "im7", "R:q R:q b3:s 4:s 5:s b7:s 8:s b7:s 5:s 4:s", ""),

  // ── 오른손 핑거·피크(RHYTHM L0 피지컬 기초) / GROOVE 기법(Muting / Ghost Note) ──
  R0("TF-01", "r0", "finger", 1, "두 손가락 교대 8분(검지·중지)", "A", "straight", "I", "R:e R:e R:e R:e R:e R:e R:e R:e", "검지·중지를 번갈아. 한 손가락으로 연속 두 번 치지 않기"),
  R0("TF-02", "r0", "finger", 2, "레이킹(줄 넘을 때 같은 손가락)", "A", "straight", "I", "R:e 5:e 8:e 5:e R:e 5:e 8:e 5:e", "가는 줄로 넘어갈 때 같은 손가락이 미끄러지듯 다음 줄로"),
  R0("TF-03", "r0", "pick", 1, "피크 다운피킹 8분", "E,", "straight", "I", "R:e R:e R:e R:e R:e R:e R:e R:e", "모두 다운. 록·펑크 록의 단단한 소리"),
  R0("TF-04", "r0", "pick", 2, "피크 교대 16분", "E,", "straight", "I", "R:s R:s R:s R:s R:s R:s R:s R:s R:s R:s R:s R:s R:s R:s R:s R:s", "다운·업 교대, 다운과 업의 크기를 같게"),
  R0("TF-05", "r0", "finger", 2, "줄 건너기 근음–옥타브", "G", "straight", "I IV", "R:e 8:e R:e 8:e R:e 8:e R:e 8:e | R:e 8:e R:e 8:e R:e 8:e R:e 8:e", "두 줄을 건너뛰어도 소리 크기를 같게"),
  G("TM-01", "muting", "mute", 1, "쉼표에서 소리 끊기", "A", "straight", "I", "R:e -:e R:e -:e R:e -:e R:e -:e", "개방 A는 왼손 손가락을 살짝 얹어 끊음"),
  G("TM-02", "muting", "mute", 2, "스타카토 · 레가토 번갈아", "C", "straight", "I", "R:q. -:e R:e -:e R:q", "길게 울릴 음과 짧게 끊을 음을 구분"),
  G("TM-03", "muting", "mute", 2, "오른손 엄지 앵커 뮤트", "E,", "straight", "i", "R:e 8:e R:e 8:e b7:e 8:e 5:e 8:e", "높은 줄을 칠 때 엄지로 낮은 줄을 눌러 울림을 막음"),
  G("TM-04", "muting", "mute", 3, "16분 짧게 끊기", "D", "straight", "I", "R:s -:s -:e R:s -:s -:e 5:s -:s -:e 8:s -:s -:e", "치자마자 왼손 힘을 빼 소리를 끊음"),
  G("TG-01", "ghost", "ghost", 2, "8분 사이 16분 고스트", "A", "straight", "I", "R:e x:s R:s R:e x:s R:s R:e x:s R:s R:e x:s R:s", "고스트(x)는 왼손으로 줄을 살짝 눌러 음정 없는 '툭' 소리"),
  G("TG-02", "ghost", "ghost", 2, "고스트 2개로 박 밀기", "A", "straight", "I", "R:q x:s x:s R:e R:q x:s x:s R:e", "2박·4박 앞의 고스트 두 개가 &의 음을 끌어 줌"),
  G("TG-03", "ghost", "ghost", 3, "16분 고스트 채우기", "E,", "straight", "i", "R:s x:s x:s R:s R:s x:s x:s R:s R:s x:s x:s R:s R:s x:s x:s R:s", "오른손은 16분을 계속, 소리 나는 음만 왼손을 꾹 누름"),
  G("TG-04", "ghost", "ghost", 3, "근음–옥타브 고스트", "A", "straight", "i", "R:s x:s 8:s x:s R:s x:s 8:s x:s R:s x:s 8:s x:s R:s x:s 8:s x:s", ""),

  // ── BASSLINE 워킹 베이스 코스(7단계) ──
  W("W2-01", "w1", 1, "2-feel 근음–5음 I–vi–ii–V", "F", "Imaj7 vim7 iim7 V7", "R:h 5:h | R:h 5:h | R:h 5:h | R:h <:h", "2분음표로 근음·5음. 마지막 박은 다음 근음 반음 아래"),
  W("W2-02", "w1", 1, "2-feel ii–V–I", "Bb", "iim7 V7 Imaj7 Imaj7", "R:h _5:h | R:h _5:h | R:h 5:h | R:h <:h", ""),
  W("W2-05", "w1", 1, "2-feel 블루스 4마디", "F", "I7 IV7 I7 V7", "R:h 5:h | R:h 5:h | R:h 3:h | R:h <:h", ""),
  W("WC-01", "w2", 1, "4분 코드톤 R–3–5–7", "F", "Imaj7 IVmaj7", "R:q 3:q 5:q 7:q | R:q 3:q 5:q 3:q", "코드톤만으로 걷기. 모든 음을 같은 길이로"),
  W("WC-02", "w2", 2, "코드톤 ii–V–I", "C", "iim7 V7 Imaj7 Imaj7", "R:q b3:q 5:q b7:q | R:q 3:q 5:q b7:q | R:q 3:q 5:q 7:q | 8:q 5:q 3:q <:q", ""),
  W("WC-03", "w2", 2, "R–3–5–3 I–vi–ii–V", "Bb", "Imaj7 vim7 iim7 V7", "R:q 3:q 5:q 3:q | R:q b3:q 5:q b3:q | R:q b3:q 5:q b3:q | R:q 3:q 5:q <:q", ""),
  W("WS-01", "w3", 1, "스케일 걷기 R–2–3–5", "C", "Imaj7", "R:q 2:q 3:q 5:q | 6:q 5:q 3:q 2:q", "스케일 음으로 이어 걷기"),
  W("WS-02", "w3", 2, "스케일 걷기 ii–V", "F", "iim7 V7", "R:q 2:q b3:q 4:q | R:q 2:q 3:q 5:q", ""),
  W("WS-04", "w3", 2, "스케일 걷기 ii–V–I", "G", "iim7 V7 Imaj7 Imaj7", "R:q 2:q b3:q 5:q | R:q 2:q 3:q 4:q | R:q 2:q 3:q 5:q | 6:q 5:q 3:q 2:q", ""),
  W("WX-01", "w4", 2, "크로매틱 접근 I–vi–ii–V", "F", "Imaj7 VI7 iim7 V7", "R:q 3:q 5:q <:q | R:q 3:q 5:q <:q | R:q b3:q 5:q <:q | R:q 3:q 5:q <:q", "4박에 다음 근음 반음 아래. 들어가는 음이 다음 코드를 예고함"),
  W("WX-02", "w4", 3, "크로매틱 위·아래 섞기", "C", "iim7 V7 Imaj7 Imaj7", "R:q 2:q b3:q <:q | R:q 5:q 3:q <:q | R:q 3:q 5:q 6:q | 5:q 3:q 2:q >:q", ""),
  W("WX-03", "w4", 2, "크로매틱 I7–IV7", "Bb", "I7 IV7", "R:q 3:q 5:q <:q | R:q 3:q 5:q >:q", ""),
  W("WB-01", "w5", 2, "블루스 워킹 I–IV", "F", "I7 IV7", "R:q 3:q 5:q 6:q | R:q 3:q 5:q <:q", ""),
  W("WB-05", "w5", 3, "블루스 워킹 턴어라운드", "F", "I7 V7", "R:q 3:q 4:q #4:q | R:q b7:q 5:q <:q", ""),
  W("WB-12", "w5", 3, "12마디 블루스 워킹", "F", "I7 IV7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7", "R:q 3:q 5:q <:q | R:q 3:q 5:q <:q | R:q 3:q 5:q 6:q | R:q 3:q 5:q <:q | R:q 3:q 5:q 6:q | R:q 3:q 5:q <:q | R:q 3:q 5:q 6:q | R:q 3:q 5:q <:q | R:q 3:q 5:q <:q | R:q 3:q 5:q <:q | R:q 3:q 5:q <:q | R:q 3:q 5:q <:q", "12마디를 쉬지 않고. 마디 끝마다 다음 코드로 반음 접근"),
  W("M2-02", "w6", 2, "ii–V–I 스케일 + 접근", "F", "iim7 V7 Imaj7 Imaj7", "R:q 2:q b3:q 4:q | R:q 2:q 3:q <:q | R:q _7:q _6:q _5:q | _3:q _5:q _6:q <:q", ""),
  W("M2-05", "w6", 3, "ii–V–I 코드톤 + 크로매틱", "Eb", "iim7 V7 Imaj7 Imaj7", "R:q b3:q 4:q <:q | R:q 3:q 5:q <:q | R:q 2:q 3:q 5:q | 6:q 5:q 3:q <:q", ""),
  W("N2-01", "w6", 3, "마이너 ii–V–i", "A", "iiø7 V7♭9 im7 im7", "R:q b3:q b5:q b7:q | R:q 3:q 5:q <:q | R:q b3:q 5:q b7:q | 8:q 5:q b3:q <:q", ""),
  W("SP-01", "w6", 2, "I–vi–ii–V 워킹", "C", "Imaj7 vim7 iim7 V7", "R:q 3:q 5:q <:q | R:q b3:q 5:q <:q | R:q b3:q 5:q <:q | R:q 3:q 5:q <:q", ""),
  W("WV-01", "w7", 3, "스킵 8분(4박 &)", "F", "I7 IV7", "R:q 3:q 5:q. x:e | R:q 3:q 5:q <:q", "4박 뒤에 고스트 8분을 넣어 '스킵'. 드럼의 라이드 리듬과 같이"),
  W("WV-02", "w7", 3, "2박 스킵 + 고스트", "Bb", "iim7 V7 Imaj7 Imaj7", "R:q x:e b3:e 5:q <:q | R:q 3:q x:e 5:e <:q | R:q 3:q 5:q 6:q | 5:q x:e 3:e 2:q <:q", ""),
  W("WV-03", "w7", 4, "셋잇단 장식 워킹", "C", "Imaj7 vim7 iim7 V7", "R:q 3:q 5:t 6:t 5:t <:q | R:q b3:q 5:q <:q | R:q b3:q 5:t 4:t b3:t <:q | R:q 3:q 5:q <:q", "셋잇단 장식 뒤에도 4박 머리가 밀리지 않게"),

  // ── SLAP L1 엄지(Thumb) ──
  S("SL1-01", "s1", "thumb", 1, "엄지 4분 개방 E", "E,", "I", "R:qT R:qT R:qT R:qT", "엄지 옆면으로 줄을 때리고 바로 튕겨 나옴. 손목 회전으로"),
  S("SL1-02", "s1", "thumb", 1, "엄지 8분 개방 E", "E,", "I", "R:eT R:eT R:eT R:eT R:eT R:eT R:eT R:eT", "8개 음의 크기를 같게. 팔이 아니라 손목으로"),
  S("SL1-03", "s1", "thumb", 2, "엄지 근음–5음", "A", "I", "R:eT R:eT 5:eT 5:eT R:eT R:eT 5:eT 5:eT", "4·3번 줄을 오가며 엄지로만"),
  S("SL1-04", "s1", "thumb", 2, "엄지 E–A–D 줄 이동", "E,", "I IV ♭VII IV", "R:qT R:qT R:qT R:qT | R:qT R:qT R:qT R:qT | R:qT R:qT R:qT R:qT | R:qT R:qT R:qT R:qT", "줄을 바꿔도 같은 소리. 맞는 줄만 때림"),
  // ── SLAP L2 엄지 + 팝 옥타브 ──
  S("SL2-01", "s2", "octave", 1, "엄지–팝 옥타브 8분", "E,", "I", "R:eT 8:eP R:eT 8:eP R:eT 8:eP R:eT 8:eP", "엄지로 근음, 검지(또는 중지)로 옥타브를 걸어 당겨 튕김"),
  S("SL2-02", "s2", "octave", 2, "엄지 두 번 + 팝", "E,", "I", "R:eT R:eT 8:eP R:eT R:eT R:eT 8:eP R:eT", ""),
  S("SL2-03", "s2", "octave", 2, "옥타브 진행 E–G–A", "E,", "i ♭III IV IV", "R:eT 8:eP R:eT 8:eP R:eT 8:eP R:eT 8:eP | R:eT 8:eP R:eT 8:eP R:eT 8:eP R:eT 8:eP | R:eT 8:eP R:eT 8:eP R:eT 8:eP R:eT 8:eP | R:eT 8:eP R:eT 8:eP R:eT 8:eP R:eT 8:eP", "옥타브 손 모양을 그대로 옮김"),
  S("SL2-04", "s2", "octave", 3, "엄지–팝 ♭7 섞기", "A", "I7", "R:eT 8:eP R:eT 8:eP b7:eT 8:eP 5:eT 8:eP", "♭7·5음도 엄지, 옥타브는 팝"),
  // ── SLAP L3 고스트·해머·풀 ──
  S("SL3-01", "s3", "ghost", 2, "엄지 고스트 16분", "E,", "i", "R:sT x:sT 8:sP x:sT R:sT x:sT 8:sP x:sT R:sT x:sT 8:sP x:sT R:sT x:sT 8:sP x:sT", "x는 왼손으로 뮤트한 채 엄지로 때림. 16분 격자를 유지"),
  S("SL3-02", "s3", "hammer", 2, "엄지 + 해머온", "E,", "i", "R:sT b3:sh R:sT x:sT 8:sP R:sT b3:sh R:sT R:sT b3:sh R:sT x:sT 8:sP x:sT b7:sT 8:sP", "엄지로 친 뒤 왼손 해머로 ♭3(같은 줄 3프렛)"),
  S("SL3-03", "s3", "pull", 3, "팝 + 풀오프", "A", "im7", "R:sT x:sT 8:sP b7:sp R:sT x:sT 8:sP b7:sp R:sT x:sT 8:sP b7:sp 5:sT x:sT 8:sP x:sT", "팝한 옥타브에서 왼손을 당겨 ♭7로(풀오프)"),
  S("SL3-04", "s3", "ghost", 3, "고스트 + 팝 8분 그루브", "E,", "I7", "R:eT x:sT 8:sP R:eT x:sT 8:sP b7:eT x:sT 8:sP 5:eT x:sT 8:sP", ""),
  // ── SLAP L4 펑크·디스코 슬랩 그루브 ──
  S("SL4-01", "s4", "funk", 3, "펑크 슬랩 E7", "E,", "I7", "R:sT -:s x:sT R:sT 8:sP -:s R:sT x:sT b7:sT -:s 8:sP x:sT 5:sT b7:sT 8:sP -:s", "16분 쉼표에서 소리를 끊고, 엄지·팝 크기를 맞춤"),
  S("SL4-02", "s4", "funk", 4, "펑크 슬랩 2마디 i–iv", "A", "im7 ivm7", "R:sT x:sT 8:sP R:sT -:s R:sT b7:sT 8:sP R:sT x:sT b3:sh 4:sT 5:sT x:sT 8:sP x:sT | R:sT x:sT 8:sP R:sT -:s R:sT b7:sT 8:sP R:sT x:sT 8:sP b7:sp 5:sT x:sT b3:sT <:sT", ""),
  S("SL4-03", "s4", "disco", 3, "디스코 슬랩 옥타브", "G", "Imaj7 IVmaj7", "R:eT 8:eP R:eT 8:eP R:eT 8:eP 5:eT 8:eP | R:eT 8:eP R:eT 8:eP R:eT 8:eP 5:eT <:eT", "4박 킥 위에서 옥타브 팝을 오픈 햇과 같이", "straight"),
  S("SL4-04", "s4", "disco", 4, "디스코 슬랩 16분 옥타브", "E,", "im7", "R:sT 8:sP R:eT R:sT 8:sP R:eT R:sT 8:sP R:eT b7:eT 8:eP", "")
];

export const LINE_TOPICS = {
  groove: GENRE_NAMES,
  walk: { w1: "1 · 2-feel(2분 근음·5음)", w2: "2 · 4분 코드톤", w3: "3 · 스케일로 걷기", w4: "4 · 크로매틱 접근음", w5: "5 · 12마디 블루스 워킹", w6: "6 · ii–V–I 워킹", w7: "7 · 리듬 변형(스킵·고스트·셋잇단)" },
  slap: { thumb: "엄지", octave: "엄지 + 팝 옥타브", ghost: "고스트", hammer: "해머온", pull: "풀오프", funk: "펑크", disco: "디스코" },
  tech: { finger: "핑거(교대·레이킹)", pick: "피크", mute: "뮤팅", ghost: "고스트 노트" }
};

// ── BASSLINE 진행(코드 진행 위에서 베이스라인 만들기) ──
// [아이디, 이름, 진행, 리듬 스타일, 기본 키]
export const PROGS = [
  ["v-I", "메이저 한 코드(I)", "I I I I", "straight", "A"],
  ["v-i", "마이너 한 코드(i)", "im7 im7 im7 im7", "rnb", "E,"],
  ["v-I7", "도미넌트 한 코드(I7)", "I7 I7 I7 I7", "funk", "E,"],
  ["v-rock", "록 한 코드", "I I I I", "rock", "E,"],
  ["p-14", "I–IV", "I IV I IV", "straight", "C"],
  ["p-15", "I–V", "I V I V", "straight", "G"],
  ["p-145", "I–IV–V–I", "I IV V I", "rock", "A"],
  ["p-1564", "I–V–vi–IV", "I V vi IV", "straight", "C"],
  ["p-6415", "vi–IV–I–V", "vi IV I V", "straight", "G"],
  ["p-minor", "i–♭VII–♭VI–♭VII", "i ♭VII ♭VI ♭VII", "rock", "A"],
  ["p-1625", "I–vi–ii–V", "Imaj7 vim7 iim7 V7", "straight", "F"],
  ["p-blues", "12마디 블루스", "I7 IV7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7", "shuffle", "A"],
  ["p-251", "메이저 ii–V–I", "iim7 V7 Imaj7 Imaj7", "swing", "C"],
  ["p-m251", "마이너 ii–V–i", "iiø7 V7♭9 im7 im7", "swing", "A"],
  ["p-mblues", "마이너 블루스", "im7 im7 im7 im7 ivm7 ivm7 im7 im7 ♭VI7 V7 im7 V7", "shuffle", "A"]
];
export const LEVEL_PROGS = {
  bl1: ["v-I", "v-i", "v-I7", "v-rock"],
  bl2: ["p-14", "p-15", "p-145", "p-1564", "p-6415", "p-minor"],
  bl3: ["p-145", "p-1564", "p-6415", "p-minor", "p-blues", "p-1625"],
  bl4: ["p-1625", "p-251", "p-m251", "p-blues", "p-mblues", "p-1564"]
};
// 박마다 칠 음 패턴(4박): R 3 5 7 8 app(다음 근음 반음 아래) -(쉼)
export const PATTERNS = {
  "root-q": { name: "근음 4분", beats: ["R", "R", "R", "R"] },
  "root-h": { name: "근음 2분", beats: ["R", "-", "R", "-"], half: true },
  "root-e": { name: "근음 8분", beats: ["R", "R", "R", "R"], eighth: true },
  r5: { name: "근음–5음", beats: ["R", "5", "R", "5"] },
  r5r: { name: "근음–근음–5음–근음", beats: ["R", "R", "5", "R"] },
  r58: { name: "근음–5음–옥타브–5음", beats: ["R", "5", "8", "5"] },
  r8: { name: "근음–옥타브", beats: ["R", "8", "R", "8"] },
  r353: { name: "R–3–5–3", beats: ["R", "3", "5", "3"] },
  r357: { name: "R–3–5–7", beats: ["R", "3", "5", "7"] },
  r35a: { name: "R–3–5–접근음", beats: ["R", "3", "5", "app"] },
  r58a: { name: "R–5–8–접근음", beats: ["R", "5", "8", "app"] },
  r5a: { name: "R–5–R–접근음", beats: ["R", "5", "R", "app"] }
};
// 과제 → 쓸 패턴
export const TASK_PATTERNS = {
  progression: ["root-q", "root-h", "root-e"],
  "root-fifth": ["r5", "r5r"],
  "octave-line": ["r8", "r58"],
  "chord-tones": ["r353", "r357"],
  approach: ["r5a", "r58a", "r35a"]
};
