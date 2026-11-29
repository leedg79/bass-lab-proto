// 반주와 함께 치기(규칙, v2.12.0 재편): 스케일마다 대표 반주 2~3개(장르별 백킹 묶음의 진행·리듬)
// 각 마디 → { scaleId, rootPc } (스케일 근음), 코드톤은 마디 코드에서
// S4 코드톤: 마디 코드 종류에 맞는 코드톤(3음 또는 4음)을 그 코드 근음 기준으로
import { buildBacking, QUALITY, PROGRESSIONS, STYLES } from "../../audio/backing.js";
import { SCALES } from "../../theory/scales.js";

const mod = n => ((n % 12) + 12) % 12;
const keyRoot = scaleId => (b, key) => ({ scaleId, rootPc: key });
const chordRoot = scaleId => b => ({ scaleId, rootPc: b.rootPc });
// 코드 종류 → 코드톤 스케일 아이디(theory/scales.js)
const CT = { "": "maj", m: "min", "7": "dom7", maj7: "maj7", m7: "m7", "ø7": "m7b5", "7♭9": "dom7" };
const chordTone = b => ({ scaleId: CT[b.quality] || "maj", rootPc: b.rootPc });
const minor251 = top => (b, key) => (b.quality === "7♭9" ? { scaleId: "harmonic-minor", rootPc: key } : { scaleId: top, rootPc: key });
const modeOf = (b, key) => {
  const d = mod(b.rootPc - key);
  if (b.quality === "7") return "mixolydian";
  if (b.quality === "maj7" || b.quality === "") return d === 5 ? "lydian" : "ionian";
  if (b.quality === "ø7") return "locrian";
  return d === 4 ? "phrygian" : d === 9 ? "aeolian" : "dorian";
};
const modes = (b, key) => ({ scaleId: modeOf(b, key), rootPc: b.rootPc });

