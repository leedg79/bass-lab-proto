// BASSLINE Jam · Bassline Builder
// - Jam: 진행·키·리듬을 골라 반주(드럼·코드)만 반복, 지금 코드와 코드톤(R·3·5·7) 위치를 지판에 표시. 베이스는 내가 자유롭게
// - Builder: 마디마다 4박에 칠 음(R 3 5 7 8 접근음 쉼)을 골라 라인을 만들고 반주와 같이 반복. 내 라인으로 저장 가능
import * as G from "./groove-core.js";
import { playGroove, stopGroove, setGrooveBpm } from "../../audio/groove-player.js";
import { withTimeout } from "../../audio/context.js";
import { QUALITY, STYLES } from "../../audio/backing.js";
import { KEYS, keyName } from "../../theory/bassline.js";
import { TUNING } from "../../theory/notes.js";
import { scaleBoardSvg } from "../../render/scaleboard.js";
import { scoreSvg } from "../../render/score.js";
import { pcsTarget, followTarget, beatLabel } from "../../eval/targets.js";
import { getSetting, setSetting } from "../../core/storage.js";
import { esc, segHtml, bindPicker, readSel, makeStore } from "../scales/common.js";
import { saveMyLine } from "./my-lines.js";

const KEY_LIST = ["E", "F", "F#", "G", "Ab", "A", "Bb", "B", "C", "C#", "D", "Eb"];
const LOOPS_PER_UNIT = 4;
const mod = n => ((n % 12) + 12) % 12;
const DEG_NAME = { 0: "R", 3: "♭3", 4: "3", 6: "♭5", 7: "5", 10: "♭7", 11: "7", 13: "♭9" };
const STYLE_CHOICES = ["straight", "rock", "funk", "disco", "rnb", "reggae", "shuffle", "swing", "half-time"];
const TONES = [["R", "R"], ["3", "3"], ["5", "5"], ["7", "7"], ["8", "8"], ["app", "접근"], ["-", "쉼"]];

