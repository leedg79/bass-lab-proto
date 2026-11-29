// 코드 멜로디(C5): 저작권이 끝난 곡을 멜로디가 맨 윗음인 운지로 배치해 오선+TAB으로 보여 주고 함께 연주
// "듣기" = 앱이 연주, "따라 치기" = 소리 없이 클릭과 강조만. 따라 치기로 끝까지 가면 완료 1회

import { TUNES, KEYS, LEVELS, tuneData, arrange } from "./melody-core.js";
import { applyMarks, scoreRef } from "../../render/marks.js";
import { getAudioContext } from "../../audio/context.js";
import { scoreSvg } from "../../render/score.js";
import { playLick, stopLick } from "../../audio/lick-player.js";
import { getSetting, setSetting } from "../../core/storage.js";
import { segHtml, bindPicker, readSel, makeStore } from "../scales/common.js";
import { followTarget, midiAt } from "../../eval/targets.js";

const store = makeStore("basslab:cm1");
export const clearFinder = () => store.clear();
const FLATS = [5, 10, 3, 8, 1, 6];

export function settingsHtml() {
  return `
    <div class="field"><label>키</label>${segHtml("cmKey", KEYS, getSetting("cm.key", 0))}</div>
    <div class="field" style="margin-top:14px"><label>레벨</label>${segHtml("cmLv", LEVELS, getSetting("cm.level", 1))}</div>
    <p class="muted small" style="margin:4px 0 0">같은 곡을 레벨 1 트라이어드 → 2 경과 코드(7th·부속 도미넌트) → 3 텐션(9·13)으로 편곡. 코드는 4분음표 이상 음에서만 바뀌고, 그 음은 멜로디가 맨 윗음인 운지(4프렛 안·손가락 4개). 8분음표는 멜로디만. "따라 치기"로 곡 끝까지 가면 완료 1회</p>`;
}
export function bindSettings(root) { bindPicker(root, "cmKey"); bindPicker(root, "cmLv"); }
export function readSettings(root) {
  const key = Number(readSel(root, "cmKey", "v")) || 0;
  const level = Number(readSel(root, "cmLv", "v")) || 1;
  setSetting("cm.key", key); setSetting("cm.level", level);
  return { key, level };
}