const E = (prog, style, map, tip) => ({ prog, style, map, tip });
export const SCALE_BACKINGS = {
  "minor-penta": [
    E("blues12", "shuffle", keyRoot("minor-penta"), "같은 마이너 펜타 블록에서, 코드가 바뀌면 그 코드의 근음·3음(주황)에 착지"),
    E("minor-blues", "shuffle", keyRoot("minor-penta"), "♭VI7·V7 마디에서는 주황(코드톤)으로 착지해 진행감을 살림"),
    E("rock", "rock", keyRoot("minor-penta"), "I–♭VII–IV 록 진행 위에서 마이너 펜타 하나로")
  ],
  "major-penta": [
    E("blues12", "shuffle", chordRoot("major-penta"), "A7에서는 A 메이저 펜타, D7에서는 D 메이저 펜타처럼 코드 근음 기준으로 모양을 옮김"),
    E("pop", "straight", keyRoot("major-penta"), "한 모양 안에서 코드마다 근음·3음을 골라 착지")
  ],
  blues: [
    E("blues12", "shuffle", keyRoot("blues"), "♭5(블루 노트)는 지나가는 음으로, 착지는 코드톤"),
    E("minor-blues", "slow-blues", keyRoot("blues"), "느린 12/8에서 블루 노트를 길게 끌지 말고 3음·근음으로 풀기")
  ],
  major: [
    E("pop", "straight", keyRoot("major"), "같은 메이저 스케일, 코드가 바뀔 때 코드톤(주황)으로 착지"),
    E("1625", "swing", keyRoot("major"), "4마디 순환, 마디 첫 박에 코드톤"),
    E("major251", "bossa", keyRoot("major"), "ii–V–I 보사노바, 7음→3음으로 반음 이어가기")
  ],
  "natural-minor": [
    E("minor251", "swing", minor251("natural-minor"), "V7에서만 하모닉 마이너(7음이 반음 올라감)로 바꿈"),
    E("rock-minor", "rock", keyRoot("natural-minor"), "i–♭VII–♭VI–♭VII 위 내추럴 마이너 하나로")
  ],
  "harmonic-minor": [
    E("minor251", "swing", minor251("harmonic-minor"), "하모닉 마이너의 ♭6–7(증2도)을 V7(♭9)에서 강조"),
    E("metal-aeolian", "metal", (b, key) => ({ scaleId: mod(b.rootPc - key) === 10 ? "natural-minor" : "harmonic-minor", rootPc: key }), "메탈 진행 위 하모닉 마이너(네오클래식 색깔) · ♭VII 마디만 내추럴 마이너")
  ],
  "melodic-minor": [
    E("minor251", "bossa", minor251("melodic-minor"), "im7에서 멜로딕 마이너(6·7음이 올라감), V7에서는 하모닉 마이너"),
    E("minor-blues", "slow-blues", (b, key) => (mod(b.rootPc - key) === 0 ? { scaleId: "melodic-minor", rootPc: key } : { scaleId: "natural-minor", rootPc: key }), "i 마디만 멜로딕 마이너, 나머지는 내추럴 마이너")
  ],
  ionian: [
    E("pop", "straight", keyRoot("ionian"), "아이오니안 = 메이저 스케일, 코드마다 코드톤 착지"),
    E("major251", "swing", modes, "ii–V–I · 같은 음이지만 코드 근음 기준 모드 이름(도리안→믹솔리디안→아이오니안)과 착지음이 바뀜"),
    E("1625", "swing", modes, "I–vi–ii–V 모드 전환 · vi는 에올리안, ii는 도리안")
  ],
  dorian: [
    E("dorian-vamp", "funk", (b) => ({ scaleId: b.quality === "m7" ? "dorian" : "mixolydian", rootPc: b.rootPc }), "im7은 도리안(6음이 색깔음), IV7은 믹솔리디안"),
    E("dorian-vamp", "rnb", (b) => ({ scaleId: b.quality === "m7" ? "dorian" : "mixolydian", rootPc: b.rootPc }), "R&B 그루브에서 도리안 6음을 길게"),
    E("ns-2-3", "neo-soul", modes, "ii7은 도리안, iii7은 프리지안 · 반음 차이(♭2)를 느끼며")
  ],
  phrygian: [
    E("metal-phrygian", "metal", keyRoot("phrygian"), "i–♭II 메탈 리프 위 프리지안, ♭2를 강조"),
    E("ns-2-3", "neo-soul", modes, "iii7 마디의 프리지안(♭2)과 ii7 마디의 도리안 비교")
  ],
  lydian: [
    E("lydian-vamp", "smooth-jazz", keyRoot("lydian"), "Imaj7–II7 위 리디안, ♯4가 II7의 3음"),
    E("ns-4-3-6", "neo-soul", modes, "IVmaj7 마디가 리디안(♯4)")
  ],
  mixolydian: [
    E("mixo-vamp", "funk", (b) => ({ scaleId: b.quality === "7" ? "mixolydian" : "ionian", rootPc: b.rootPc }), "I7은 믹솔리디안, ♭VII는 같은 음을 ♭VII 근음 기준 아이오니안으로"),
    E("blues12", "shuffle", chordRoot("mixolydian"), "블루스의 세 도미넌트 코드마다 그 근음의 믹솔리디안"),
    E("funk-i9", "funk", keyRoot("mixolydian"), "한 코드 뱀프에서 ♭7과 9를 길게")
  ],
  aeolian: [
    E("rock-minor", "rock", keyRoot("aeolian"), "i–♭VII–♭VI–♭VII 위 에올리안, ♭6을 강조"),
    E("metal-aeolian", "metal", keyRoot("aeolian"), "메탈 i–♭VI–♭VII 위 에올리안")
  ],
  locrian: [
    E("locrian-vamp", "metal", keyRoot("locrian"), "iø7–♭IImaj7 위 로크리안, ♭5가 코드톤")
  ],
  // S4 코드톤: 마디 코드의 코드톤(트라이어드면 3음, 7th면 4음)
  maj: [E("pop", "straight", chordTone, "메이저·마이너 트라이어드 코드톤(근음·3음·5음)만으로"), E("pop-1645", "half-time", chordTone, "코드가 바뀔 때 가장 가까운 코드톤으로")],
  min: [E("pop-6415", "straight", chordTone, "vi(마이너)에서 시작하는 진행, 마이너 3음을 착지음으로"), E("rock-minor", "rock", chordTone, "i–♭VII–♭VI–♭VII 트라이어드 코드톤")],
  maj7: [E("1625", "swing", chordTone, "maj7 코드의 7음(근음 반음 아래)을 찾기"), E("rnb-1-4", "rnb", chordTone, "Imaj7–IVmaj7, 두 코드의 7음 비교")],
  dom7: [E("blues12", "shuffle", chordTone, "도미넌트7의 ♭7과 3음(트라이톤)"), E("jazz-blues", "swing", chordTone, "재즈 블루스, 마디마다 3음·7음으로 이어가기")],
  m7: [E("major251", "swing", chordTone, "iim7의 7음 → V7의 3음 → Imaj7의 7음(반음씩 내려감)"), E("ns-2-3", "neo-soul", chordTone, "m7 두 개를 오가며 코드톤 비교")],
  m7b5: [E("minor251", "swing", chordTone, "iiø7의 ♭5, V7의 3음, im7의 ♭3")]
};

const SCALE_NAME = id => (SCALES[id] ? SCALES[id].name : id);
export function entriesFor(scaleIds) {
  const out = [];
  for (const sc of scaleIds) (SCALE_BACKINGS[sc] || []).forEach((e, i) => out.push({ ...e, id: `${sc}/${i}`, scale: sc, name: `${SCALE_NAME(sc)} · ${PROGRESSIONS[e.prog].name} · ${STYLES[e.style]}` }));
  return out;
}

// 진행 전체: 마디마다 코드·스케일·코드톤
export function chordScalePlan(entry, key) {
  const song = buildBacking({ prog: entry.prog, key, style: entry.style }, () => 0.5);
  return {
    name: entry.name, tip: entry.tip, prog: entry.prog, style: entry.style,
    bars: song.bars.map(b => {
      const m = entry.map(b, key);
      const tones = new Set(QUALITY[b.quality].slice(0, 4).map(x => mod(b.rootPc + x)));
      return { name: b.name, rootPc: b.rootPc, quality: b.quality, scaleId: m.scaleId, scaleRoot: m.rootPc, tones };
    })
  };
}
export const scaleNameOf = SCALE_NAME;
