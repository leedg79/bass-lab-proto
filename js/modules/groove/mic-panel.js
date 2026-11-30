// 판정용 마이크 패널(입력 장치·감도·입력 확인·박자 보정) — RHYTHM·GROOVE·BASSLINE·SLAP 공용
// 작업(판정·보정)은 번호로 관리해서 이전·다음·종료로 언제든 취소할 수 있게 함
import * as T from "../technique/tech-core.js";
import { unlockAudio, getAudioContext, withTimeout } from "../../audio/context.js";
import { drum } from "../../audio/drums.js";
import { masterOut } from "../../audio/sampler.js";
import { openMic, listen, closeMic, micSupported, isMicOpen, listInputs, micInfo, setMonitor } from "../../audio/mic.js";
import { floorFromNoise, ReleaseDetector } from "../../audio/onset-core.js";
import { getSetting, setSetting } from "../../core/storage.js";
import { esc, segHtml } from "../scales/common.js";

const sleep = ms => new Promise(r => setTimeout(r, ms));
const KIND_TEXT = { builtin: "아이폰 마이크로 보임", headset: "이어폰·헤드셋 마이크로 보임", interface: "외부 입력(오디오 인터페이스 등)으로 보임" };

export function micPanelHtml(P) {
  return `
    <div class="tq-mic"><span id="${P}MicState" class="muted small">마이크 꺼짐</span><span class="tq-meter"><i id="${P}Meter"></i></span><button class="btn small" id="${P}Cal" type="button">박자 보정</button></div>
    <details class="tq-setup"><summary>마이크·입력 설정 <small class="muted">장치 · 감도 · 입력 확인</small></summary>
    <div class="tq-io">
      <div class="field"><label for="${P}Input">입력 장치</label><select id="${P}Input"><option value="">아이폰이 정한 기본 입력</option></select></div>
      <p class="muted small" id="${P}InputInfo" style="margin:4px 0 0">판정을 시작하거나 "입력 확인"을 누르면 장치 목록을 불러옴</p>
      <label class="tq-mon"><input type="checkbox" id="${P}Mon"> 베이스 소리를 이어폰으로 같이 듣기(입력 모니터링)</label>
      <details class="tq-help"><summary class="small">오디오 인터페이스·이어폰 연결 안내</summary>
        <p class="small">NUX Mighty Plug·iRig처럼 베이스를 직접 꽂는 장비를 쓰면 주변 소리가 섞이지 않아 판정이 정확함. "입력 확인"을 켜고 손뼉을 쳐서 점이 찍히지 않고 줄에만 반응하면 장비 입력이 맞음</p>
        <p class="small">이어폰은 장비의 헤드폰 단자에 꽂는 것을 권장함. 블루투스 이어폰은 소리가 늦게 들리고 마이크를 쓰는 동안 음질이 바뀔 수 있어 권장하지 않음</p>
        <p class="small">아이폰 마이크로 판정할 때는 앰프 소리를 조금 키우고 폰을 앰프 가까이 둠. 베이스는 저음이라 "민감"이 맞는 경우가 많음</p>
      </details>
    </div>
    <div class="field" style="margin-top:6px"><label>마이크 감도 (바로 바뀜)</label>${segHtml(`${P}Sens`, Object.entries(T.SENS).map(([k, v]) => [k, v.label]), getSetting("tech.sens", "mid"))}</div>
    <div class="tq-check">
      <button class="btn small" id="${P}Check" type="button">입력 확인</button>
      <div class="tq-strip" id="${P}Strip"><span class="muted small">치는 대로 잡힌 어택이 점으로 찍힘</span></div>
      <b id="${P}Count" class="small">0</b>
    </div>
    </details>`;
}

