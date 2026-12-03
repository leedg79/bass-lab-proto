// RHYTHM · GROOVE · BASSLINE · SLAP 공용 연습 화면(리듬 패턴·베이스 라인)
// 연습 방식(세션 중에도 바뀜)
// - 같이 치기: 시범 베이스 + 클릭·반주를 반복. 정한 길이를 끝까지 = 통과 1회
// - 혼자 치기: 시범 베이스 없이 클릭·반주만 반복
// - 판정: 클릭(반주) 4번 뒤 정한 길이를 침 → 마이크로 어택 시점을 박과 비교 → 통과하면 BPM을 올리는 템포 사다리
// 연주 평가(세션 바 마이크)가 켜져 있으면 같이·혼자 치기에서도 마디마다 박자(·음 높이) 평가 기록
// 통과 3회 = 완료 1회. 리듬 읽기는 문제 10개 = 완료 1회

import * as G from "./groove-core.js";
import * as T from "../technique/tech-core.js";
import { micPanelHtml, makeMic, judgeHtml, timeHtml } from "./mic-panel.js";
import { scoreSvg } from "../../render/score.js";
import { playGroove, stopGroove, setGrooveBpm } from "../../audio/groove-player.js";
import { withTimeout, getAudioContext } from "../../audio/context.js";
import { KEYS, keyName } from "../../theory/bassline.js";
import { TUNING } from "../../theory/notes.js";
import { followTarget, timingTarget, beatLabel } from "../../eval/targets.js";
import { getSetting, setSetting } from "../../core/storage.js";
import { esc, segHtml, bindPicker, readSel, makeStore } from "../scales/common.js";
import { loadMyLines, saveMyLine, deleteMyLine } from "./my-lines.js";

const sleep = ms => new Promise(r => setTimeout(r, ms));
const STEPS = [["2", "+2"], ["4", "+4"], ["6", "+6"], ["8", "+8"]];
const RUNS = [["4", "4마디"], ["8", "8마디"], ["16", "16마디"]];
const MODE_NAMES = { along: "같이 치기", alone: "혼자 치기", judge: "판정(템포 사다리)" };
const KEY_LIST = ["E", "F", "F#", "G", "Ab", "A", "Bb", "B", "C", "C#", "D", "Eb"];
const LV = ["", "기초", "보통", "어려움", "도전"];

