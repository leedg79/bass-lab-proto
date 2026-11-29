// C5 보이싱 선택(v2.12.0): 네 가지 과제가 같은 화면 틀을 씀
//  switch    보이싱 바꿔 치기 — 진행 한 바퀴마다 보이싱 묶음을 바꿔서 반주 위에 치기(묶음별 듣기 포함). 묶음 전부 한 번씩 = 완료 1회
//  position  포지션 고정 미션 — 정한 프렛 구간 안에서만 진행 전체를 잡고 "정답 확인". 진행 한 바퀴 = 1회
//  topnote   맨 위 음 이어가기 — 맨 위 음이 가장 조금 움직이게 잡고 "정답 확인". 진행 한 바퀴 = 1회
//  situation 상황 카드 — 연주 상황을 보고 보이싱 묶음을 고른 뒤 정답 확인. 카드 5장 = 1회
// 연주 평가(마이크)는 쓰지 않음: 정답 확인 방식

import * as V from "./voicing-core.js";
import { startBacking, stopBacking, setBackingBpm, isBackingRunning, setCompOn } from "../../audio/backing-player.js";
import { unlockAudio, getAudioContext } from "../../audio/context.js";
import { loadInstrument, strum, masterOut } from "../../audio/sampler.js";
import { chordBoxSvg } from "../../render/chordbox.js";
import { keyName } from "../../theory/scales.js";
import { getSetting, setSetting } from "../../core/storage.js";
import { segHtml, bindPicker, readSel, keyPickerHtml, makeStore, pickKey } from "../scales/common.js";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const NAMES = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];

async function hear(v) {
  if (!v) return;
  try { await unlockAudio(); await loadInstrument("acoustic"); } catch (_) { return; }
  const ctx = getAudioContext();
  strum("acoustic", v.notes.map(n => n.midi).sort((a, b) => a - b), ctx.currentTime + 0.05, 1.8, { gain: 0.55, spread: 0.03, out: masterOut(ctx) });
}
const box = (v, cap, extra = "") => (v ? `<figure class="chord-cell vc-cell" data-midis="${v.notes.map(n => n.midi).join(",")}">${chordBoxSvg(v)}<figcaption>${esc(cap)}${extra}</figcaption></figure>` : `<div class="muted small vc-cell">${esc(cap)}<br>(이 구간엔 운지 없음)</div>`);

