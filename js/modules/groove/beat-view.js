// RHYTHM 받아 적기(Beat Placement): 한 마디 리듬을 듣고 음이 시작하는 칸을 고름
// v1.2.0: 칸은 레벨의 박 단위(L1 4분 4칸 · L2 8분 8칸 · L3 16분 16칸 · L4 셋잇단 12칸)
// 확인하면 맞은 칸·틀린 칸과 악보를 보여 줌. 10문제 = 완료 1회
import * as G from "./groove-core.js";
import { playGroove, stopGroove } from "../../audio/groove-player.js";
import { withTimeout } from "../../audio/context.js";
import { scoreSvg } from "../../render/score.js";
import { esc, makeStore } from "../scales/common.js";

const UNIT = 10;
export const gridOf = level => G.LEVEL_GRID[level] || 16;

// 한 마디 문제 후보: 레벨 격자에 맞는 RHYTHM 패턴(+ 박 위치 연습)의 마디들
export function beatQuestions(level, topics) {
  const out = [];
  const grid = gridOf(level), u = 48 / grid;
  const pool = [...G.drillsFor("rhythm", level, topics), ...G.positionDrills(level, [], "rest")];
  for (const x of pool) {
    const b = x.build();
    if (b.events.some(e => e.at % u !== 0 || e.dur % u !== 0)) continue;
    for (let bar = 0; bar < b.bars; bar++) {
      const evs = b.events.filter(e => e.at >= bar * 48 && e.at < bar * 48 + 48);
      const on = evs.filter(e => !e.rest && !e.h && !e.p).map(e => (e.at - bar * 48) / u);
      if (!on.length) continue;
      out.push({ id: `${x.id}#${bar + 1}`, name: x.name, x, bar, cells: [...new Set(on)].sort((a, c) => a - c), events: evs.map(e => ({ ...e, at: e.at - bar * 48 })) });
    }
  }
  return out;
}

const bindSettings = () => {};
const readSettings = () => ({});
function settingsHtml() { return `<p class="muted small" style="margin:0">한 마디 리듬을 소리로만 듣고 음이 시작하는 칸을 고름(L1 4분 · L2 8분 · L3 16분 · L4 셋잇단 칸). 듣기는 몇 번이든 가능. ${UNIT}문제 = 완료 1회</p>`; }