// cfg: { id, mod, pool(s0)→drills, modes[], defMode, reading, variation, drumsOnly, mine, unit(통과 수),
//        fill(박 위치: 쉬는 칸 쉼/고스트 설정), clickLadder(통과하면 클릭을 한 단계 줄임) }
const LADDER = ["beat", "c24", "c1", "cbar2", "drop", "drop4"];
const FILLS = [["rest", "쉼(소리 없이 손만 움직임)"], ["ghost", "고스트(왼손 뮤트로 툭)"]];
export function makeLineTask(cfg) {
  const store = makeStore(`basslab:line-${cfg.id}`);
  const P = `lv${cfg.id.replace(/[^a-z0-9]/gi, "")}`;
  const modes = cfg.modes || ["along", "alone", "judge"];
  const UNIT = cfg.reading ? 10 : cfg.unit || 3;
  const sk = k => `line.${cfg.id}.${k}`;

  const noMic = () => !!getSetting("mic.none", false);
  const modesNow = () => (noMic() ? modes.filter(m => m !== "judge") : modes);
  function settingsHtml() {
    const ms = modesNow();
    const cur = getSetting(sk("mode"), cfg.defMode || ms[0]);
    return `
      <label class="tq-mon" style="margin:0 0 12px"><input type="checkbox" id="${P}NoMic" ${noMic() ? "checked" : ""}> 마이크 없이 연습(판정·마이크 화면 숨김, 모든 과제에 적용)</label>
      <div class="field"><label>연습 방식</label>${segHtml(`${P}Mode`, ms.map(m => [m, MODE_NAMES[m]]), ms.includes(cur) ? cur : ms[0])}
        <p class="muted small" style="margin:6px 0 0">같이 치기는 시범 베이스와 함께, 혼자 치기는 클릭·반주만. 판정은 마이크(또는 NUX·iRig 같은 입력 장치)로 친 소리의 시작점을 박과 비교하고 통과하면 BPM을 올림. 세션 중에도 바꿀 수 있음</p></div>
      ${cfg.fill ? `<div class="field" style="margin-top:14px"><label>쉬는 칸</label>${segHtml(`${P}Fill`, FILLS, getSetting(sk("fill"), "rest"))}</div>` : ""}
      <div class="field" style="margin-top:14px"><label>시작 BPM</label>${segHtml(`${P}Start`, [["rec", "권장 시작 BPM"], ["best", "내 최고 기록부터"]], getSetting("line.start", "rec"))}</div>
      <div class="field" style="margin-top:14px"><label>판정 통과할 때마다 올릴 BPM</label>${segHtml(`${P}Step`, STEPS, String(getSetting("line.step", 4)))}</div>
      <div class="field" style="margin-top:14px"><label>한 번 칠 길이</label>${segHtml(`${P}Run`, RUNS, String(getSetting(sk("run"), 8)))}</div>
      <div class="field" style="margin-top:14px"><label>시작할 연습</label>${segHtml(`${P}From`, [["last", "지난번 하던 연습부터"], ["first", "처음부터"]], getSetting(sk("from"), "last"))}<p class="muted small" style="margin:4px 0 0">연습 화면 위 목록에서 다른 연습으로 바로 옮길 수도 있음</p></div>
      <div class="field" style="margin-top:14px"><label>순서</label>${segHtml(`${P}Order`, [["seq", "쉬운 것부터"], ["rand", "무작위"]], getSetting(sk("order"), cfg.reading ? "rand" : "seq"))}</div>
      <p class="muted small" style="margin:4px 0 0">${cfg.reading ? `한 문제를 끝까지 치면 1문제, ${UNIT}문제 = 완료 1회` : `끝까지 1번(판정은 통과 1번) = 통과 1회, ${UNIT}회 = 완료 1회`}. 판정은 이어폰을 끼면 클릭이 마이크에 섞이지 않아 정확함. 처음 한 번 "박자 보정"으로 기기 지연을 빼 둠</p>`;
  }
  const ids = [`${P}Mode`, `${P}Start`, `${P}Step`, `${P}Run`, `${P}Order`, `${P}Fill`, `${P}From`];
  function bindSettings(root) { ids.forEach(id => bindPicker(root, id)); }
  function readSettings(root) {
    const nm = root.querySelector(`#${P}NoMic`);
    if (nm) setSetting("mic.none", nm.checked);
    const o = {
      mode: readSel(root, `${P}Mode`, "v") || cfg.defMode || modesNow()[0], start: readSel(root, `${P}Start`, "v") || "rec",
      step: Number(readSel(root, `${P}Step`, "v") || 4), run: Number(readSel(root, `${P}Run`, "v") || 8), order: readSel(root, `${P}Order`, "v") || "seq", from: readSel(root, `${P}From`, "v") || "last"
    };
    setSetting(sk("from"), o.from);
    if (cfg.fill) { o.fill = readSel(root, `${P}Fill`, "v") || "rest"; setSetting(sk("fill"), o.fill); }
    setSetting(sk("mode"), o.mode); setSetting("line.start", o.start); setSetting("line.step", o.step); setSetting(sk("run"), o.run); setSetting(sk("order"), o.order);
    return o;
  }

  function mount(container, api) {
    const s0 = api.getActive();
    const o = s0.options || {};
    const runBars = o.run || 8;
    const poolNow = () => (cfg.mine ? [...G.USER_DRILLS.filter(x => x.mod === cfg.mod), ...loadMyLines(cfg.mod).map(u => G.userDrill(u, cfg.mod))] : cfg.pool(s0));
    let list = poolNow();
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const freshOrder = () => { const ids0 = list.map(x => x.id); return o.order === "rand" ? shuffle(ids0) : ids0; };
    const bestAll = () => getSetting("line.best", {}) || {};
    // 지난번 하던 연습(과제·레벨·주제별로 기억)
    const posKey = `${cfg.id}|${s0.level}|${[...(s0.topics || [])].sort().join("+")}`;
    const lastPos = () => (getSetting("line.lastPos", {}) || {})[posKey] || null;
    const saveLastPos = id => { const m = getSetting("line.lastPos", {}) || {}; if (m[posKey] !== id) { m[posKey] = id; setSetting("line.lastPos", m); } };
    const firstState = () => {
      const order = freshOrder();
      const i = o.from === "first" ? -1 : order.indexOf(lastPos());
      return { order, n: Math.max(0, i) };
    };
    let st = store.load(s0.id) || { ...firstState(), passes: 0, units: 0, lad: {}, last: null, mode: o.mode || modes[0], click: "beat", key: null, comp: true, vary: "none", done: 0 };
    const liveModes = modesNow();
    if (!liveModes.includes(st.mode)) st.mode = liveModes[0];
    if (st.fret == null) st.fret = 5;
    if (!st.free) st.free = {};
    if (!st.order || !st.order.length || st.order.some(id => !list.some(x => x.id === id))) st = { ...st, order: freshOrder(), n: 0 };
    const persist = () => store.save(s0.id, st);
    let base, x, built;

    container.innerHTML = `
      <div class="nf tq lv">
        ${cfg.mine ? mineHtml() : ""}
        <div id="${P}Body">
        <div class="nf-meta"><span id="${P}No"></span><span id="${P}Prog"></span></div>
        <select class="lv-jump" id="${P}Jump" aria-label="연습 고르기"></select>
        <div class="rh-head"><b id="${P}Name"></b><small id="${P}Topic" class="muted"></small></div>
        <div class="lv-chords" id="${P}Chords"></div>
        <div class="score-wrap" id="${P}Score"></div>
        <div id="${P}Cells"></div>
        <p class="small lv-ladder hidden" id="${P}Ladder"></p>
        <div id="${P}Map"></div>
        <p class="small rh-tip" id="${P}Tip"></p>
        <div class="tq-bpm"><div><b id="${P}Bpm">-</b><span>BPM</span></div><small id="${P}Best" class="muted"></small></div>
        <div class="seg wide-seg" id="${P}ModeLive">${liveModes.map(v => `<button type="button" data-v="${v}" class="${v === st.mode ? "sel" : ""}">${MODE_NAMES[v]}</button>`).join("")}</div>
        <details class="tq-setup lv-opts" id="${P}Opts" open><summary>클릭 · 키 · 반주 <small class="muted" id="${P}OptSum"></small></summary>
          <div class="field" style="margin-top:6px"><label id="${P}ClickLabel">클릭 방식 (바로 바뀜)</label><div class="seg wide-seg" id="${P}ClickLive"></div></div>
          <div class="field hidden" id="${P}FretBox" style="margin-top:8px"><label>시작 프렛 (바로 바뀜)</label><div class="seg wide-seg" id="${P}FretLive">${G.START_FRETS.map(f => `<button type="button" data-f="${f}" class="${f === st.fret ? "sel" : ""}">${f}프렛${f === 5 ? " · 권장" : ""}</button>`).join("")}</div><p class="muted small" style="margin:4px 0 0">1프렛은 손을 많이 벌려야 함. 5프렛에서 시작해 익숙해지면 내려감</p></div>
          <div class="field hidden" id="${P}KeyBox" style="margin-top:8px"><label>키 (바로 바뀜)</label><div class="seg key-seg" id="${P}KeyLive"></div></div>
          ${cfg.variation ? `<div class="field" style="margin-top:8px"><label>변형 (바로 바뀜)</label><div class="seg wide-seg" id="${P}VaryLive">${[["none", "원래 라인"], ...Object.entries(G.VARIATIONS)].map(([v, n]) => `<button type="button" data-v="${v}" class="${v === st.vary ? "sel" : ""}">${esc(n)}</button>`).join("")}</div></div>` : ""}
          <label class="tq-mon hidden" id="${P}CompWrap"><input type="checkbox" id="${P}Comp" ${st.comp ? "checked" : ""}> 코드 반주(건반·기타) 같이 듣기</label>
        </details>
        <div id="${P}MicBox">${micPanelHtml(P)}</div>
        <div class="beats bf-beats" id="${P}Beats">${[0, 1, 2, 3].map(i => `<span class="beat ${i === 0 ? "accent" : ""}"></span>`).join("")}</div>
        <div class="jam-state muted small" id="${P}State"></div>
        <div id="${P}Result" class="tq-result hidden"></div>
        <div class="ctl-dock">
          <div class="nf-actions" style="margin-top:8px">
            <button class="btn primary wide" id="${P}Go" type="button"></button>
            <button class="btn wide hidden" id="${P}Stop" type="button" style="margin-top:8px">멈춤</button>
          </div>
          <div class="btn-row" style="gap:8px;margin-top:8px">
            <button class="btn small" id="${P}Prev" type="button">← 이전</button>
            <button class="btn small" id="${P}Listen" type="button">시범 듣기</button>
            <button class="btn small" id="${P}Next" type="button">다음 →</button>
          </div>
          <div class="bf-controls"><div class="bpm-row">
            <button type="button" data-bpm="-5">−5</button><button type="button" data-bpm="-1">−1</button>
            <div class="bpm-val"><b id="${P}Bpm2">-</b><span>BPM</span></div>
            <button type="button" data-bpm="1">+1</button><button type="button" data-bpm="5">+5</button>
          </div></div>
        </div>
        </div>
        <div id="${P}Empty" class="empty-state hidden">${cfg.mine ? "아직 넣은 라인이 없음. 위 \"라인 넣기\"에서 도수 라인이나 TAB을 넣으면 같은 방식으로 연습할 수 있음" : "고른 주제에 맞는 연습이 없음"}</div>
      </div>`;
    const $ = s => container.querySelector(s);
    const running = () => { const s = api.getActive(); return !!s && s.status === "running"; };
    const setState = t => { const el = $(`#${P}State`); if (el) el.textContent = t; };
    const mic = makeMic(container, P, api, { setState, running });
    const jobs = mic.jobs;
    jobs.onIdle = () => uiPlaying(false);

    const keyOf = () => (x && x.transposable ? (st.key ?? x.keyDefault) : x && x.shiftable ? st.fret : null);
    const lkey = () => `${x.id}|${st.mode === "judge" ? st.click : "free"}${x.transposable || x.shiftable ? `|${keyOf()}` : ""}${st.vary !== "none" ? `|${st.vary}` : ""}`;
    const bestKey = () => `${x.id}|${st.click}${st.vary !== "none" ? `|${st.vary}` : ""}`;
    const startBpm = () => { const b = Math.max(bestAll()[bestKey()] || 0, (getSetting("line.freeBest", {}) || {})[bestKey()] || 0); return o.start === "best" && b ? b : x.bpm.start; };
    const lad = () => st.lad[lkey()] || { bpm: startBpm(), fails: 0, best: bestAll()[bestKey()] || 0 };
    const clickName = () => (G.CLICK_MODES[st.click] || G.CLICK_MODES.beat).name;
    const plan = () => G.runPlan(x, built, cfg.reading ? Math.max(built.bars * 2, 4) : runBars, st.click, { comp: st.comp && !cfg.drumsOnly });

    function load() {
      list = poolNow();
      const has = list.length > 0;
      $(`#${P}Body`).classList.toggle("hidden", !has);
      $(`#${P}Empty`).classList.toggle("hidden", has);
      if (!has) { x = null; return false; }
      if (!st.order.length || st.order.some(id => !list.some(y => y.id === id))) st = { ...st, order: freshOrder(), n: 0 };
      base = list.find(y => y.id === st.order[st.n % st.order.length]) || list[0];
      x = cfg.variation ? G.variedDrill(base, st.vary) : base;
      if (!G.modesFor(x).includes(st.click)) st.click = "beat";
      built = x.build(keyOf());
      saveLastPos(base.id);
      return true;
    }

    function drawControls() {
      const cm = G.modesFor(x);
      $(`#${P}ClickLabel`).textContent = x.style ? "반주 방식 (바로 바뀜)" : "클릭 방식 (바로 바뀜)";
      $(`#${P}ClickLive`).innerHTML = cm.map(v => `<button type="button" data-v="${v}" class="${v === st.click ? "sel" : ""}">${esc(x.style ? (v === "beat" ? "반주 계속" : G.CLICK_MODES[v].name.replace("무음", "반주 없이")) : G.CLICK_MODES[v].name)}</button>`).join("");
      $(`#${P}KeyBox`).classList.toggle("hidden", !x.transposable);
      $(`#${P}FretBox`).classList.toggle("hidden", !x.shiftable);
      container.querySelectorAll(`#${P}FretLive button`).forEach(b => b.classList.toggle("sel", Number(b.dataset.f) === st.fret));
      if (x.transposable) {
        const cur = keyOf();
        $(`#${P}KeyLive`).innerHTML = KEY_LIST.map(k => `<button type="button" data-k="${KEYS[k]}" class="${KEYS[k] === cur ? "sel" : ""}">${esc(keyName(KEYS[k]))}${KEYS[k] === x.keyDefault ? "<small>기본</small>" : ""}</button>`).join("");
      }
      $(`#${P}CompWrap`).classList.toggle("hidden", !(x.style && x.comp !== false && !cfg.drumsOnly));
      $(`#${P}OptSum`).textContent = [x.style ? (st.click === "beat" ? "반주 계속" : clickName()) : clickName(), x.transposable ? `${keyName(keyOf())} 키` : x.shiftable ? `${st.fret}프렛부터` : "", x.style && !cfg.drumsOnly && x.comp !== false ? (st.comp ? "코드 반주 켬" : "드럼만") : x.style ? "드럼만" : ""].filter(Boolean).join(" · ");
    }
    function drawMap() {
      const el = $(`#${P}Map`);
      const pl = plan();
      if (x.style && st.click === "beat") { el.innerHTML = ""; return; }
      const set = new Set(pl.clicks.map(c => c.beat));
      el.innerHTML = `<div class="gv-map">${Array.from({ length: pl.bars }, (_, b) => {
        const sec = pl.sections.find(sc => b >= sc.from && b < sc.to);
        return `<div class="gv-bar ${sec && !sec.click ? "silent" : ""}"><small>${b + 1}</small>${[0, 1, 2, 3].map(k => `<i class="${x.style ? (sec && sec.click ? "on" : "") : set.has(b * 4 + k) ? "on" : ""}"></i>`).join("")}</div>`;
      }).join("")}</div><p class="muted small" style="margin:4px 0 0">${x.style ? "채운 마디 = 반주 나옴, 흐린 마디 = 반주 없이 혼자 같은 템포로" : `채운 칸 = 클릭이 나오는 박, 흐린 마디 = 클릭 없음${G.CLICK_MODES[st.click] && G.CLICK_MODES[st.click].tip ? ` · ${G.CLICK_MODES[st.click].tip}` : ""}`}</p>`;
    }
    function drawScore(grades, active = -1) {
      const el = $(`#${P}Score`);
      const chords = (built.chords || []).map(c => ({ at: c.at, name: c.name }));
      if (!scoreSvg(el, built.events, { ticks: built.ticks, chords, active, perRow: built.bars >= 4 ? 2 : 1, width: built.bars >= 2 ? 640 : 520 })) { el.textContent = "악보를 그릴 수 없음"; return; }
      if (x.feel === "shuffle" || x.feel === "swing") el.insertAdjacentHTML("afterbegin", `<div class="muted small">${x.feel === "swing" ? "Swing" : "Shuffle"} (♪♪ = ♩♪ 셋잇단)</div>`);
      if (grades) for (const [idx, g] of Object.entries(grades)) el.querySelectorAll(`[data-ev="${idx}"]`).forEach(n => n.classList.add(`j-${g}`));
    }
    // 박 위치·음 길이: 칸 표(치는 칸 = 채움, 끊는 칸 = ∅)
    function drawCells() {
      const el = $(`#${P}Cells`);
      if (!x.cells) { el.innerHTML = ""; return; }
      const lab = G.GRID_LABELS[x.grid], per = x.grid / 4;
      const rows = [];
      for (let b = 0; b < x.cells.length / x.grid; b++) {
        rows.push(`<div class="lv-cells" style="grid-template-columns:repeat(${x.grid},minmax(0,1fr))">${lab.map((l, k) => {
          const c = x.cells[b * x.grid + k];
          const cls = c === "h" ? (x.fill === "ghost" && c === "x" ? "" : "hit") : c === "r" ? "cut" : c === "x" && x.fill === "ghost" ? "ghost" : "";
          return `<span class="${cls} ${k % per === 0 ? "head" : ""}"><b>${c === "h" ? "●" : c === "r" ? "∅" : c === "x" && x.fill === "ghost" ? "x" : c === "." ? "—" : ""}</b><small>${l}</small></span>`;
        }).join("")}</div>`);
      }
      el.innerHTML = rows.join("") + `<p class="muted small" style="margin:4px 0 0">${x.cuts ? "● 치기 · — 울림 유지 · ∅ 왼손을 풀어 끊기" : `● 치는 칸 · ${x.fill === "ghost" ? "x 고스트(왼손 뮤트로 툭)" : "빈칸은 소리 없이 손만"}`}</p>`;
    }
    function drawLadder() {
      const el = $(`#${P}Ladder`);
      if (!cfg.clickLadder || x.style) { el.classList.add("hidden"); return; }
      el.classList.remove("hidden");
      el.innerHTML = `클릭 사다리: ${LADDER.map(m => (m === st.click ? `<b>${esc(G.CLICK_MODES[m].name)}</b>` : esc(G.CLICK_MODES[m].name))).join(" → ")}<br><span class="muted">${st.mode === "judge" ? "판정을 통과하면 다음 단계로, 2번 연속 실패하면 한 단계 앞으로" : `끝까지 ${UNIT}번 치면 다음 단계로`}</span>`;
    }
    function drawChords() {
      const el = $(`#${P}Chords`);
      const cs = built.chords || [];
      el.innerHTML = cs.length ? cs.map((c, i) => `<span data-ci="${i}">${esc(c.name)}</span>`).join("") : "";
      el.classList.toggle("hidden", !cs.length);
    }
    function drawHead() {
      const L = lad();
      const jump = $(`#${P}Jump`);
      if (jump) jump.innerHTML = st.order.map((id, i) => { const y = list.find(z => z.id === id); return `<option value="${i}" ${i === st.n % st.order.length ? "selected" : ""}>${i + 1}. ${esc(y ? y.name : id)}</option>`; }).join("");
      $(`#${P}No`).textContent = `${(st.n % st.order.length) + 1}/${st.order.length} · ${x.id.split("|")[0]}`;
      $(`#${P}Prog`).textContent = cfg.reading ? `문제 ${st.done % UNIT}/${UNIT} · 완료 ${st.units}회` : `통과 ${st.passes % UNIT}/${UNIT} · 완료 ${st.units}회`;
      $(`#${P}Name`).textContent = x.name;
      const pl = plan();
      const topic = x.mod === "rhythm" ? G.PATTERN_TOPICS[x.topic] : x.level === "walk" ? G.LINE_TOPICS.walk[x.topic] : x.mod === "slap" ? G.LINE_TOPICS.slap[x.topic] : G.GENRE_NAMES[x.topic] || G.LINE_TOPICS.tech[x.topic] || "";
      $(`#${P}Topic`).textContent = [LV[x.lv], topic, `${x.bars}마디 × ${pl.loops}번 = ${pl.bars}마디`, `권장 ${x.bpm.start}→${x.bpm.target} BPM`].filter(Boolean).join(" · ");
      $(`#${P}Tip`).textContent = x.tip || "";
      $(`#${P}Bpm`).textContent = L.bpm; $(`#${P}Bpm2`).textContent = L.bpm;
      const best = Math.max(L.best || 0, bestAll()[bestKey()] || 0);
      const fb = (getSetting("line.freeBest", {}) || {})[bestKey()] || 0;
      $(`#${P}Best`).textContent = [best ? `판정 최고 ${best}` : "", fb ? `혼자 연습 최고 ${fb}` : "", Math.max(best, fb) >= x.bpm.target ? "목표 달성" : `목표 ${x.bpm.target} BPM`].filter(Boolean).join(" · ");
      const judge = st.mode === "judge";
      $(`#${P}MicBox`).classList.toggle("hidden", !judge);
      drawLadder();
      $(`#${P}Go`).textContent = judge ? "판정 시작 (준비 4박 뒤 연주)" : cfg.reading ? "치기 시작 (준비 4박)" : `${MODE_NAMES[st.mode]} 시작 (준비 4박 · 반복)`;
    }
    function drawResult() {
      const r = st.last && st.last.id === x.id ? st.last : null;
      const el = $(`#${P}Result`);
      if (!r) { el.classList.add("hidden"); return; }
      el.classList.remove("hidden");
      if (r.free) {
        const step = o.step || 4, cur = lad().bpm;
        el.innerHTML = `<div class="tq-verdict ok">끝까지 침 <small>${r.bpm} BPM</small></div><p class="muted small" style="margin:6px 0 0">${esc(r.next)}</p>` +
          (r.suggest && cur < 200 ? `<button class="btn small primary" id="${P}Up" type="button" style="margin-top:8px">+${step} BPM으로 올리기 (${cur} → ${Math.min(200, cur + step)})</button>` : "");
        return;
      }
      const cutLine = r.cuts && r.cuts.total ? `<p class="small" style="margin:4px 0 0">끊기 ${r.cuts.hit}/${r.cuts.total}곳 제때 끊음${r.cuts.hit >= Math.ceil(r.cuts.total * 0.7) ? "" : " · 70% 이상이어야 통과"}</p>` : "";
      el.innerHTML = judgeHtml(r) + cutLine + timeHtml(r.time, r.bpm, r.clickName || "") + `<p class="muted small" style="margin:4px 0 0">${esc(r.next)}</p>`;
    }
    function drawAll() {
      if (!x) return;
      drawControls(); drawHead(); drawChords(); drawMap(); drawCells();
      drawScore(st.last && st.last.id === x.id && !st.last.free ? st.last.grades : null);
      drawResult();
    }
    const beatsEl = () => [...container.querySelectorAll(`#${P}Beats .beat`)];
    const showBeat = b => beatsEl().forEach((el, i) => el.classList.toggle("on", b > -99 && ((b % 4) + 4) % 4 === i));
    const markChord = beat => { const t = beat * 12 % built.ticks; const cs = built.chords || []; let k = -1; cs.forEach((c, i) => { if (c.at <= t + 1e-6) k = i; }); container.querySelectorAll(`#${P}Chords span`).forEach((s, i) => s.classList.toggle("on", i === k)); };

    function uiPlaying(on) {
      const g = $(`#${P}Go`); if (!g) return;
      g.disabled = on; $(`#${P}Listen`).disabled = on;
      $(`#${P}Stop`).classList.toggle("hidden", !on);
    }
    function countPass(entry) {
      const pass = entry.free ? true : entry.pass;
      let L2 = lad();
      // 클릭 사다리: BPM은 그대로, 클릭을 한 단계씩 줄임
      if (cfg.clickLadder && !x.style) {
        const i = Math.max(0, LADDER.indexOf(st.click));
        const fails = pass ? 0 : (st.ladFails || 0) + 1;
        let to = i;
        if (entry.free) { const k = lkey(), n = ((st.free || {})[k] || 0) + 1; st = { ...st, free: { ...(st.free || {}), [k]: n } }; if (n >= UNIT) { to = Math.min(LADDER.length - 1, i + 1); st = { ...st, free: { ...st.free, [k]: 0 } }; } }
        else if (pass) to = Math.min(LADDER.length - 1, i + 1);
        else if (fails >= 2) to = Math.max(0, i - 1);
        const moved = to !== i;
        const nextName = G.CLICK_MODES[LADDER[to]].name;
        const next = moved ? (to > i ? `다음 단계: ${nextName}` : `한 단계 앞으로: ${nextName}`) : entry.free ? `이 단계에서 ${(st.free || {})[lkey()]}/${UNIT}번` : pass ? "마지막 단계 통과 · BPM을 올려 봄" : "같은 단계로 한 번 더";
        if (pass && !entry.free) { const b = bestAll(); if (!b[bestKey()] || b[bestKey()] < entry.bpm) { b[bestKey()] = entry.bpm; setSetting("line.best", b); } }
        st = { ...st, click: LADDER[to], ladFails: moved ? 0 : fails, last: { ...entry, id: x.id, next, suggest: false } };
        if (pass) { st.passes += 1; if (st.passes % UNIT === 0) { st.units += 1; api.addUnit(1); api.toast(`통과 ${UNIT}회 · 완료 ${st.units}회`); } }
        if (moved) api.toast(next);
        persist();
        return;
      }
      if (!entry.free) {
        L2 = T.ladder(lad(), pass, o.step || 4);
        if (pass) { const b = bestAll(); if (!b[bestKey()] || b[bestKey()] < entry.bpm) { b[bestKey()] = entry.bpm; setSetting("line.best", b); } }
      }
      let suggest = false;
      if (entry.free) {
        const k = lkey(), n = ((st.free || {})[k] || 0) + 1;
        st = { ...st, free: { ...(st.free || {}), [k]: n } };
        suggest = n >= UNIT;
      }
      const next = entry.free ? (suggest ? `이 BPM으로 ${UNIT}번 넘게 끝까지 침. 편하면 BPM을 올려 봄` : `끝까지 1번 = 통과 1회 · 이 BPM으로 ${(st.free || {})[lkey()]}/${UNIT}번`) : pass ? `다음 판정은 ${L2.bpm} BPM` : L2.bpm < entry.bpm ? `2번 연속 실패 → ${L2.bpm} BPM으로 내림` : `같은 ${entry.bpm} BPM으로 한 번 더`;
      st = { ...st, lad: { ...st.lad, [lkey()]: L2 }, last: { ...entry, id: x.id, next, suggest } };
      if (cfg.reading) {
        st.done += 1;
        if (st.done % UNIT === 0) { st.units += 1; api.addUnit(1); api.toast(`${UNIT}문제 · 완료 ${st.units}회`); }
      } else if (pass) {
        st.passes += 1;
        if (st.passes % UNIT === 0) { st.units += 1; api.addUnit(1); api.toast(`통과 ${UNIT}회 · 완료 ${st.units}회`); }
      }
      persist();
    }

    // 연주 평가(세션 바 마이크): 마디마다 시도, 음마다 기대 시각(라인은 음 높이까지)
    const ev = api.eval;
    const evalOn = () => !!(ev && ev.isOn && ev.isOn());
    const pitchEval = () => x.kind === "line";
    function evPrompt(bar) { if (!ev) return; ev.prompt(pitchEval() ? followTarget(`${x.name} · ${bar + 1}마디`) : timingTarget(`${x.name} · ${bar + 1}마디`)); }
    function evExpect(e, t) {
      if (!ev || e.rest || e.h || e.p || e.sl) return;
      if (e.ghost) return;
      const bar = Math.floor(e.at / 48) % Math.max(1, built.bars);
      ev.expect(beatLabel((e.at % 48) / 12, bar), t, pitchEval() ? { midis: e.notes.map(n => TUNING[n.s - 1] + n.f) } : {});
    }

    async function go() {
      if (jobs.busy || !x) return;
      if (!running()) { api.toast("연습을 시작(재개)한 뒤 칠 수 있음"); return; }
      const judge = st.mode === "judge";
      if (judge && !(await mic.ensure())) return;
      mic.stopCheck();
      const my = jobs.start();
      uiPlaying(true);
      let keep = false;
      try {
        const L = lad(), bpm = L.bpm;
        const pl = plan();
        const onsets = [], drops = [];
        if (judge) jobs.stops.push(mic.hear(t => onsets.push(t)));
        if (judge && x.cuts && mic.hearRelease) jobs.stops.push(mic.hearRelease(t => drops.push(t)));
        const loop = !judge && !cfg.reading;
        const loopBeats = pl.line.ticks / 12;
        jobs.stops.push(() => { stopGroove(); if (ev) ev.end(); showBeat(-99); markChord(-1); });
        const r = await withTimeout(playGroove(pl, bpm, {
          countIn: 4, loop, silent: judge || st.mode === "alone", comp: st.comp && !cfg.drumsOnly,
          onBeat: b => {
            if (!jobs.live(my)) return;
            showBeat(b);
            if (b >= 0) markChord(b % (built.ticks / 12));
            const inLoop = b < 0 ? b : b % loopBeats;
            setState(b < 0 ? `준비 ${-b}` : `${MODE_NAMES[st.mode]} · ${Math.floor(inLoop / 4) + 1}/${pl.bars}마디${loop ? ` · ${Math.floor(b / loopBeats) + 1}번째` : ""}`);
            if (!judge && b >= 0 && b % 4 === 0) evPrompt(Math.floor(inLoop / 4) % built.bars);
          },
          onNote: (e, t) => { if (!judge && evalOn()) evExpect(e, t); },
          onLoop: () => {
            if (!jobs.live(my)) return;
            countPass({ free: true, bpm: lad().bpm });
            drawHead(); drawResult();
          },
          onEnd: () => {}
        }), 30000, "반주 준비");
        if (!jobs.live(my)) return;
        if (loop) { keep = true; return; }   // 멈춤 누를 때까지 계속(작업은 끝나지 않음)
        await sleep(Math.min(180, r.end - getAudioContext().currentTime + 0.4) * 1000);
        if (!jobs.live(my)) return;
        if (ev) ev.end();
        if (!api.getActive() || !running()) { setState("일시정지되어 기록하지 않음"); return; }
        if (!judge) { countPass({ free: true, bpm }); setState("끝까지 침"); drawAll(); return; }
        const expected = G.expectedOnsets(x, built, bpm, pl.loops);
        const latency = mic.latency();
        const detected = mic.inject() ? mic.inject()(expected, { bpm, latency }) : onsets.map(t => t - latency - r.start);
        const res = T.judge(expected, detected);
        // 음 길이: 끊어야 할 곳에서 소리가 끊겼는지(70% 이상)
        let cuts = null;
        if (x.cuts) {
          const want = G.expectedCuts(x, built, bpm, pl.loops);
          const got = mic.inject() ? (window.__basslabReleaseInject ? window.__basslabReleaseInject(want, { bpm }) : []) : drops.map(t => t - latency - r.start);
          const cr = G.matchCuts(want, got);
          cuts = { hit: cr.filter(c => c.dt != null).length, total: cr.length, miss: cr.filter(c => c.dt == null).map(c => c.idx) };
        }
        const cutOk = !cuts || !cuts.total || cuts.hit >= Math.ceil(cuts.total * 0.7);
        const grades = T.gradeByIndex(res);
        if (cuts) for (const i of cuts.miss) grades[i] = "miss";
        const entry = { cuts, bpm, pass: res.pass && cutOk, hitRate: res.hitRate, hits: res.hits, required: res.required, misses: res.misses, extras: res.extras, allowedExtras: res.allowedExtras, meanMs: res.meanMs, signedMs: res.signedMs, within: res.within, grades, time: G.analyzeTime(res, pl.sections, bpm), clickName: x.style ? (st.click === "beat" ? "반주 계속" : "반주 있음") : clickName() };
        countPass(entry);
        if (ev && ev.report) {
          const bad = Object.entries(entry.grades).filter(([, v]) => v === "miss" || v === "off").map(([i, v]) => `${Number(i) + 1}번째 음 ${v === "miss" ? "놓침" : "박자 벗어남"}`);
          ev.report({ label: `${x.name} · ${bpm} BPM`, kind: "timing", ok: res.pass, score: res.required ? res.hits / (res.required + res.extras) : 0, timeMs: null, meanMs: res.meanMs != null ? Math.round(res.meanMs) : null, mistakes: [...bad, ...(res.extras ? [`불필요한 어택 ${res.extras}회`] : [])] });
        }
        setState(res.pass ? "통과" : "다시");
       
        drawAll();
        const rel = $(`#${P}Result`); if (rel && rel.scrollIntoView) rel.scrollIntoView({ behavior: "smooth", block: "center" });
      } catch (e) { if (jobs.live(my)) setState(`시작하지 못함: ${e.message} · 화면 위 "오디오 다시 연결"을 누른 뒤 다시 시도`); }
      finally { if (!keep) jobs.end(my); }
    }

    async function listenDemo() {
      if (jobs.busy || !x) return;
      if (!running()) { api.toast("연습을 시작(재개)한 뒤 들을 수 있음"); return; }
      const my = jobs.start(); uiPlaying(true);
      jobs.stops.push(() => { stopGroove(); showBeat(-99); markChord(-1); });
      try {
        const bpm = lad().bpm;
        const one = G.runPlan(x, built, built.bars, "beat", { comp: st.comp && !cfg.drumsOnly });
        const r = await withTimeout(playGroove(one, bpm, { countIn: 4, comp: st.comp && !cfg.drumsOnly, onBeat: b => { if (!jobs.live(my)) return; showBeat(b); if (b >= 0) markChord(b); setState(b < 0 ? `준비 ${-b}` : "시범 재생 중"); } }), 30000, "시범 준비");
        await sleep(Math.min(120, r.end - getAudioContext().currentTime) * 1000 + 300);
        if (jobs.live(my)) setState("");
      } catch (e) { if (jobs.live(my)) setState(`재생하지 못함: ${e.message}`); }
      finally { jobs.end(my); }
    }
    function stopNow() { const was = jobs.busy; jobs.cancel(); if (was) setState("멈춤"); }

    function move(d) {
      stopNow();
      if (!st.order.length) return;
      st = { ...st, n: (st.n + d + st.order.length) % st.order.length };
      persist(); load(); drawAll(); setState("");
    }
    $(`#${P}Go`).onclick = go;
    $(`#${P}Listen`).onclick = listenDemo;
    $(`#${P}Stop`).onclick = stopNow;
    $(`#${P}Jump`).onchange = e => {
      const i = Number(e.target.value);
      if (!Number.isInteger(i) || i === st.n % st.order.length) return;
      stopNow();
      st = { ...st, n: i };
      persist(); load(); drawAll(); setState("");
    };
    $(`#${P}Prev`).onclick = () => move(-1);
    $(`#${P}Next`).onclick = () => move(1);
    $(`#${P}ModeLive`).onclick = e => {
      const b = e.target.closest("[data-v]"); if (!b) return;
      stopNow();
      st = { ...st, mode: b.dataset.v }; persist(); setSetting(sk("mode"), st.mode);
      container.querySelectorAll(`#${P}ModeLive button`).forEach(y => y.classList.toggle("sel", y === b));
      if (st.mode !== "judge") mic.stopCheck();
      drawHead();
    };
    $(`#${P}ClickLive`).onclick = e => {
      const b = e.target.closest("[data-v]"); if (!b) return;
      stopNow();
      st = { ...st, click: b.dataset.v }; persist();
      drawAll();
    };
    $(`#${P}FretLive`).onclick = e => {
      const b = e.target.closest("[data-f]"); if (!b) return;
      stopNow();
      st = { ...st, fret: Number(b.dataset.f) }; persist(); load(); drawAll();
    };
    $(`#${P}Result`).addEventListener("click", e => {
      if (e.target.id !== `${P}Up` || !x) return;
      const L = lad(), step = o.step || 4, nb = Math.min(200, L.bpm + step);
      const fb = getSetting("line.freeBest", {}) || {};
      if (!fb[bestKey()] || fb[bestKey()] < L.bpm) { fb[bestKey()] = L.bpm; setSetting("line.freeBest", fb); }
      const oldKey = lkey();
      st = { ...st, lad: { ...st.lad, [oldKey]: { ...L, bpm: nb, fails: 0, best: L.best } }, free: { ...(st.free || {}), [oldKey]: 0 }, last: { ...st.last, suggest: false, next: `${nb} BPM으로 올림`, bpm: st.last.bpm } };
      persist();
      if (jobs.busy) setGrooveBpm(nb);
      drawHead(); drawResult();
    });
    $(`#${P}KeyLive`).onclick = e => {
      const b = e.target.closest("[data-k]"); if (!b) return;
      stopNow();
      st = { ...st, key: Number(b.dataset.k) }; persist(); load(); drawAll();
    };
    if (cfg.variation) $(`#${P}VaryLive`).onclick = e => {
      const b = e.target.closest("[data-v]"); if (!b) return;
      stopNow();
      st = { ...st, vary: b.dataset.v }; persist();
      container.querySelectorAll(`#${P}VaryLive button`).forEach(y => y.classList.toggle("sel", y === b));
      load(); drawAll();
    };
    $(`#${P}Comp`).onchange = e => { stopNow(); st = { ...st, comp: e.target.checked }; persist(); drawControls(); };
    container.querySelector(".bf-controls").addEventListener("click", e => {
      const b = e.target.closest("[data-bpm]"); if (!b || !x) return;
      if (jobs.busy && st.mode === "judge") return;   // 판정 중에는 못 바꿈. 같이·혼자 치기는 반복 중에도 바로 바뀜
      const L = lad(), nb = Math.max(40, Math.min(200, L.bpm + Number(b.dataset.bpm)));
      st = { ...st, lad: { ...st.lad, [lkey()]: { ...L, bpm: nb, fails: 0 } }, free: { ...(st.free || {}), [lkey()]: 0 } };
      persist(); drawHead();
      if (jobs.busy) setGrooveBpm(nb);
    });

    // ── 내 라인(넣기·지우기) ──
    function mineHtml() {
      return `<details class="tq-setup mine-box" id="${P}Mine"><summary>라인 넣기 <small class="muted">도수 라인 또는 TAB · 이 기기에만 저장</small></summary>
        <div class="field"><label>이름</label><input id="${P}MName" type="text" placeholder="예: 펑크 연습 1"></div>
        <div class="field"><label>넣는 방식</label>${segHtml(`${P}MKind`, [["deg", "도수 라인(키 바꾸기 가능)"], ["tab", "TAB(줄-프렛)"]], "deg")}</div>
        <div class="field mk-deg"><label>키 · 느낌 · 코드 진행</label><div class="btn-row" style="gap:6px">
          <select id="${P}MKey">${KEY_LIST.map(k => `<option value="${k}">${esc(keyName(KEYS[k]))}</option>`).join("")}</select>
          <select id="${P}MFeel"><option value="straight">스트레이트</option><option value="shuffle">셔플</option><option value="swing">스윙</option></select>
          <input id="${P}MProg" type="text" placeholder="I IV V I" style="flex:1"></div></div>
        <div class="field"><label>라인</label><textarea id="${P}MLine" rows="3" placeholder="도수: R:q 5:q 8:e b7:e 5:q | R:q ...  ·  TAB: 4-0:q 4-0:e 3-2:e 2-2:q ..."></textarea></div>
        <p class="muted small" style="margin:4px 0 0">도수 라인: 도수(R·b3·3·5·b7·8·&lt;접근음) + 길이(w h q e s, 점 .) + 기법(T 엄지·P 팝·h 해머·p 풀·m 고스트), 마디는 |, 쉼표 -:q. TAB: 줄(4=E)-프렛:길이. 악보·TAB을 주면 Claude가 js/data/user-lines.js에 넣어 배포할 수도 있음</p>
        <div class="btn-row" style="gap:8px;margin-top:6px"><button class="btn small primary" id="${P}MAdd" type="button">추가</button><span class="muted small" id="${P}MMsg"></span></div>
        <div id="${P}MList" class="mine-list"></div>
      </details>`;
    }
    function drawMine() {
      if (!cfg.mine) return;
      const mine = loadMyLines(cfg.mod);
      $(`#${P}MList`).innerHTML = mine.length ? mine.map(u => `<div class="mine-row"><span>${esc(u.name)} <small class="muted">${u.tab ? "TAB" : `${esc(u.key)} · ${esc(u.prog || "I")}`}</small></span><button class="btn small" type="button" data-del="${esc(u.id)}">지우기</button></div>`).join("") : `<p class="muted small">넣은 라인 없음</p>`;
    }
    if (cfg.mine) {
      bindPicker(container, `${P}MKind`);
      const kindNow = () => readSel(container, `${P}MKind`, "v") || "deg";
      $(`#${P}MKind`).addEventListener("click", () => setTimeout(() => container.querySelectorAll(".mk-deg").forEach(el => el.classList.toggle("hidden", kindNow() === "tab")), 0));
      $(`#${P}MAdd`).onclick = () => {
        const name = $(`#${P}MName`).value.trim() || "내 라인";
        const line = $(`#${P}MLine`).value.trim();
        const u = kindNow() === "tab" ? { name, tab: line } : { name, key: $(`#${P}MKey`).value, feel: $(`#${P}MFeel`).value, prog: $(`#${P}MProg`).value.trim() || "I", line };
        try {
          if (!line) throw new Error("라인이 비어 있음");
          const d = G.userDrill({ ...u, id: "test" }, cfg.mod);
          const errs = G.validateDrill(d).filter(e => !/BPM|난이도/.test(e));
          if (errs.length) throw new Error(errs[0]);
        } catch (e) { $(`#${P}MMsg`).textContent = `넣지 못함: ${e.message}`; return; }
        saveMyLine(cfg.mod, u);
        $(`#${P}MMsg`).textContent = "추가함";
        $(`#${P}MLine`).value = ""; $(`#${P}MName`).value = "";
        st = { ...st, order: freshOrderAfter(), n: Math.max(0, poolNow().length - 1) }; persist();
        drawMine(); if (load()) drawAll();
      };
      $(`#${P}MList`).onclick = e => {
        const b = e.target.closest("[data-del]"); if (!b) return;
        stopNow();
        deleteMyLine(cfg.mod, b.dataset.del);
        st = { ...st, order: freshOrderAfter(), n: 0 }; persist();
        drawMine(); if (load()) drawAll();
      };
      drawMine();
      if (!poolNow().length) $(`#${P}Mine`).open = true;
    }
    function freshOrderAfter() { list = poolNow(); return list.map(y => y.id); }

    if (load()) drawAll();
    persist();
    return () => { jobs.cancel(); stopGroove(); mic.dispose(); if (ev) ev.end(); };
  }

  return { settingsHtml, bindSettings, readSettings, mount, clearFinder: () => store.clear() };
}