export function makeVoicingTask(mode) {
  const store = makeStore(`basslab:vc-${mode}`);
  const KEY = `vc.${mode}`;
  function settingsHtml() {
    const bpm = getSetting(`${KEY}.bpm`, 70);
    const desc = {
      switch: "같은 진행을 보이싱 묶음(바레·트라이어드·셸·Drop 2·텐션)마다 한 바퀴씩 바꿔 치기. 묶음 이름을 누르면 진행 전체를 그 보이싱으로 들을 수 있음. 묶음 전부 한 바퀴씩 = 완료 1회",
      position: "정해진 프렛 구간 안에서만 진행의 모든 코드를 잡기. 직접 잡아 본 뒤 \"정답 확인\"으로 운지와 소리를 비교. 진행 한 바퀴 = 완료 1회, 그 뒤 구간이 바뀜",
      topnote: "코드가 바뀌어도 맨 위 음(1번 줄 쪽 가장 높은 음)이 가장 조금 움직이도록 잡기. 목표 맨 위 음을 보고 잡은 뒤 \"정답 확인\". 진행 한 바퀴 = 완료 1회",
      situation: "연주 상황 카드를 보고 어떤 보이싱을 쓸지 고른 뒤 \"정답 확인\". 카드 5장 = 완료 1회"
    }[mode];
    return `
      ${mode === "situation" ? "" : `<div class="field"><label>키</label>${keyPickerHtml("vcKey", `${KEY}.key`)}</div>`}
      ${mode === "switch" ? `<div class="field" style="margin-top:14px"><label for="vcBpm">BPM <b id="vcBpmOut">${bpm}</b></label><input id="vcBpm" type="range" min="50" max="140" step="1" value="${bpm}"></div>` : ""}
      <p class="muted small" style="margin:4px 0 0">${desc}</p>`;
  }
  function bindSettings(root) {
    if (root.querySelector("#vcKey")) bindPicker(root, "vcKey");
    const r = root.querySelector("#vcBpm");
    if (r) r.oninput = () => { root.querySelector("#vcBpmOut").textContent = r.value; };
  }
  function readSettings(root) {
    const out = {};
    if (root.querySelector("#vcKey")) { out.key = Number(readSel(root, "vcKey")); setSetting(`${KEY}.key`, out.key); }
    const r = root.querySelector("#vcBpm");
    if (r) { out.bpm = Math.max(50, Math.min(140, Number(r.value) || 70)); setSetting(`${KEY}.bpm`, out.bpm); }
    return out;
  }

  function mount(container, api) {
    const s0 = api.getActive();
    const o = s0.options || {};
    const progs = (s0.topics || []).filter(t => V.VOICING_PROGS.some(([id]) => id === t));
    const list = progs.length ? progs : mode === "situation" ? [] : ["major251"];
    let st = store.load(s0.id) || { n: 0, units: 0, key: pickKey(o.key ?? -1), bpm: o.bpm || 70, fam: 0, idx: 0, region: 2, shown: false, cards: 0, card: null };
    const persist = () => store.save(s0.id, st);
    const $ = s => container.querySelector(s);
    const running = () => { const s = api.getActive(); return !!s && s.status === "running"; };
    const progId = () => list[st.n % list.length];
    let chords = list.length ? V.progChords(progId(), st.key) : [];
    let playing = false, bar = -1, loops = 0;

    const done = msg => { st = { ...st, units: st.units + 1 }; api.addUnit(1); api.toast(`${msg} · 이번 세션 ${st.units}회`); };

    // ── 상황 카드 ──
    if (mode === "situation") {
      if (!st.card) st.card = V.situationCard();
      container.innerHTML = `
        <div class="nf vc">
          <div class="nf-meta"><span>상황 카드</span><span id="vcProg"></span></div>
          <div class="vc-card" id="vcCard"></div>
          <div class="vc-pick" id="vcPick"></div>
          <div id="vcAns"></div>
          <div class="ctl-dock"><div class="btn-row" style="gap:8px"><button class="btn primary wide" id="vcShow" type="button">정답 확인</button><button class="btn" id="vcNext" type="button">다음 카드 ›</button></div></div>
        </div>`;
      const fams = ["barre", "triad-top", "triad-mid", "spread", "shell", "drop2", "drop2-low", "tension", "power"];
      let picked = null;
      const draw = () => {
        const c = st.card;
        $("#vcProg").textContent = `카드 ${st.cards % 5}/5 · 완료 ${st.units}회`;
        $("#vcCard").innerHTML = `<p class="vc-sit">${esc(c.text)}</p><p>코드: <b>${esc(c.chord)}</b></p>`;
        $("#vcPick").innerHTML = `<div class="seg wide-seg">${fams.map(f => `<button type="button" data-f="${f}" class="${picked === f ? "sel" : ""}">${esc(V.FAMILIES[f].name)}</button>`).join("")}</div>`;
        $("#vcAns").innerHTML = st.shown ? `<div class="vc-answer"><p>${picked ? (picked === c.family ? "✓ 맞음" : `✗ 고른 것: ${esc(V.FAMILIES[picked].name)}`) : ""} 추천: <b>${esc(V.FAMILIES[c.family].name)}</b></p><p class="muted small">${esc(c.tip)}</p>${box(c.answer, c.chord)}</div>` : "";
      };
      container.onclick = e => {
        const b = e.target.closest("[data-f]");
        if (b && !st.shown) { picked = b.dataset.f; draw(); }
        const cell = e.target.closest(".vc-cell[data-midis]");
        if (cell) hear(st.card.answer);
      };
      $("#vcShow").onclick = () => { if (!running()) { api.toast("세션을 재개한 뒤 진행할 수 있음"); return; } st.shown = true; persist(); draw(); hear(st.card.answer); };
      $("#vcNext").onclick = () => {
        if (!running()) { api.toast("세션을 재개한 뒤 진행할 수 있음"); return; }
        if (!st.shown) { api.toast("정답을 확인한 뒤 넘어감"); return; }
        st.cards++; if (st.cards % 5 === 0) done("상황 카드 5장");
        st.card = V.situationCard(Math.random, st.card.id); st.shown = false; picked = null; persist(); draw();
      };
      draw();
      return () => {};
    }

    // ── 진행 기반 세 과제 ──
    const fams = V.familiesFor(progId());
    function plan() {
      if (mode === "switch") return V.familyPlan(chords, fams[st.fam % fams.length]);
      if (mode === "position") { const [lo, hi] = V.REGIONS[st.region % V.REGIONS.length]; return V.regionPlan(chords, lo, hi); }
      return V.topLinePlan(chords);
    }
    let pl = plan();
    container.innerHTML = `
      <div class="nf vc">
        <div class="nf-meta"><span id="vcTitle"></span><span id="vcProg"></span></div>
        <div class="jam-chart" id="vcChart"></div>
        <div id="vcMission" class="vc-mission"></div>
        <div class="vc-row" id="vcRow"></div>
        <p class="muted small" id="vcTip"></p>
        <div class="ctl-dock">
          ${mode === "switch"
            ? `<div class="nf-actions"><button class="btn primary wide" id="vcPlay" type="button" data-autostart>반주 시작</button></div>
               <div class="btn-row" style="gap:8px;margin-top:8px"><button class="btn small" id="vcDemo" type="button"></button></div>`
            : `<div class="btn-row" style="gap:8px"><button class="btn primary wide" id="vcShow" type="button">정답 확인</button><button class="btn" id="vcNext" type="button">다음 코드 ›</button></div>`}
        </div>
      </div>`;

    function draw() {
      $("#vcTitle").textContent = `${V.VOICING_PROGS.find(([id]) => id === progId())[1]} · ${keyName(st.key, "major")} 키`;
      $("#vcChart").innerHTML = chords.map((c, i) => `<div class="jam-bar ${(mode === "switch" ? i === bar : i === st.idx) ? "now" : ""}"><small>${i + 1}</small><b>${esc(c.name)}</b></div>`).join("");
      if (mode === "switch") {
        const f = fams[st.fam % fams.length];
        $("#vcProg").textContent = `묶음 ${(st.fam % fams.length) + 1}/${fams.length} · 완료 ${st.units}회`;
        $("#vcMission").innerHTML = `<div class="seg wide-seg" id="vcFams">${fams.map((x, i) => `<button type="button" data-fam="${i}" class="${i === st.fam % fams.length ? "sel" : ""}">${esc(V.FAMILIES[x].name)}</button>`).join("")}</div>
          <p class="muted small" style="margin:6px 0 0">지금 묶음: <b>${esc(V.FAMILIES[f].name)}</b> — ${esc(V.FAMILIES[f].why)} · 운지를 누르면 소리</p>`;
        $("#vcRow").innerHTML = chords.map((c, i) => box(pl[i], c.name)).join("");
        $("#vcTip").textContent = playing ? "한 바퀴가 끝나면 다음 묶음으로 바뀜" : "반주를 시작하면 한 바퀴마다 다음 보이싱 묶음으로 넘어감";
        $("#vcDemo").textContent = st.demo ? "시범 코드 끄기(내가 치기)" : "시범 코드 켜기(앱이 치기)";
        $("#vcRow").querySelectorAll(".vc-cell").forEach((el, i) => el.classList.toggle("now", i === bar));
        return;
      }
      const i = st.idx % chords.length, v = pl[i], c = chords[i];
      $("#vcProg").textContent = `${i + 1}/${chords.length}번째 코드 · 완료 ${st.units}회`;
      if (mode === "position") {
        const [lo, hi] = V.REGIONS[st.region % V.REGIONS.length];
        $("#vcMission").innerHTML = `<p class="vc-sit"><b>${esc(c.name)}</b> · <b>${lo}~${hi}프렛</b> 안에서만 잡기</p>`;
      } else {
        $("#vcMission").innerHTML = `<p class="vc-sit"><b>${esc(c.name)}</b> · 목표 맨 위 음 <b>${v ? esc(V.topName(v)) : "-"}</b> (${v ? V.topString(v) : "-"}번 줄)</p>
          <p class="muted small">맨 위 음 줄기: ${pl.map((x, k) => `<span class="${k === i ? "vc-now" : ""}">${x ? esc(V.topName(x)) : "-"}</span>`).join(" → ")}</p>`;
      }
      $("#vcRow").innerHTML = st.shown ? box(v, c.name, v && v.family ? ` · ${esc(V.FAMILIES[v.family].name)}` : "") + (i > 0 ? `<div class="vc-prev">${box(pl[i - 1], `앞 코드 ${chords[i - 1].name}`)}</div>` : "") : `<p class="muted">직접 잡아 본 뒤 "정답 확인"</p>`;
      $("#vcTip").textContent = mode === "position" ? "같은 구간 안에서 앞 코드와 손가락이 가장 적게 움직이는 운지가 정답" : "맨 위 음이 같거나 반음·온음만 움직이는 운지가 정답";
    }

    if (mode === "switch") {
      async function play() {
        if (!running()) { api.toast("세션을 재개한 뒤 시작할 수 있음"); return; }
        $("#vcPlay").textContent = "음원 불러오는 중…";
        try {
          await startBacking({
            prog: progId(), key: st.key, bpm: st.bpm, compLevel: 0.6,
            voicer: (b, i) => (pl[i] ? pl[i].notes.map(n => n.midi) : undefined),
            onBar: (b, loop) => {
              bar = b;
              if (b === 0 && loop > 0) {
                st = { ...st, fam: st.fam + 1 }; pl = plan();
                if (st.fam % fams.length === 0) { done("보이싱 묶음 전부 한 바퀴씩"); st = { ...st, n: st.n + 1 }; if (list.length > 1) { stop(); chords = V.progChords(progId(), st.key); pl = plan(); draw(); return; } }
                persist();
              }
              draw();
            }
          });
          setCompOn(!!st.demo);
          playing = true; $("#vcPlay").textContent = "정지"; draw();
        } catch (e) { $("#vcPlay").textContent = "반주 시작"; api.toast("반주를 시작하지 못함"); }
      }
      function stop() { stopBacking(); playing = false; bar = -1; const b = $("#vcPlay"); if (b) b.textContent = "반주 시작"; draw(); }
      $("#vcPlay").onclick = () => (isBackingRunning() ? stop() : play());
      $("#vcDemo").onclick = () => { st = { ...st, demo: !st.demo }; persist(); setCompOn(!!st.demo); draw(); };
      container.onclick = e => {
        const fb = e.target.closest("[data-fam]");
        if (fb) { st = { ...st, fam: Number(fb.dataset.fam) }; pl = plan(); persist(); draw(); if (!playing) playProg(); return; }
        const cell = e.target.closest(".vc-cell[data-midis]");
        if (cell) hear({ notes: cell.dataset.midis.split(",").map(m => ({ midi: Number(m) })) });
      };
      // 묶음 듣기: 진행을 그 보이싱으로 한 번 들려줌
      async function playProg() {
        try { await unlockAudio(); await loadInstrument("acoustic"); } catch (_) { return; }
        const ctx = getAudioContext(), t0 = ctx.currentTime + 0.1;
        pl.forEach((v, i) => v && strum("acoustic", v.notes.map(n => n.midi).sort((a, b) => a - b), t0 + i * 1.4, 1.3, { gain: 0.5, spread: 0.025, out: masterOut(ctx) }));
      }
      const watch = setInterval(() => { if (playing && !running()) stop(); }, 400);
      draw();
      return () => { clearInterval(watch); if (playing) stopBacking(); };
    }

    $("#vcShow").onclick = () => { if (!running()) { api.toast("세션을 재개한 뒤 진행할 수 있음"); return; } st.shown = true; persist(); draw(); hear(pl[st.idx % chords.length]); };
    $("#vcNext").onclick = () => {
      if (!running()) { api.toast("세션을 재개한 뒤 진행할 수 있음"); return; }
      if (!st.shown) { api.toast("정답을 확인한 뒤 넘어감"); return; }
      st.idx++; st.shown = false;
      if (st.idx >= chords.length) {
        st.idx = 0; done(mode === "position" ? "구간 안에서 진행 한 바퀴" : "맨 위 음 이어가기 한 바퀴");
        st.n++; if (mode === "position") st.region = (st.region + 1 + Math.floor(Math.random() * 3)) % V.REGIONS.length;
        if (mode === "topnote") st.key = (st.key + 5) % 12;
        chords = V.progChords(progId(), st.key); pl = plan();
      }
      persist(); draw();
    };
    container.onclick = e => { const cell = e.target.closest(".vc-cell[data-midis]"); if (cell) hear({ notes: cell.dataset.midis.split(",").map(m => ({ midi: Number(m) })) }); };
    draw();
    return () => {};
  }
  return { settingsHtml, bindSettings, readSettings, mount, clearFinder: () => store.clear() };
}
void NAMES; void segHtml;