function mount(container, api) {
  const s0 = api.getActive();
  const store = makeStore("basslab:beat");
  const qs = beatQuestions(s0.level, s0.topics);
  const grid = gridOf(s0.level), LABEL = G.GRID_LABELS[grid], per = grid / 4;
  let st = store.load(s0.id) || { n: 0, done: 0, right: 0, units: 0, pick: [], checked: false, order: null, bpm: 70 };
  if (!st.order || st.order.some(id => !qs.some(q => q.id === id))) {
    const ids = qs.map(q => q.id); for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    st = { ...st, order: ids, n: 0, pick: [], checked: false };
  }
  const persist = () => store.save(s0.id, st);
  const q = () => qs.find(y => y.id === st.order[st.n % st.order.length]) || qs[0];
  container.innerHTML = `
    <div class="nf tq">
      <div class="nf-meta"><span id="bpNo"></span><span id="bpProg"></span></div>
      <p class="small" style="margin:0 0 8px">듣고 음이 시작하는 칸을 누름(다시 누르면 지움)</p>
      <div class="bp-grid" id="bpGrid"></div>
      <div class="score-wrap hidden" id="bpScore"></div>
      <div class="jam-state muted small" id="bpState"></div>
      <div class="ctl-dock">
        <div class="btn-row" style="gap:8px;margin-top:8px">
          <button class="btn" id="bpListen" type="button">듣기</button>
          <button class="btn primary" id="bpCheck" type="button">확인</button>
          <button class="btn" id="bpNext" type="button">다음 →</button>
        </div>
        <div class="bf-controls"><div class="bpm-row">
          <button type="button" data-bpm="-5">−5</button>
          <div class="bpm-val"><b id="bpBpm">${st.bpm}</b><span>BPM</span></div>
          <button type="button" data-bpm="5">+5</button>
        </div></div>
      </div>
    </div>`;
  const $ = s => container.querySelector(s);
  const running = () => { const s = api.getActive(); return !!s && s.status === "running"; };
  function draw() {
    const c = q();
    $("#bpNo").textContent = `${(st.n % st.order.length) + 1}/${st.order.length}`;
    $("#bpProg").textContent = `${st.done % UNIT}/${UNIT}문제 · 맞힘 ${st.right} · 완료 ${st.units}회`;
    const ans = new Set(c.cells), pick = new Set(st.pick);
    $("#bpGrid").innerHTML = LABEL.map((l, i) => {
      let cls = pick.has(i) ? "on" : "";
      if (st.checked) cls = ans.has(i) && pick.has(i) ? "ok" : ans.has(i) ? "miss" : pick.has(i) ? "bad" : "";
      return `<button type="button" data-i="${i}" class="${cls} ${i % per === 0 ? "bp-head" : ""}">${l}</button>`;
    }).join("");
    $("#bpGrid").style.gridTemplateColumns = `repeat(${grid},minmax(0,1fr))`;
    const sc = $("#bpScore");
    sc.classList.toggle("hidden", !st.checked);
    if (st.checked) scoreSvg(sc, c.events, { ticks: 48 });
    $("#bpCheck").disabled = st.checked;
  }
  async function listen() {
    if (!running()) { api.toast("연습을 시작(재개)한 뒤 들을 수 있음"); return; }
    const c = q();
    const built = { events: c.events, ticks: 48, bars: 1, chords: [] };
    const plan = G.runPlan(c.x, built, 1, "beat");
    try { await withTimeout(playGroove(plan, st.bpm, { countIn: 4, onBeat: b => { $("#bpState").textContent = b < 0 ? `준비 ${-b}` : `${b + 1}박`; }, onEnd: () => { $("#bpState").textContent = ""; } }), 20000, "소리 준비"); }
    catch (e) { $("#bpState").textContent = `재생하지 못함: ${e.message}`; }
  }
  function check() {
    if (st.checked) return;
    if (!running()) { api.toast("연습을 시작(재개)한 뒤 확인할 수 있음"); return; }
    const c = q();
    const ok = c.cells.length === st.pick.length && c.cells.every(i => st.pick.includes(i));
    st = { ...st, checked: true, done: st.done + 1, right: st.right + (ok ? 1 : 0) };
    if (st.done % UNIT === 0) { st.units += 1; api.addUnit(1); api.toast(`${UNIT}문제 · 완료 ${st.units}회`); }
    if (api.eval && api.eval.report) api.eval.report({ label: `박 자리 · ${c.name}`, kind: "timing", ok, score: ok ? 1 : 0, timeMs: null, meanMs: null, mistakes: ok ? [] : ["음이 시작하는 칸이 다름"] });
    $("#bpState").textContent = ok ? "맞음" : `틀림 · 정답 ${c.cells.map(i => `${Math.floor(i / per) + 1}박${LABEL[i].match(/\d/) ? "" : ` ${LABEL[i]}`}`).join(", ")}`;
    persist(); draw();
  }
  container.addEventListener("click", e => {
    const g = e.target.closest("#bpGrid [data-i]");
    if (g && !st.checked) { const i = Number(g.dataset.i); st = { ...st, pick: st.pick.includes(i) ? st.pick.filter(v => v !== i) : [...st.pick, i] }; persist(); draw(); return; }
    const b = e.target.closest("[data-bpm]");
    if (b) { st = { ...st, bpm: Math.max(40, Math.min(160, st.bpm + Number(b.dataset.bpm))) }; persist(); $("#bpBpm").textContent = st.bpm; return; }
    if (e.target.id === "bpListen") listen();
    if (e.target.id === "bpCheck") check();
    if (e.target.id === "bpNext") { stopGroove(); st = { ...st, n: st.n + 1, pick: [], checked: false }; persist(); draw(); $("#bpState").textContent = ""; }
  });
  if (!qs.length) { container.innerHTML = `<div class="empty-state">이 레벨·주제에 맞는 문제가 없음</div>`; return () => {}; }
  draw(); persist();
  return () => stopGroove();
}
export const BeatPlacement = { settingsHtml, bindSettings, readSettings, mount, clearFinder: () => makeStore("basslab:beat").clear() };
void esc;