// opts: { setState(text), running() , onCancel() }
export function makeMic(container, P, api, { setState, running }) {
  const $ = s => container.querySelector(s);
  const setMic = t => { const el = $(`#${P}MicState`); if (el) el.textContent = t; };
  // 작업 번호
  const jobs = { id: 0, busy: false, stops: [], onIdle: null };
  jobs.start = () => { jobs.cancel(); jobs.busy = true; return ++jobs.id; };
  jobs.end = my => { if (my !== jobs.id) return; jobs.busy = false; jobs.stops.forEach(f => { try { f(); } catch (_) {} }); jobs.stops = []; if (jobs.onIdle) jobs.onIdle(); };
  jobs.cancel = () => { if (!jobs.busy) return; jobs.id++; jobs.busy = false; jobs.stops.forEach(f => { try { f(); } catch (_) {} }); jobs.stops = []; if (jobs.onIdle) jobs.onIdle(); };
  jobs.live = my => my === jobs.id;

  let meterTimer = null;
  const opts = () => { const sv = T.sensOf(getSetting("tech.sens", "mid")); return { floor: getSetting("tech.floor", 2e-6) * sv.floorMul, ratio: sv.ratio, deviceId: getSetting("audio.input", "") }; };
  const inject = () => window.__basslabGrooveInject;
  async function refreshInputs() {
    const sel = $(`#${P}Input`); if (!sel) return;
    const devs = await listInputs().catch(() => []);
    const want = getSetting("audio.input", "");
    sel.innerHTML = `<option value="">아이폰이 정한 기본 입력</option>` + devs.map(d => `<option value="${esc(d.deviceId)}" ${d.deviceId === want ? "selected" : ""}>${esc(d.label)}</option>`).join("");
    const info = micInfo();
    $(`#${P}InputInfo`).textContent = info ? `지금 듣는 입력: ${info.label || "이름 없음"} · ${KIND_TEXT[info.kind]}${devs.length > 1 ? ` · 입력 ${devs.length}개 있음` : ""}` : "판정을 시작하거나 \"입력 확인\"을 누르면 장치 목록을 불러옴";
    $(`#${P}Mon`).checked = !!(info && info.monitor);
  }
  async function ensure() {
    if (inject()) { setMic("시험용 입력"); return true; }
    if (!micSupported()) { setMic("이 브라우저는 마이크를 쓸 수 없음 — 판정 없이 연습"); return false; }
    try {
      const m = await openMic(opts());
      await refreshInputs();
      if (getSetting("audio.monitor", false)) setMonitor(true);
      setMic(getSetting("tech.latency", null) == null ? "마이크 켜짐 · 박자 보정 전(기본 지연 60ms)" : `마이크 켜짐 · 보정 지연 ${Math.round(getSetting("tech.latency", 0.06) * 1000)}ms`);
      if (!meterTimer) meterTimer = setInterval(() => { const lv = Math.min(1, Math.sqrt(m.level || 0) * 25); const b = $(`#${P}Meter`); if (b) b.style.width = `${Math.round(lv * 100)}%`; }, 80);
      return true;
    } catch (e) {
      setMic(e && e.name === "NotAllowedError" ? "마이크 권한이 없음 — 설정에서 허용하거나 판정 없이 연습" : `마이크를 열 수 없음: ${e.message}`);
      return false;
    }
  }
  // 어택 듣기: 시작하면 끄는 함수 반환(시험용 입력이면 빈 함수)
  const hear = fn => (inject() ? () => {} : listen({ onOnset: fn }));
  // 소리 끊김(음 길이 판정용): 고역 에너지가 짧은 시간에 크게 줄어드는 순간
  const hearRelease = fn => { if (inject()) return () => {}; const det = new ReleaseDetector({ floor: opts().floor }); return listen({ onEnergy: (t, e) => { const d = det.push(t, e); if (d != null) fn(d); } }); };
  const latency = () => getSetting("tech.latency", 0.06);

  async function calibrate() {
    if (jobs.busy) return;
    if (!running()) { api.toast("연습을 시작(재개)한 뒤 보정할 수 있음"); return; }
    if (!(await ensure())) return;
    stopCheck();
    const my = jobs.start();
    try {
      await withTimeout(unlockAudio(), 5000, "오디오 켜기");
      const ctx = getAudioContext();
      const energies = [], onsets = [];
      const off = listen({ onEnergy: (t, e) => energies.push([t, e]), onOnset: t => onsets.push(t) });
      jobs.stops.push(off);
      setState("보정 1/3 · 조용히 1초…"); await sleep(1100);
      if (!jobs.live(my)) return;
      setSetting("tech.floor", floorFromNoise(energies.map(v => v[1])));
      await openMic(opts());
      setState("보정 2/3 · 클릭 4번 — 치지 말고 들어만 봄");
      onsets.length = 0;
      const t0 = ctx.currentTime + 0.3, spb = 0.75;
      const quiet = Array.from({ length: 4 }, (_, k) => t0 + k * spb);
      quiet.forEach(t => drum("click", t, 1, masterOut(ctx)));
      await sleep((0.3 + 4 * spb) * 1000 + 200);
      if (!jobs.live(my)) return;
      const bleed = T.latencyFrom(quiet, onsets.slice(), 0.15);
      setState("보정 3/3 · 클릭 8번에 맞춰 뮤트한 줄을 짧게 튕김(첫 클릭부터)");
      onsets.length = 0;
      const t1 = ctx.currentTime + 1.2;
      const clicks = Array.from({ length: 8 }, (_, k) => t1 + k * spb);
      clicks.forEach((t, k) => drum("click", t, k % 4 === 0 ? 1 : 0.7, masterOut(ctx)));
      await sleep((1.2 + 8 * spb) * 1000 + 400);
      if (!jobs.live(my)) return;
      const r = T.latencyFrom(clicks, onsets.slice());
      if (!r) { setState(`어택을 충분히 못 잡음(${onsets.length}개). 조금 더 세게, 클릭에 맞춰 다시 보정`); return; }
      setSetting("tech.latency", Math.max(0, r.latency));
      setMic(`마이크 켜짐 · 보정 지연 ${Math.round(r.latency * 1000)}ms`);
      setState(`보정 완료 · 지연 ${Math.round(r.latency * 1000)}ms (${r.matched}/8 잡음)${bleed ? " · 스피커 클릭이 마이크에 들어감: 이어폰을 끼는 것이 정확함" : ""}`);
    } catch (e) { if (jobs.live(my)) setState(`보정하지 못함: ${e.message}`); }
    finally { jobs.end(my); }
  }

  let checkOff = null, checkTimer = null;
  function stopCheck() { if (checkOff) checkOff(); checkOff = null; if (checkTimer) clearInterval(checkTimer); checkTimer = null; const b = $(`#${P}Check`); if (b) b.textContent = "입력 확인"; }
  async function inputCheck() {
    if (checkOff) { stopCheck(); return; }
    if (jobs.busy) return;
    if (!running()) { api.toast("연습을 시작(재개)한 뒤 확인할 수 있음"); return; }
    if (!(await ensure())) return;
    await unlockAudio();
    const ctx = getAudioContext();
    const hits = [], t0 = ctx.currentTime;
    checkOff = listen({ onOnset: t => hits.push(t) });
    $(`#${P}Check`).textContent = "멈춤";
    const strip = $(`#${P}Strip`);
    checkTimer = setInterval(() => {
      const now = ctx.currentTime;
      strip.innerHTML = hits.filter(t => now - t < 4).map(t => `<i style="left:${Math.max(0, 100 - ((now - t) / 4) * 100)}%"></i>`).join("");
      $(`#${P}Count`).textContent = hits.length;
      if (now - t0 > 8) { stopCheck(); strip.innerHTML = `<span class="small">${hits.length ? `8초 동안 어택 ${hits.length}개를 잡음. 친 횟수와 비슷하면 이 위치·감도로 판정 가능` : "어택을 하나도 못 잡음. 폰을 앰프 가까이 두거나 감도를 \"민감\"으로"}</span>`; }
    }, 60);
  }

  $(`#${P}Cal`).onclick = calibrate;
  $(`#${P}Check`).onclick = inputCheck;
  $(`#${P}Input`).onchange = async e => {
    if (jobs.busy) return;
    setSetting("audio.input", e.target.value);
    if (isMicOpen() || e.target.value) { closeMic(); await ensure(); await refreshInputs(); }
    api.toast("입력 장치를 바꿨음. 박자 보정을 다시 하면 정확함");
  };
  $(`#${P}Mon`).onchange = async e => {
    const on = e.target.checked;
    setSetting("audio.monitor", on);
    if (on && !isMicOpen()) { if (!(await ensure())) { e.target.checked = false; return; } }
    setMonitor(on);
    const info = micInfo();
    if (on && info && info.kind === "builtin") api.toast("아이폰 마이크 입력이라 스피커로 들으면 소리가 울릴 수 있음 — 이어폰을 꼈을 때만 켬");
  };
  $(`#${P}Sens`).onclick = async e => {
    const b = e.target.closest("button[data-v]"); if (!b) return;
    $(`#${P}Sens`).querySelectorAll("button").forEach(y => y.classList.toggle("sel", y === b));
    setSetting("tech.sens", b.dataset.v);
    if (isMicOpen()) await openMic(opts());
    api.toast(`마이크 감도: ${T.sensOf(b.dataset.v).label}`);
  };

  function dispose() { jobs.cancel(); stopCheck(); if (meterTimer) clearInterval(meterTimer); if (!(api.eval && api.eval.isOn())) closeMic(); }
  return { jobs, ensure, hear, hearRelease, latency, stopCheck, dispose, inject };
}