export function mount(container, api) {
  const s0 = api.getActive();
  const o = s0.options || {};
  const tunes = (s0.topics || []).filter(t => TUNES[t]);
  const list = tunes.length ? tunes : ["twinkle"];
  let st = store.load(s0.id) || { n: 0, units: 0, bpm: 70, level: o.level || 1 };
  const build = () => arrange(tuneData(list[st.n % list.length], o.key || 0, st.level || 1));
  let song = build();
  // 연주 평가: 마디가 끝나면 그 마디에서 틀리거나 놓친 음을 악보에 빨갛게
  const marks = new Map();
  let barT = [];
  let mode = null;

  container.innerHTML = `
    <div class="nf cm">
      <div class="nf-meta"><span id="cmTitle"></span><span id="cmProg"></span></div>
      <div class="seg" id="cmLevels" style="margin:6px 0">${LEVELS.map(([v, n]) => `<button type="button" data-lv="${v}">${n}</button>`).join("")}</div>
      <div class="tab-wrap score-wrap" id="cmScore"></div>
      <div class="ctl-dock">
      <div class="ed-actions" style="margin-top:10px">
        <button class="btn" id="cmListen" type="button">▶ 듣기</button>
        <button class="btn primary" id="cmFollow" type="button">따라 치기</button>
      </div>
      <div class="bf-controls"><div class="bpm-row">
        <button type="button" data-bpm="-5">−5</button>
        <div class="bpm-val"><b id="cmBpm">${st.bpm}</b><span>BPM</span></div>
        <button type="button" data-bpm="5">+5</button>
        <button type="button" class="btn small" id="cmNext">다음 곡</button>
      </div></div>
      </div>
      <p class="muted small nf-foot">노랑 = 지금 칠 음. 위쪽 숫자 묶음(동시음)이 코드, 맨 위 음이 멜로디. 처음 4박은 준비 클릭</p>
    </div>`;
  const $ = s => container.querySelector(s);
  const running = () => { const s = api.getActive(); return !!s && s.status === "running"; };
  const persist = () => store.save(s0.id, st);
  const paint = (active = -1) => { scoreSvg($("#cmScore"), song.events, { chords: song.chordMarks, ticks: song.ticks, flats: FLATS.includes(song.key), active }); applyMarks($("#cmScore"), marks); };
  const markBar = (from, to) => { if (!api.eval || !api.eval.followPeek) return; for (const x of api.eval.followPeek(from, to)) if (!x.ok && x.i != null) marks.set(x.i, 3); applyMarks($("#cmScore"), marks); };
  function draw() {
    $("#cmTitle").textContent = `${song.name} · 레벨 ${song.level}`;
    container.querySelectorAll("#cmLevels [data-lv]").forEach(b => b.classList.toggle("sel", Number(b.dataset.lv) === song.level));
    $("#cmProg").textContent = `${song.ticks / 48}마디 · 완료 ${st.units}회`;
    paint();
    $("#cmListen").textContent = mode === "listen" ? "■ 멈춤" : "▶ 듣기";
    $("#cmFollow").textContent = mode === "follow" ? "■ 멈춤" : "따라 치기";
  }
  function stop() { stopLick(); if (mode === "follow" && api.eval) api.eval.end(); mode = null; draw(); }
  async function run(m) {
    if (mode) { const was = mode; stop(); if (was === m) return; }
    if (m === "follow" && !running()) { api.toast("세션을 재개한 뒤 따라 칠 수 있음"); return; }
    mode = m; draw();
    // 연주 평가: 따라 치기에서 음마다 제때 멜로디(맨 위 음)를 쳤는지
    if (m === "follow" && api.eval) api.eval.prompt({ ...followTarget(song.name), ref: scoreRef(`cm:${song.id}:${song.key}:${song.level}`, `${song.name} · 레벨 ${song.level}`, song.events, { chords: song.chordMarks, ticks: song.ticks, flats: FLATS.includes(song.key) }) });
    if (m === "follow") { marks.clear(); barT = []; }
    try {
      await playLick({ events: song.events, ticks: song.ticks, feel: "straight" }, st.bpm, {
        countIn: 4, click: m === "follow", silent: m === "follow",
        onEvent: i => {
          if (i === -1) {
            if (mode === "follow" && barT.length) { const from = barT[barT.length - 1] - 0.2; setTimeout(() => markBar(from, 1e9), 350); }
            if (mode === "follow" && running()) { st = { ...st, units: st.units + 1 }; persist(); api.addUnit(1); api.toast(`${song.name} 끝까지 연주 · 이번 세션 ${st.units}회`); }
            if (mode === "follow" && api.eval) api.eval.end();
            mode = null; draw(); return;
          }
          if (mode === "follow" && api.eval) {
            const ev = song.events[i]; const top = ev && ev.notes && ev.notes[0];
            const now = getAudioContext().currentTime;
            if (ev && ev.at % 48 === 0) { const b = ev.at / 48; barT[b] = now; if (b > 0 && barT[b - 1] != null) { const from = barT[b - 1] - 0.2, to = now - 0.2; setTimeout(() => markBar(from, to), 350); } }
            if (top) api.eval.expect(`${Math.floor(ev.at / 48) + 1}마디 ${Math.floor((ev.at % 48) / 12) + 1}박 멜로디`, null, { midis: [midiAt(top.s, top.f)], i });
          }
          paint(i);
        }
      });
    } catch (e) { api.toast("소리를 켤 수 없음"); mode = null; draw(); }
  }
  $("#cmListen").onclick = () => run("listen");
  $("#cmFollow").onclick = () => run("follow");
  $("#cmNext").onclick = () => { stop(); st = { ...st, n: st.n + 1 }; persist(); marks.clear(); song = build(); draw(); };
  $("#cmLevels").onclick = e => { const b = e.target.closest("[data-lv]"); if (!b) return; stop(); st = { ...st, level: Number(b.dataset.lv) }; persist(); marks.clear(); song = build(); draw(); };
  container.querySelector(".bf-controls").addEventListener("click", e => {
    const b = e.target.closest("[data-bpm]"); if (!b) return;
    st = { ...st, bpm: Math.max(40, Math.min(140, st.bpm + Number(b.dataset.bpm))) }; persist(); $("#cmBpm").textContent = st.bpm;
  });
  const watch = setInterval(() => { if (mode === "follow" && !running()) stop(); }, 300);
  draw();
  return () => { clearInterval(watch); stopLick(); };
}