export function makeJamTask(kind) {
  const builder = kind === "builder";
  const store = makeStore(`basslab:${kind}`);
  const P = builder ? "bb" : "bj";
  const levelProgs = s0 => {
    const ids = s0.level === "bl1" ? G.LEVEL_PROGS.bl1 : s0.level === "bl2" ? G.LEVEL_PROGS.bl2 : s0.level === "bl3" ? G.LEVEL_PROGS.bl3 : G.LEVEL_PROGS.bl4;
    return G.PROGS.filter(p => ids.includes(p[0]));
  };
  function settingsHtml() {
    return `<p class="muted small" style="margin:0">${builder ? "마디마다 4박에 칠 음을 골라 라인을 만들고 반주와 같이 반복함. 진행·키·리듬·BPM은 연습 화면에서 바로 바꿈" : "반주(드럼·코드)만 반복되고 베이스는 내가 자유롭게 침. 지금 코드와 코드톤 위치를 지판에 보여 줌"}. 진행 ${LOOPS_PER_UNIT}바퀴 = 완료 1회</p>`;
  }
  const bindSettings = () => {};
  const readSettings = () => ({});

  function mount(container, api) {
    const s0 = api.getActive();
    const progs = levelProgs(s0);
    let st = store.load(s0.id) || { prog: progs[0][0], key: null, style: null, bpm: 80, loops: 0, units: 0, grid: {} };
    if (!progs.some(p => p[0] === st.prog)) st.prog = progs[0][0];
    const persist = () => store.save(s0.id, st);
    let playing = false, curBar = -1;
    const prog = () => G.PROGS.find(p => p[0] === st.prog);
    const keyPc = () => (st.key ?? KEYS[prog()[4].replace(",", "")]);
    const style = () => st.style || prog()[3];
    const bars = () => prog()[2].split(/\s+/).length;
    const gridOf = () => { const g = st.grid[st.prog]; return g && g.length === bars() ? g : Array.from({ length: bars() }, () => ["R", "R", "5", "R"]); };
    function drill() {
      const p = prog();
      const line = builder ? G.patternLineFromGrid(p[2], gridOf()) : G.patternLineFromGrid(p[2], Array.from({ length: bars() }, () => ["R", "R", "R", "R"]))   // 잼은 베이스 소리 없이(silent) 코드 위치만 씀;
      const d = G.lineDrillOf(["BUILD", "bassline", s0.level, "build", 1, p[1], p[4], style() === "swing" ? "swing" : style() === "shuffle" ? "shuffle" : "straight", p[2], line, ""], { style: style() });
      return d;
    }

    container.innerHTML = `
      <div class="nf tq">
        <div class="nf-meta"><span id="${P}Prog"></span><span id="${P}Cnt"></span></div>
        <div class="field"><label>진행</label><div class="seg wide-seg" id="${P}ProgSel">${progs.map(p => `<button type="button" data-v="${p[0]}" class="${p[0] === st.prog ? "sel" : ""}">${esc(p[1])}</button>`).join("")}</div></div>
        <div class="field" style="margin-top:8px"><label>키</label><div class="seg key-seg" id="${P}Key"></div></div>
        <div class="field" style="margin-top:8px"><label>리듬</label><div class="seg wide-seg" id="${P}Style">${STYLE_CHOICES.map(s => `<button type="button" data-v="${s}">${esc(STYLES[s] || s)}</button>`).join("")}</div></div>
        <div class="jam-chart" id="${P}Chart" style="margin-top:10px"></div>
        ${builder ? `<div class="bb-grid" id="${P}Grid"></div><div class="score-wrap" id="${P}Score"></div>
          <div class="btn-row" style="gap:8px;margin-top:6px"><button class="btn small" id="${P}Save" type="button">내 라인으로 저장</button><span class="muted small" id="${P}Msg"></span></div>` : `
          <div class="bj-now"><b id="${P}Now">-</b><small class="muted" id="${P}Tones"></small></div>
          <div id="${P}Board"></div>`}
        <div class="beats bf-beats" id="${P}Beats">${[0, 1, 2, 3].map(i => `<span class="beat ${i === 0 ? "accent" : ""}"></span>`).join("")}</div>
        <div class="jam-state muted small" id="${P}State">정지</div>
        <div class="ctl-dock">
          <button class="btn primary wide" id="${P}Play" type="button" style="margin-top:8px">반주 시작 (준비 4박)</button>
          ${builder ? `<label class="tq-mon"><input type="checkbox" id="${P}Demo" checked> 만든 라인 시범 베이스 같이 듣기</label>` : ""}
          <div class="bf-controls"><div class="bpm-row">
            <button type="button" data-bpm="-5">−5</button><button type="button" data-bpm="-1">−1</button>
            <div class="bpm-val"><b id="${P}Bpm">${st.bpm}</b><span>BPM</span></div>
            <button type="button" data-bpm="1">+1</button><button type="button" data-bpm="5">+5</button>
          </div></div>
        </div>
      </div>`;
    const $ = s => container.querySelector(s);
    const running = () => { const s = api.getActive(); return !!s && s.status === "running"; };
    const built = () => drill().build(keyPc());

    function drawTop() {
      $(`#${P}Prog`).textContent = `${prog()[1]} · ${keyName(keyPc())} · ${STYLES[style()] || style()}`;
      $(`#${P}Cnt`).textContent = `진행 ${st.loops % LOOPS_PER_UNIT}/${LOOPS_PER_UNIT}바퀴 · 완료 ${st.units}회`;
      $(`#${P}Key`).innerHTML = KEY_LIST.map(k => `<button type="button" data-k="${KEYS[k]}" class="${KEYS[k] === keyPc() ? "sel" : ""}">${esc(keyName(KEYS[k]))}</button>`).join("");
      container.querySelectorAll(`#${P}Style button`).forEach(b => b.classList.toggle("sel", b.dataset.v === style()));
    }
    function drawChart() {
      const cs = built().chords;
      $(`#${P}Chart`).innerHTML = Array.from({ length: bars() }, (_, b) => {
        const names = cs.filter(c => c.at >= b * 48 && c.at < b * 48 + 48).map(c => c.name);
        return `<div class="jam-bar ${b === curBar ? "now" : ""}"><small>${b + 1}</small><b>${esc(names.join(" / ") || "")}</b></div>`;
      }).join("");
    }
    function chordAtBar(b, half = 0) { const cs = built().chords; let c = cs[0]; for (const x of cs) if (x.at <= b * 48 + half * 24) c = x; return c; }
    function drawNow(b) {
      if (builder) return;
      const c = chordAtBar(Math.max(0, b));
      const ints = QUALITY[c.quality] || [0, 4, 7];
      $(`#${P}Now`).textContent = c.name;
      $(`#${P}Tones`).textContent = ` 코드톤 ${ints.map(i => DEG_NAME[i] || i).join(" · ")}`;
      const pcs = ints.map(i => mod(c.pc + i));
      const notes = [];
      for (let s = 1; s <= 4; s++) for (let f = 0; f <= 12; f++) { const pc = mod(TUNING[s - 1] + f); const k = pcs.indexOf(pc); if (k >= 0) notes.push({ s, f, label: DEG_NAME[ints[k]] || "", kind: k === 0 ? "root" : "note" }); }
      $(`#${P}Board`).innerHTML = scaleBoardSvg(notes, { from: 0, to: 12 });
    }
    function drawGrid() {
      if (!builder) return;
      const g = gridOf();
      const cs = built().chords;
      $(`#${P}Grid`).innerHTML = g.map((beats, b) => `<div class="bb-bar"><small>${b + 1} · ${esc(cs.filter(c => c.at >= b * 48 && c.at < b * 48 + 48).map(c => c.name).join("/"))}</small>${beats.map((v, k) => `<select data-b="${b}" data-k="${k}">${TONES.map(([id, n]) => `<option value="${id}" ${id === v ? "selected" : ""}>${n}</option>`).join("")}</select>`).join("")}</div>`).join("");
      const bl = built();
      if (!scoreSvg($(`#${P}Score`), bl.events, { ticks: bl.ticks, chords: bl.chords.map(c => ({ at: c.at, name: c.name })), perRow: bl.bars >= 4 ? 2 : 1, width: 640 })) $(`#${P}Score`).textContent = "";
    }
    function drawAll() { drawTop(); drawChart(); drawGrid(); drawNow(curBar); }

    const ev = api.eval;
    async function play() {
      if (!running()) { api.toast("연습을 시작(재개)한 뒤 재생할 수 있음"); return; }
      const x = drill(), bl = x.build(keyPc());
      const plan = G.runPlan(x, bl, bars(), "beat", { comp: true });
      const demo = builder && $(`#${P}Demo`) && $(`#${P}Demo`).checked;
      playing = true; $(`#${P}Play`).textContent = "정지";
      try {
        await withTimeout(playGroove(plan, st.bpm, {
          countIn: 4, loop: true, silent: !demo,
          onBeat: b => {
            container.querySelectorAll(`#${P}Beats .beat`).forEach((el, i) => el.classList.toggle("on", ((b % 4) + 4) % 4 === i));
            if (b < 0) { $(`#${P}State`).textContent = `준비 ${-b}`; return; }
            if (b % 4 === 0) {
              curBar = (b / 4) % bars(); drawChart(); drawNow(curBar);
              const c = chordAtBar(curBar);
              $(`#${P}State`).textContent = `${curBar + 1}마디 · ${c.name}`;
              if (ev) ev.prompt(builder ? followTarget(`${curBar + 1}마디 ${c.name}`) : { ...pcsTarget(`${curBar + 1}마디 ${c.name} 코드톤`, (QUALITY[c.quality] || [0, 4, 7]).map(i => c.pc + i)), cover: false });
            }
          },
          onNote: (e, t) => { if (builder && ev && ev.isOn && ev.isOn() && !e.rest) ev.expect(beatLabel((e.at % 48) / 12, Math.floor(e.at / 48)), t, { midis: e.notes.map(n => TUNING[n.s - 1] + n.f) }); },
          onLoop: () => {
            st.loops += 1;
            if (st.loops % LOOPS_PER_UNIT === 0) { st.units += 1; api.addUnit(1); api.toast(`진행 ${LOOPS_PER_UNIT}바퀴 · 완료 ${st.units}회`); }
            persist(); drawTop();
          }
        }), 30000, "반주 준비");
      } catch (e) { stop(); $(`#${P}State`).textContent = `재생하지 못함: ${e.message}`; }
    }
    function stop() { stopGroove(); if (ev) ev.end(); playing = false; curBar = -1; $(`#${P}Play`).textContent = "반주 시작 (준비 4박)"; $(`#${P}State`).textContent = "정지"; container.querySelectorAll(`#${P}Beats .beat`).forEach(el => el.classList.remove("on")); drawChart(); }
    const restart = async () => { if (playing) { stop(); await play(); } };

    container.addEventListener("click", async e => {
      const pb = e.target.closest(`#${P}ProgSel [data-v]`);
      if (pb) { st = { ...st, prog: pb.dataset.v, key: null, style: null }; persist(); container.querySelectorAll(`#${P}ProgSel button`).forEach(b => b.classList.toggle("sel", b === pb)); drawAll(); await restart(); return; }
      const kb = e.target.closest(`#${P}Key [data-k]`);
      if (kb) { st = { ...st, key: Number(kb.dataset.k) }; persist(); drawAll(); await restart(); return; }
      const sb = e.target.closest(`#${P}Style [data-v]`);
      if (sb) { st = { ...st, style: sb.dataset.v }; persist(); drawAll(); await restart(); return; }
      const bb = e.target.closest("[data-bpm]");
      if (bb) { st = { ...st, bpm: Math.max(40, Math.min(220, st.bpm + Number(bb.dataset.bpm))) }; persist(); $(`#${P}Bpm`).textContent = st.bpm; setGrooveBpm(st.bpm); return; }
      if (e.target.id === `${P}Play`) { if (playing) stop(); else await play(); return; }
      if (builder && e.target.id === `${P}Save`) {
        const p = prog();
        const u = saveMyLine("bassline", { name: `${p[1]} · 내가 만든 라인`, key: KEY_LIST.find(k => KEYS[k] === keyPc()), feel: style() === "swing" ? "swing" : style() === "shuffle" ? "shuffle" : "straight", prog: p[2], line: G.patternLineFromGrid(p[2], gridOf()) });
        $(`#${P}Msg`).textContent = `저장함 (${u.id}) · BASSLINE "내 라인"에서 연습`;
      }
    });
    container.addEventListener("change", async e => {
      const s = e.target.closest(`#${P}Grid select`); if (!s) return;
      const g = gridOf().map(r => [...r]);
      g[Number(s.dataset.b)][Number(s.dataset.k)] = s.value;
      st = { ...st, grid: { ...st.grid, [st.prog]: g } }; persist(); drawGrid(); await restart();
    });
    drawAll(); persist();
    return () => { stopGroove(); if (ev) ev.end(); };
  }
  return { settingsHtml, bindSettings, readSettings, mount, clearFinder: () => store.clear() };
}