// 판정 결과 HTML(박자): tech-core judge 결과
const fmtMs = v => (v == null ? "-" : `${Math.round(v)}ms`);
export const sgn = v => (v == null ? "-" : `${v > 0 ? "+" : ""}${Math.round(v)}ms`);
export function judgeHtml(r) {
  const tend = r.signedMs == null ? "" : Math.abs(r.signedMs) < 8 ? "박 위에서 고르게 침" : r.signedMs < 0 ? `평균 ${Math.round(-r.signedMs)}ms 빠름(앞으로 쏠림)` : `평균 ${Math.round(r.signedMs)}ms 늦음(뒤로 처짐)`;
  return `
    <div class="tq-verdict ${r.pass ? "ok" : "ng"}">${r.pass ? "통과" : "다시"} <small>${r.bpm} BPM</small></div>
    <div class="tq-stats">
      <div><b>${Math.round(r.hitRate * 100)}%</b><small>박에 맞춘 어택 (${r.hits}/${r.required})</small></div>
      <div><b>${fmtMs(r.meanMs)}</b><small>평균 오차</small></div>
      <div><b>${Math.round(r.within * 100)}%</b><small>±50ms 안</small></div>
      <div><b>${r.extras}</b><small>불필요한 어택(허용 ${r.allowedExtras})</small></div>
    </div>
    <p class="small" style="margin:8px 0 0">${esc(tend)}${r.misses ? ` · 빠진 음 ${r.misses}개` : ""}. 악보 색: <span class="j-dot good"></span>±25ms <span class="j-dot ok"></span>±50ms <span class="j-dot off"></span>그 이상 <span class="j-dot miss"></span>못 잡음</p>`;
}
export function timeHtml(time, bpm, clickName) {
  if (!time) return "";
  const tb = time.playedBpm;
  const secs = time.sections.map(s => `<li>${s.from + 1}~${s.to}마디 · ${s.click ? esc(clickName) : "클릭·반주 없음"}: 평균 ${sgn(s.meanMs)}${s.driftMsPerBar != null && Math.abs(s.driftMsPerBar) >= 3 ? ` · 마디마다 ${Math.abs(Math.round(s.driftMsPerBar))}ms씩 ${s.driftMsPerBar < 0 ? "빨라짐" : "느려짐"}` : ""} (${s.hits}/${s.n})</li>`).join("");
  const re = time.reentries.length ? `<p class="small" style="margin:6px 0 0">클릭이 돌아올 때 첫 박: ${time.reentries.map(v => (v == null ? "못 잡음" : sgn(v))).join(" · ")}</p>` : "";
  return `<div class="gv-time"><p class="small" style="margin:8px 0 0"><b>실제 연주 템포 ${tb ? tb.toFixed(1) : "-"} BPM</b> (설정 ${bpm})${tb ? ` · ${Math.abs(tb - bpm) < 0.5 ? "템포 유지" : tb > bpm ? `${(tb - bpm).toFixed(1)} BPM 빨라짐` : `${(bpm - tb).toFixed(1)} BPM 느려짐`}` : ""}</p><ul class="small gv-secs">${secs}</ul>${re}</div>`;
}
