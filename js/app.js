// BASS LAB 1단계: 화면 라우터와 화면 구성
import { MODULES, findModule, findLevel, findTask, moduleName, levelName, taskName, SESSION_TYPES, MODULE_ORDER, topicsFor, topicLabel } from "./data/catalog.js";
import * as Store from "./core/storage.js";
import { STEPS, COURSES, courseItem, itemCount } from "./data/courses.js";
import { practiceChartSvg, fmtMin, MOD_COLOR, defaultShown } from "./ui/practice-chart.js";
import * as S from "./core/session.js";
import { formatDuration, formatShort, localDateKey } from "./core/clock.js";
import * as J from "./core/journal.js";
import * as B from "./core/backup.js";
import * as Metro from "./audio/metronome.js";
import * as NoteFinder from "./modules/notes/finder-view.js";
import * as RandomChord from "./modules/chords/random-view.js";
import * as BpmChord from "./modules/chords/bpm-view.js";
import * as PlaySession from "./modules/chords/play-view.js";
import { KEYS as PLAY_KEYS, STYLES as PLAY_STYLES } from "./modules/chords/play-core.js";
import * as ScaleShape from "./modules/scales/shape-view.js";
import { ShapeRoot as ScaleRoot } from "./modules/scales/rootquiz-view.js";
import * as ScaleStart from "./modules/scales/start-view.js";
import * as ScaleMode from "./modules/scales/mode-view.js";
import * as ScaleTransition from "./modules/scales/transition-view.js";
import { renderDictionary } from "./modules/chords/dictionary-view.js";
import * as LickLearn from "./modules/licks/learn-view.js";
import * as LickOne from "./modules/licks/one-view.js";
import { renderLickHome, renderLickBasic, renderLickGenre, renderLickAll } from "./modules/licks/browse-view.js";
import * as GenreComping from "./modules/chords/comping-view.js";
import * as ChordScale from "./modules/scales/chordscale-view.js";
import { LickMove, LickVary, LickBacking } from "./modules/licks/apply-view.js";
import * as ChordMelody from "./modules/chords/melody-view.js";
import { makeVoicingTask } from "./modules/chords/voicing-view.js";
import { renderLickList } from "./modules/licks/list-view.js";
import { renderLickEditor } from "./modules/licks/editor-view.js";
import { loadMyLicks, mergeMyLicks } from "./modules/licks/my-licks.js";
import { getFlags as getLickFlags } from "./modules/licks/lick-flags.js";
import { renderJam } from "./modules/jam/jam-view.js";
import { makePatternTask } from "./modules/rhythm/pattern-view.js";
import { makeTechTask } from "./modules/technique/tech-view.js";
import { makeEarTask } from "./modules/ear/ear-view.js";
import * as RhythmReading from "./modules/rhythm/reading-view.js";
import * as RhythmPhrase from "./modules/rhythm/phrase-view.js";
import { strum, loadInstrument } from "./audio/sampler.js";
import { unlockAudio, audioHealth, resetAudio, releaseAudio } from "./audio/context.js";
import * as Ev from "./eval/evaluator.js";
import { BASS_CONTENT } from "./modules/groove/tasks.js";
import { micLevel, isMicOpen } from "./audio/mic.js";
import { summary as evalSummary, summaryText as evalText } from "./eval/eval-core.js";
import { paintRef, heatLevels } from "./render/marks.js";

const APP_VERSION = "1.2.2";

// 구현된 과제의 연습 화면 (모듈/과제 → 화면 모듈)
// 화면 모듈: settingsHtml, bindSettings, readSettings, mount, clearFinder
const CONTENT = {
  "notes/note-finder": NoteFinder,
  "chords/random-chord": RandomChord,
  "chords/bpm-chord": BpmChord,
  "chords/play-session": PlaySession,
  "scales/shape-learning": ScaleShape,
  "scales/shape-root": ScaleRoot,
  "scales/start-note": ScaleStart,
  "scales/mode-switch": ScaleMode,
  "scales/neck-transition": ScaleTransition,
  "licks/lick-learn": LickLearn,
  "licks/lick-one": LickOne,
  "chords/genre-comping": GenreComping,
  "scales/chord-scale": ChordScale,
  "licks/lick-move": LickMove,
  "licks/lick-vary": LickVary,
  "licks/lick-backing": LickBacking,
  "chords/chord-melody": ChordMelody,
  "chords/voicing-switch": makeVoicingTask("switch"),
  "chords/position-lock": makeVoicingTask("position"),
  "chords/top-note": makeVoicingTask("topnote"),
  "chords/situation-card": makeVoicingTask("situation"),
  "rhythm/strum-pattern": makePatternTask("strum"),
  "rhythm/rhythm-reading": RhythmReading,
  "rhythm/comping": makePatternTask("comp"),
  "rhythm/fingerstyle": makePatternTask("finger"),
  "rhythm/percussive": makePatternTask("perc"),
  "rhythm/phrase": RhythmPhrase,
  "ear/note-name": makeEarTask("note"),
  "ear/interval": makeEarTask("interval"),
  "ear/melodic": makeEarTask("melodic"),
  "ear/harmonic": makeEarTask("harmonic"),
  "ear/chord-ear": makeEarTask("chord"),
  "ear/phrase-transcribe": makeEarTask("phrase"),
  // BASS LAB 과제(같은 키는 기타 화면을 덮어씀)
  ...BASS_CONTENT
};
// 과제에 pending이 있으면(예: Scales 코드 전환하며 익히기) 아직 연습 화면 없음
const TECH_TASKS = Object.fromEntries(["t1", "t2", "t3", "t4", "t5"].map(l => [l, makeTechTask(l)]));
const contentFor = (mod, task, level) => {
  if (mod === "technique" && task === "drill") return TECH_TASKS[level] || null; const t = findTask(mod, level, task); return t && t.pending ? null : CONTENT[`${mod}/${task}`] || null; };
function clearContent() { [...Object.values(CONTENT), ...Object.values(TECH_TASKS)].forEach(c => c.clearFinder && c.clearFinder()); }

// ───────────── 공용 도우미 ─────────────
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const view = $("#view");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const modColor = id => `var(--m-${MODULE_ORDER.includes(id) ? id : "notes"})`;
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const pad = n => String(n).padStart(2, "0");

let cleanup = [];
function onCleanup(fn) { cleanup.push(fn); }
function runCleanup() { cleanup.forEach(fn => { try { fn(); } catch (_) {} }); cleanup = []; }

function go(hash, { replace = false } = {}) {
  const target = "#/" + hash.replace(/^#?\/?/, "");
  if (replace) { history.replaceState(null, "", target); render(); }
  else if (location.hash === target) render();
  else location.hash = target;
}

let toastTimer = null;
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 2600);
}

// 선택형 대화상자: actions = [{key, label, kind}] → 누른 key 반환 (바깥 누르면 null)
function ask(title, bodyHtml, actions) {
  return new Promise(resolve => {
    const m = $("#modal");
    $("#modalTitle").textContent = title;
    $("#modalBody").innerHTML = bodyHtml;
    const box = $("#modalActions");
    box.innerHTML = actions.map(a => `<button class="btn ${a.kind || ""} wide" data-k="${esc(a.key)}" type="button">${esc(a.label)}</button>`).join("");
    const close = v => { m.classList.add("hidden"); m.onclick = null; resolve(v); };
    box.onclick = e => { const b = e.target.closest("button[data-k]"); if (b) close(b.dataset.k); };
    m.onclick = e => { if (e.target === m) close(null); };
    m.classList.remove("hidden");
  });
}

// ───────────── 화면 꺼짐 방지 ─────────────
let wakeLock = null;
async function holdScreen(on) {
  try {
    if (on && "wakeLock" in navigator && !wakeLock && document.visibilityState === "visible") {
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", () => { wakeLock = null; });
    } else if (!on && wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch (_) { wakeLock = null; }
}

// ───────────── 메트로놈 상태 (세션 공통) ─────────────
const metro = {
  on: false,
  resumeAfterPause: false,
  bpm: Store.getSetting("bpm", 90),
  beats: Store.getSetting("beats", 4)
};
async function metroStart() {
  try {
    await Metro.startMetronome({ bpm: metro.bpm, beatsPerBar: metro.beats });
    metro.on = true;
  } catch (e) {
    metro.on = false;
    toast("소리를 켤 수 없음: " + e.message);
  }
}
function metroStop() {
  Metro.stopMetronome();
  metro.on = false;
}

// ───────────── 라우팅 ─────────────
function parseRoute() {
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  return parts;
}

function parentOf(parts) {
  const [a, b, c, d] = parts;
  if (a === "m") {
    if (b === "licks" && d === "lick-one") return Store.getSetting("lk.from", `m/licks/${c}`);
    if (b === "licks" && ["l1", "l2", "l3", "l4", "l5", "l6"].includes(c) && !d) return "m/licks/basic";
    if (d) { const lv = findLevel(b, c); return lv && lv.tasks.filter(t => !t.hidden).length === 1 ? `m/${b}` : `m/${b}/${c}`; }
    if (c) return `m/${b}`;
    return "";
  }
  if (a === "session") {
    const s = S.getActive();
    if (s && s.module === "licks" && s.task === "lick-one") return Store.getSetting("lk.from", `m/licks/${s.level}`);
    return s ? `m/${s.module}/${s.level}` : "";
  }
  if (a === "journal") {
    if (b === "d") { const [y, m] = c.split("-"); return `journal/m/${y}-${m}`; }
    if (b === "m") return `journal/y/${c.split("-")[0]}`;
    return "";
  }
  if (a === "log") return "journal";
  return "";
}

const MIC_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const SLIDERS_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>';
const NAV = {
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span>뒤로</span>',
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/></svg><span>홈</span>'
};
function setTop(title, parts) {
  $("#topTitle").innerHTML = title ? esc(title) : "<b>BASS</b> LAB";
  const back = $("#backBtn"), home = $("#homeBtn");
  const isHome = parts.length === 0;
  // 홈: 왼쪽 = 데이터 관리, 오른쪽 = 학습일지 / 나머지 화면: 뒤로 · 홈
  back.classList.toggle("tool", isHome);
  home.classList.toggle("tool", isHome);
  back.innerHTML = isHome ? `${ICON.data.replace("<svg ", '<svg aria-hidden="true" ')}<span>데이터</span>` : NAV.back;
  home.innerHTML = isHome ? `${ICON.journal.replace("<svg ", '<svg aria-hidden="true" ')}<span>학습일지</span>` : NAV.home;
  back.setAttribute("aria-label", isHome ? "데이터 관리" : "뒤로가기");
  home.setAttribute("aria-label", isHome ? "학습일지" : "홈");
  back.onclick = () => go(isHome ? "data" : parentOf(parts));
  home.onclick = () => go(isHome ? "journal" : "");
}

let prevMain = null;
function notifyAutoEnd(r) {
  if (!r) return;
  toast(r.saved ? `세션 자동 종료 · 연습시간 ${formatDuration(r.record.activeSec)} 기록함` : "연습시간 1분 미만이라 기록하지 않고 종료함");
}
let course = null;   // { step, idx, item, path } 단계별 코스에서 들어온 과제

function render() {
  const parts = parseRoute();
  // 세션 화면을 벗어나면 자동 종료(연습시간 1분 이상 또는 완료 1회 이상이면 기록)
  if (prevMain === "session" && parts[0] !== "session" && S.getActive()) {
    metroStop(); holdScreen(false);
    S.autoEnd("leave").then(r => { S.consumeAutoEnd(); notifyAutoEnd(r); });
  }
  prevMain = parts[0];
  // 단계별 코스 설정은 그 과제 화면과 세션 화면에서만 유지
  if (course && !(parts[0] === "session" || (parts[0] === "m" && parts.slice(1, 4).join("/") === course.path))) { course = null; Store.clearOverrides(); }
  runCleanup();
  const [a, b, c, d] = parts;
  let title = "";
  try {
    if (!a) title = renderHome();
    else if (a === "m" && b && c && d) title = renderTask(b, c, d);
    else if (a === "m" && b && c) title = renderTasks(b, c);
    else if (a === "m" && b) title = renderLevels(b);
    else if (a === "session") title = renderSession();
    else if (a === "done" && b) title = renderDone(b);
    else if (a === "journal") title = renderJournal(b, c);
    else if (a === "log") title = renderLog(b);
    else if (a === "data") title = renderData();
    else if (a === "jam") title = renderJamPage();
    else { go("", { replace: true }); return; }
  } catch (e) {
    console.error(e);
    view.innerHTML = `<div class="empty-state">화면을 표시하지 못함: ${esc(e.message)}</div>`;
  }
  if (title === null) return; // 다른 화면으로 이동 처리됨
  setTop(title, parts);
  updateDock();
  window.scrollTo(0, 0);
}

// ───────────── 백킹 트랙 ─────────────
function renderJamPage() {
  view.innerHTML = `
    
    <div id="jamArea" style="display:grid;gap:14px"></div>`;
  onCleanup(renderJam($("#jamArea"), { toast }));
  onCleanup(() => releaseAudio());
  return "백킹 트랙";
}

// 코드 다이어그램을 누르면 그 운지를 스트럼으로 들려줌(모든 화면 공통)
document.addEventListener("click", async e => {
  const cell = e.target.closest(".chord-cell[data-midis]");
  if (!cell) return;
  try {
    const ctx = await unlockAudio();
    await loadInstrument("acoustic");
    strum("acoustic", cell.dataset.midis.split(",").map(Number), ctx.currentTime + 0.03, 1.6, { gain: 0.55, spread: 0.03 });
    cell.classList.add("ringing"); setTimeout(() => cell.classList.remove("ringing"), 600);
  } catch (_) {}
});

// ───────────── 홈 ─────────────
const ICON = {
  jam: '<svg viewBox="0 0 24 24"><path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>',
  journal: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg>',
  data: '<svg viewBox="0 0 24 24"><path d="M12 3v10M8 9l4 4 4-4"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>',
  notes: '<svg viewBox="0 0 24 24"><path d="M3 7h18M3 12h18M3 17h18M9 4v16M15 4v16"/></svg>',
  chords: '<svg viewBox="0 0 24 24"><rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M9.7 3.5v17M14.3 3.5v17M5 9h14M5 14.5h14"/></svg>',
  rhythm: '<svg viewBox="0 0 24 24"><path d="M4 17V9M9 17V5M14 17v-6M19 17V7M3 20h18"/></svg>',
  scales: '<svg viewBox="0 0 24 24"><path d="M4 19h4v-4h4v-4h4V7h4"/></svg>',
  licks: '<svg viewBox="0 0 24 24"><path d="M3 14c2-5 4-5 6 0s4 5 6 0 4-5 6 0"/></svg>',
  technique: '<svg viewBox="0 0 24 24"><path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/></svg>',
  groove: '<svg viewBox="0 0 24 24"><circle cx="7" cy="16" r="3"/><circle cx="17" cy="14" r="3"/><path d="M10 16V5l10-2v11"/></svg>',
  bassline: '<svg viewBox="0 0 24 24"><path d="M3 18h4v-5h5V8h5V4h4"/><circle cx="7" cy="18" r="1.6"/><circle cx="12" cy="13" r="1.6"/><circle cx="17" cy="8" r="1.6"/></svg>',
  slap: '<svg viewBox="0 0 24 24"><path d="M7 11V5.5a1.5 1.5 0 0 1 3 0V11M10 10V4a1.5 1.5 0 0 1 3 0v6M13 10V5a1.5 1.5 0 0 1 3 0v6M16 11V8a1.5 1.5 0 0 1 3 0v5a7 7 0 0 1-7 7h-1a6 6 0 0 1-5.2-3L3.5 13a1.5 1.5 0 0 1 2.6-1.5L7 13"/></svg>',
  ear: '<svg viewBox="0 0 24 24"><path d="M7 15a5 5 0 1 1 9-3c0 2.5-2 3-3 4.5S12 21 10 21"/><path d="M10 12a2 2 0 1 1 3.5 1.3"/></svg>'
};

function renderHome() {
  const mode = Store.getSetting("home.view", "module");
  const step = Math.min(5, Math.max(1, Number(Store.getSetting("home.step", 1)) || 1));
  const range = Store.getSetting("home.range", "week") === "month" ? "month" : "week";
  const viewSeg = `<div class="seg home-view" id="homeView"><button type="button" data-v="module" class="${mode === "module" ? "sel" : ""}">모듈</button><button type="button" data-v="step" class="${mode === "step" ? "sel" : ""}">레벨</button></div>`;
  view.innerHTML = `
    <section class="pc-card" id="pcCard">
      <div class="pc-head">
        <div class="today" id="today"><span class="muted">오늘</span> <b>-</b></div>
        <div class="seg pc-range" id="pcRange"><button type="button" data-r="week" class="${range === "week" ? "sel" : ""}">1주</button><button type="button" data-r="month" class="${range === "month" ? "sel" : ""}">1달</button></div>
      </div>
      <div class="pc-chart" id="pcChart"></div>
      <div class="pc-legend" id="pcLegend"></div>
    </section>
    <div class="home-sub"><h2>연습 메뉴</h2>${viewSeg}</div>
    ${mode === "step" ? `
    <div class="step-tabs" id="stepTabs">${STEPS.map(x => `<button type="button" data-step="${x.id}" class="${x.id === step ? "sel" : ""}"><b>${esc(x.tag || x.id)}</b><span>${esc(x.name)}</span></button>`).join("")}</div>
    <p class="step-goal">${esc(STEPS[step - 1].goal)}</p>
    <div class="list course-list" id="courseList">
      ${COURSES[step].map((it, i) => it.pending ? `
        <div class="list-item course-item pending" style="--mc:${modColor(it.mod)}">
          <span class="cbar"></span>
          <div class="txt"><b>${esc(it.title)}</b><span>${esc(moduleName(it.mod))} · ${esc(it.note)}</span></div>
          <span class="tag">준비 중</span>
        </div>` : `
        <button class="list-item course-item" type="button" data-ci="${i}" style="--mc:${modColor(it.mod)}">
          <span class="cbar"></span>
          <div class="txt"><b>${esc(it.title)}</b><span>${esc(moduleName(it.mod))} · ${esc(levelName(it.mod, it.lvl))} · ${esc(taskName(it.mod, it.lvl, it.task))}${it.note ? ` — ${esc(it.note)}` : ""}</span></div>
          <span class="done-count" data-cnt="${i}"></span>
          <div class="chev">›</div>
        </button>`).join("")}
    </div>` : `
    <div class="module-grid">
      ${MODULES.map(m => `
        <button class="module-card" type="button" data-mod="${m.id}" style="--mc:${modColor(m.id)}" aria-label="${esc(m.name)} · ${esc(m.sub)}">
          <span class="mc-ic">${ICON[m.id] || ""}</span>
          <strong>${esc(m.name)}</strong>
        </button>`).join("")}
      <button class="module-card" type="button" data-go="jam" style="--mc:var(--accent)" aria-label="백킹 트랙">
        <span class="mc-ic">${ICON.jam}</span>
        <strong>백킹 트랙</strong>
      </button>
    </div>`}
    <div id="homeNotice"></div>`;
  view.onclick = e => {
    const v = e.target.closest("#homeView [data-v]");
    if (v) { Store.setSetting("home.view", v.dataset.v); return renderHome(); }
    const r = e.target.closest("#pcRange [data-r]");
    if (r) { Store.setSetting("home.range", r.dataset.r); return renderHome(); }
    const st = e.target.closest("#stepTabs [data-step]");
    if (st) { Store.setSetting("home.step", Number(st.dataset.step)); return renderHome(); }
    const ci = e.target.closest("[data-ci]");
    if (ci) return openCourseItem(step, Number(ci.dataset.ci));
    const m = e.target.closest("[data-mod]");
    if (m) return go(`m/${m.dataset.mod}`);
    const g = e.target.closest("[data-go]");
    if (g) go(g.dataset.go);
  };
  Store.getAllSessions().then(list => {
    const today = localDateKey(Date.now());
    const d = J.summarizeDay(list, today);
    const el = $("#today");
    if (el) el.innerHTML = `<span class="muted">오늘</span> <b>${formatShort(d.totals.sec)}</b>`;   // v1.2.1 홈은 연습시간만(완료 횟수는 학습일지에)
    const pts = J.practiceSeries(list, today, range);
    // 모듈 색상 칩: 누르면 그 모듈 선 켜기·끄기(고른 칩은 기억), 총량은 항상
    const saved = Store.getSetting("home.pcMods", null);
    let shown = Array.isArray(saved) ? saved.filter(m => J.CHART_MODULES.includes(m)) : defaultShown(pts, J.CHART_MODULES);
    const paintPc = () => {
      if ($("#pcChart")) $("#pcChart").innerHTML = practiceChartSvg(pts, shown);
      if ($("#pcLegend")) $("#pcLegend").innerHTML = `<span class="pc-chip on" style="--c:#f4efe8" title="총량" aria-label="총량(항상 표시)"></span>` +
        J.CHART_MODULES.map(m => `<button type="button" class="pc-chip ${shown.includes(m) ? "on" : ""}" data-pcm="${m}" style="--c:${MOD_COLOR[m]}" title="${esc(moduleName(m))}" aria-label="${esc(moduleName(m))} 선 ${shown.includes(m) ? "끄기" : "켜기"}" aria-pressed="${shown.includes(m)}"></button>`).join("");
    };
    paintPc();
    const lg = $("#pcLegend");
    if (lg) lg.onclick = e => {
      const c = e.target.closest("[data-pcm]"); if (!c) return;
      e.stopPropagation();
      const m = c.dataset.pcm;
      shown = shown.includes(m) ? shown.filter(x => x !== m) : [...shown, m];
      Store.setSetting("home.pcMods", shown); paintPc();
    };
    if (mode === "step") {
      let done = 0, total = 0;
      COURSES[step].forEach((it, i) => {
        if (it.pending) return;
        total++;
        const n = itemCount(it, list);
        if (n) done++;
        const c = view.querySelector(`[data-cnt="${i}"]`);
        if (c) c.innerHTML = n ? `<span class="tag accent">${n}회</span>` : "";
      });
      const g = $(".step-goal");
      if (g) g.innerHTML = `${esc(STEPS[step - 1].goal)} <span class="muted">· 해 본 항목 ${done}/${total}</span>`;
    }
    const last = Store.getSetting("lastBackupAt", 0);
    const stale = list.length > 0 && (!last || Date.now() - last > 7 * 864e5);
    const n = $("#homeNotice");
    if (n && stale) {
      n.innerHTML = `<div class="notice">${last ? `마지막 백업 후 ${Math.floor((Date.now() - last) / 864e5)}일이 지났음` : "아직 백업한 적이 없음"}. 기록은 이 기기에만 저장되므로 주기적으로 JSON 백업을 권장함<br><button class="btn small warn" type="button" data-go="data">백업하러 가기</button></div>`;
    }
  });
  return "";
}

// 단계별 코스 항목 → 미리 정한 주제·설정을 이 세션에만 적용하고 과제 화면으로
function openCourseItem(step, idx) {
  const it = courseItem(step, idx);
  if (!it || it.pending) return;
  const path = `${it.mod}/${it.lvl}/${it.task}`;
  const ov = { ...(it.set || {}) };
  if (it.topics.length) ov[`topics:${path}`] = it.topics;
  Store.setOverrides(ov);
  course = { step, idx, item: it, path };
  go(`m/${path}`);
}

// ───────────── 레벨 선택 ─────────────
function renderLevels(modId) {
  const m = findModule(modId);
  if (!m) { go("", { replace: true }); return null; }
  if (modId === "licks") return renderLickHome(view, { go });
  view.innerHTML = `
    <div class="page-head">
      <div class="eyebrow">${esc(m.name)} · 레벨 선택</div>
      <h1>${esc(m.name)}</h1>
      <p>${esc(m.sub)}</p>
    </div>
    <div class="list">
      ${m.levels.map(l => `
        <button class="list-item" type="button" data-lvl="${l.id}">
          <div class="txt"><b>${esc(l.name)}</b><span>${esc(l.desc)}</span></div>
          <div class="chev">›</div>
        </button>`).join("")}
    </div>`;
  view.onclick = e => { const b = e.target.closest("[data-lvl]"); if (b) go(`m/${modId}/${b.dataset.lvl}`); };
  return m.name;
}

// ───────────── 과제 선택 ─────────────
function renderTasks(modId, lvlId) {
  if (modId === "licks") {
    if (lvlId === "basic") return renderLickBasic(view, { go });
    if (lvlId === "all") return renderLickAll(view, { go });
    if (lvlId.startsWith("g-")) return renderLickGenre(view, lvlId.slice(2), { go });
  }
  const m = findModule(modId), l = findLevel(modId, lvlId);
  if (!m || !l) { go(`m/${modId}`, { replace: true }); return null; }
  // 과제가 하나뿐인 레벨은 과제 선택 화면을 건너뛰고 바로 세션 설정으로(v2.12.1)
  const only = l.tasks.filter(t => !t.hidden);
  if (only.length === 1) { go(`m/${modId}/${lvlId}/${only[0].id}`, { replace: true }); return null; }
  view.innerHTML = `
    <div class="page-head">
      <div class="eyebrow">${esc(m.name)} · ${esc(l.name)} · 과제 선택</div>
      <h1>${esc(l.name)}</h1>
      <p>${esc(l.desc)}</p>
    </div>
    <div class="list">
      ${l.tasks.filter(t => !t.hidden).map(t => `
        <button class="list-item" type="button" data-task="${t.id}">
          <div class="txt"><b>${esc(t.name)}</b><span>${esc(t.unit.label)}</span></div>
          <span class="tag">${esc(SESSION_TYPES[t.type] || t.type)}</span>
          <div class="chev">›</div>
        </button>`).join("")}
    </div>`;
  view.onclick = e => { const b = e.target.closest("[data-task]"); if (b) go(`m/${modId}/${lvlId}/${b.dataset.task}`); };
  return m.name;
}

// ───────────── 과제 화면(시작 전) ─────────────
function renderTask(modId, lvlId, taskId) {
  const m = findModule(modId), l = findLevel(modId, lvlId), t = findTask(modId, lvlId, taskId);
  if (!m || !l || !t) { go(`m/${modId}/${lvlId}`, { replace: true }); return null; }
  const active = S.getActive();
  if (active && active.module === modId && active.level === lvlId && active.task === taskId) {
    go("session", { replace: true });
    return null;
  }
  const otherActive = !!active;
  if (t.reference && modId === "licks") {
    view.innerHTML = `
      <div class="session-layout">
        <div class="panel session-head span-all">
          <div class="crumbs">${esc(m.name)} · ${esc(l.name)}</div>
          <h1>${esc(t.name)}</h1>
          <div class="tag-row"><span class="tag">${taskId === "my-edit" ? "입력·편집" : "목록·표시"} · 기록 없음</span></div>
        </div>
        <div class="span-all" id="lickArea" style="display:grid;gap:14px"></div>
      </div>`;
    if (taskId === "my-edit") onCleanup(renderLickEditor($("#lickArea"), { toast, ask }));
    else renderLickList($("#lickArea"), { level: lvlId, toast, ask });
    return m.name;
  }
  if (t.reference && modId === "chords") {
    view.innerHTML = `
      <div class="session-layout">
        <div class="panel session-head span-all">
          <div class="crumbs">${esc(m.name)} · ${esc(l.name)}</div>
          <h1>${esc(t.name)}</h1>
          <div class="tag-row"><span class="tag">참고 기능 · 기록 없음</span></div>
        </div>
        <div class="span-all" id="dictArea" style="display:grid;gap:14px"></div>
      </div>`;
    renderDictionary($("#dictArea"), { level: lvlId });
    return m.name;
  }
  const content = contentFor(modId, taskId, lvlId);
  const topics = topicsFor(modId, lvlId, taskId);
  const topicKey = `topics:${modId}/${lvlId}/${taskId}`;
  const savedTopics = Store.getSetting(topicKey, null);
  const usable = topics.filter(tp => !tp.pending);
  const selected = new Set((savedTopics || [usable[0] && usable[0].id]).filter(id => usable.some(t => t.id === id)));
  view.innerHTML = `
    <div class="session-layout">
      <div class="panel session-head span-all">
        <div class="crumbs">${esc(m.name)} · ${esc(l.name)}</div>
        <h1>${esc(t.name)}</h1>
        <div class="btn-row" style="gap:6px;flex-wrap:wrap">
          <span class="tag accent">${esc(SESSION_TYPES[t.type] || t.type)}</span>
          <span class="tag">${esc(t.unit.label)}</span>
        </div>
      </div>
      ${course && course.path === `${modId}/${lvlId}/${taskId}` ? `<div class="course-banner span-all"><b>${esc(STEPS[course.step - 1].name)} 코스</b> · ${esc(course.item.title)}<br><span class="muted small">코스에서 정한 학습 주제·설정이 미리 골라져 있음. 이 세션에만 적용되고 모듈 메뉴의 내 설정은 바뀌지 않음</span></div>` : ""}
      ${topics.length ? `<div class="panel span-all" id="topicPanel">
        <div class="topic-head"><h3 class="panel-title">학습 주제</h3><button type="button" class="btn small ghost" id="topicAll">전체 선택</button></div>
        <div class="topic-list">${topics.map(tp => `<label class="topic ${tp.pending ? "pending" : ""}"><input type="checkbox" value="${esc(tp.id)}" ${selected.has(tp.id) ? "checked" : ""} ${tp.pending ? "disabled" : ""}><span>${esc(tp.name)}${tp.pending ? ` <small>${esc(tp.pending)}</small>` : ""}</span></label>`).join("")}</div>
        <p class="muted small" style="margin:10px 0 0">1개만 고르거나 여러 개를 골라 섞어 연습할 수 있음</p>
      </div>` : ""}
      ${content ? `<div class="panel span-all"><h3 class="panel-title">세션 설정</h3>${content.settingsHtml(lvlId)}</div>` : `<div class="panel placeholder span-all">
        ${t.reference
          ? `<b>참고 기능</b><br>Chord Dictionary는 연습 세션이 아니라 참고 기능이라 기록하지 않음. 사전 화면은 ${m.stage}단계에서 구현 예정임`
          : `<b>학습 콘텐츠 준비 중</b><br>이 과제의 실제 연습 화면은 ${t.pending ? esc(t.pending) : `개발 ${m.stage}단계에서 구현됨`}. 지금은 학습 주제를 골라 세션 시작·일시정지·종료와 기록·학습일지를 사용할 수 있음`}
      </div>`}
      ${t.reference ? "" : `
      <div class="span-all ctl-dock task-dock">
        ${otherActive ? `<div class="autopause" style="margin-bottom:10px">다른 세션이 진행 중임: ${esc(moduleName(active.module))} · ${esc(taskName(active.module, active.level, active.task))}</div>` : ""}
        <button class="btn primary wide" id="startBtn" type="button" style="min-height:58px;font-size:18px">세션 시작</button>
        <p class="muted small" style="text-align:center;margin:0">설정은 세션 중에도 바꿀 수 있음 · 화면을 나가면 자동 종료</p>
      </div>`}
    </div>`;
  if (content) content.bindSettings(view);
  const readTopics = () => $$("#topicPanel input:checked").map(i => i.value);
  if ($("#topicAll")) {
    const syncAll = () => { $("#topicAll").textContent = readTopics().length === usable.length ? "전체 해제" : "전체 선택"; };
    $("#topicAll").onclick = () => {
      const all = readTopics().length !== usable.length;
      $$("#topicPanel input:not([disabled])").forEach(i => { i.checked = all; });
      syncAll();
    };
    $("#topicPanel").addEventListener("change", syncAll);
    syncAll();
  }
  const btn = $("#startBtn");
  if (btn) btn.onclick = async () => {
    const chosen = readTopics();
    if (usable.length && !chosen.length) { toast("학습 주제를 1개 이상 선택해야 함"); return; }
    if (topics.length) Store.setSetting(topicKey, chosen);
    const options = content ? content.readSettings(view) : {};
    if (S.getActive()) {
      const cur = S.getActive();
      const k = await ask("진행 중인 세션이 있음", `<p>${esc(moduleName(cur.module))} · ${esc(taskName(cur.module, cur.level, cur.task))} 세션이 아직 종료되지 않았음. 한 번에 하나의 세션만 진행할 수 있음</p>`, [
        { key: "goto", label: "진행 중 세션으로 이동", kind: "primary" },
        { key: "end", label: "그 세션을 종료·기록하고 새로 시작" },
        { key: "cancel", label: "취소", kind: "ghost" }
      ]);
      if (k === "goto") return go("session");
      if (k !== "end") return;
      metroStop();
      await S.endSession();
    }
    clearContent();
    S.startSession({ module: modId, level: lvlId, task: taskId, type: t.type, options, topics: chosen });
    go("session");
  };
  return m.name;
}

// ───────────── 진행 중 세션 화면 ─────────────
// 연주 평가를 붙일 수 있는 모듈(Notes ~ Technique)
const EVAL_MODULES = ["notes", "rhythm", "groove", "bassline", "slap"];
// 마이크 판정이 없는 과제(v2.10.0: 코드 구성음 평가 삭제)
const NO_EVAL = new Set([]);
// 마이크(연주 평가) 기본 끔(BASS LAB v1.1: 편하게 연습). 세션 화면 버튼으로 켜면 그 값을 기억함. "마이크 없이 연습"이면 늘 끔
// v1.1: 마이크 기본값을 끔으로 바꾸며 이전에 저장된 켬 값을 한 번 지움
if (!Store.getSetting("eval.v11", false)) { Store.setSetting("eval.on", false); Store.setSetting("eval.v11", true); }
const micWanted = s => {
  const o = (s && s.options) || {};
  if (o.mic === "on") return true;
  if (o.mic === "off") return false;
  if (Store.getSetting("mic.none", false)) return false;
  return Store.getSetting("eval.on", false);
};
async function micOn() {
  if (Ev.isOn()) return true;
  try {
    if (window.__basslabEvalFake) Ev._test.enableFake(); else await Ev.enable();
    return true;
  } catch (e) { toast("마이크를 켤 수 없음: " + (e.message || e.name)); return false; }
}

// 마이크 버튼(세션 바)·평가 시트·연습 화면 위 입력 표시(막대·들린 음·판정 문구)
function bindEvalPanel(wantRef) {
  const sw = $("#evalSwitch");
  const draw = () => {
    const on = Ev.isOn();
    if (sw) { sw.textContent = on ? "ON" : "OFF"; sw.classList.toggle("on", on); }
    const c = $("#evalChip"); if (c) { c.querySelector("span").textContent = on ? "마이크 ON" : wantRef.want && !on ? "마이크 켜는 중" : "마이크 OFF"; c.classList.toggle("sel", on); c.setAttribute("aria-pressed", on ? "true" : "false"); }
    const b = $("#evalBox"); if (b) b.classList.toggle("hidden", !on);
  };
  const off = Ev.onChange(({ text, kind }) => {
    const el = $("#evalLast"); if (!el) return;
    el.textContent = text; el.className = "eb-msg " + (kind || "");
  });
  onCleanup(off);
  const toggle = async () => {
    if (Ev.isOn()) { Ev.disable(); wantRef.want = false; Store.setSetting("eval.on", false); draw(); return; }
    wantRef.want = true; Store.setSetting("eval.on", true); draw();
    if (await micOn()) { const h = $("#evalHeard"); if (h) h.textContent = window.__basslabEvalFake ? "테스트 입력" : `입력: ${Ev.inputLabel()}`; }
    else wantRef.want = false;
    draw();
  };
  if (sw) sw.onclick = toggle;
  if ($("#evalChip")) $("#evalChip").onclick = toggle;
  wantRef.draw = draw;
  const t = setInterval(() => {
    const h = Ev.heard();
    const on = Ev.isOn();
    if (on && h) { const e = $("#evalHeard"); if (e) e.textContent = `들린 음 ${h.name}`; const n = $("#ebHeard"); if (n) n.textContent = h.name; }
    const w = on ? Math.min(100, Math.sqrt(micLevel()) * 2500) + "%" : "0%";
    const m = $("#evalMeter"); if (m) m.style.width = w;
    const m2 = $("#ebMeter"); if (m2) m2.style.width = w;
    const d = $("#audioDiag"); if (d) d.textContent = audioDiagText();
  }, 120);
  onCleanup(() => clearInterval(t));
  draw();
}
function audioDiagText() {
  const h = audioHealth();
  const inp = Ev.isOn() || isMicOpen() ? Ev.inputLabel() || "기본 입력" : "꺼짐";
  if (!h.exists) return `오디오: 아직 안 켬 · 입력: ${inp}`;
  return `오디오: ${h.state === "running" ? (h.flowing ? "정상" : "멈춤(시계 안 흐름)") : h.state} · ${h.sampleRate}Hz · 다시 연결 ${h.resets}회 · 입력: ${inp}`;
}

function renderSession() {
  const s0 = S.getActive();
  if (!s0) { go("", { replace: true }); return null; }
  const m = findModule(s0.module);
  const t = findTask(s0.module, s0.level, s0.task);
  const unitLabel = t ? t.unit.label : "";
  const content = contentFor(s0.module, s0.task, s0.level);
  const topics = topicsFor(s0.module, s0.level, s0.task);
  const usable = topics.filter(tp => !tp.pending);
  const unitsPanel = `
        <div class="panel">
          <div class="units">
            <div><div class="lbl">완료 횟수</div><div class="count" id="unitCount">0</div></div>
            <div class="lbl" style="text-align:right">${esc(unitLabel)}<br>${content ? "자동 판정 · " : ""}연습시간과 별도로 집계</div>
          </div>
        </div>`;
  const metroPanel = `
        <div class="panel" id="metroPanel">
          <div class="metro-top"><h3>METRONOME</h3><button class="switch" id="metroSwitch" type="button">OFF</button></div>
          <div class="bpm-row">
            <button type="button" data-bpm="-5">−5</button><button type="button" data-bpm="-1">−1</button>
            <div class="bpm-val"><b id="bpmVal">${metro.bpm}</b><span>BPM</span></div>
            <button type="button" data-bpm="1">+1</button><button type="button" data-bpm="5">+5</button>
          </div>
          <div class="beats" id="beatDots"></div>
          <div class="metro-opts">박자
            <div class="seg" id="beatSeg">${[2, 3, 4, 6].map(n => `<button type="button" data-beats="${n}" class="${n === metro.beats ? "sel" : ""}">${n}/4</button>`).join("")}</div>
          </div>
        </div>`;
  const evalable = !!content && EVAL_MODULES.includes(s0.module) && !NO_EVAL.has(`${s0.module}/${s0.task}`);
  const evalPanel = evalable ? `
        <div class="panel eval-panel" id="evalPanel">
          <div class="metro-top"><h3>연주 평가 <small class="muted">마이크</small></h3><button class="switch" id="evalSwitch" type="button">OFF</button></div>
          <div class="eval-meter"><i id="evalMeter"></i></div>
          <div class="eval-heard muted small" id="evalHeard">마이크(또는 고른 입력 장치)로 연주를 듣고 문제마다 판정함. 세션 바의 마이크 버튼으로 바로 켜고 끔</div>
          <div class="eval-sum muted small" id="evalSum"></div>
          <div class="muted small" id="audioDiag" style="margin-top:8px"></div>
        </div>` : "";
  const tagsHtml = s => `<span class="tag accent">${esc(SESSION_TYPES[s.type] || s.type)}</span>${(s.topics || []).map(id => `<span class="tag">${esc(topicLabel(s.module, s.level, s.task, [id]))}</span>`).join("")}`;
  const head = `
      <div class="panel session-head span-all">
        <div class="crumbs">${esc(moduleName(s0.module))} · ${esc(levelName(s0.module, s0.level))}</div>
        <h1>${esc(taskName(s0.module, s0.level, s0.task))}</h1>
        <div class="tag-row" id="sessTags">${tagsHtml(s0)}</div>
      </div>`;
  // 세션 중 설정 변경: 학습 주제 + 과제 설정
  const live = content ? `
      <div class="live-settings" id="liveSettings">
        ${topics.length ? `<h4 class="sheet-h">학습 주제</h4><div class="topic-list" id="liveTopics">${topics.map(tp => `<label class="topic ${tp.pending ? "pending" : ""}"><input type="checkbox" value="${esc(tp.id)}" ${(s0.topics || []).includes(tp.id) ? "checked" : ""} ${tp.pending ? "disabled" : ""}><span>${esc(tp.name)}</span></label>`).join("")}</div>` : ""}
        <div id="liveForm" style="margin-top:14px">${content.settingsHtml(s0.level)}</div>
        <button class="btn primary wide" id="liveApply" type="button" style="margin-top:16px">적용하고 계속</button>
        <p class="muted small" style="margin:6px 0 0">적용하면 연습 화면이 새 설정으로 다시 시작됨. 연습시간과 완료 횟수는 이어짐 · 완료 기준: ${esc(unitLabel)}</p>
      </div>` : "";
  // v2.11.0: 동그라미 시작 화면 대신, 연습 화면을 먼저 보여 주고 아래 고정 "시작" 버튼 하나로 시작(모든 과제 공통)
  const gate = `
      <div class="start-dock" id="gate">
        <button class="btn primary wide" id="practiceStart" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg><span>시작</span></button>
        <p>화면을 보고 준비가 되면 시작 · 시간이 재지고 반주형은 준비 클릭 뒤 연주</p>
      </div>`;
  view.innerHTML = content ? `
    <div class="sess content-layout">
      <div class="sess-bar">
        <div class="sess-name"><small>${esc(levelName(s0.module, s0.level))}</small><b>${esc(s0.task === "lick-one" && s0.options && s0.options.lickId ? `릭 ${s0.options.lickId}` : taskName(s0.module, s0.level, s0.task).split(" · ")[0])}</b></div>
        <div class="sess-clock"><i class="sc-dot" id="stateDot"></i><span id="bigTime">00:00</span><span class="state-label sr" id="stateLabel">READY</span></div>
        <button class="btn warn" id="pauseBtn" type="button">일시정지</button>
        <button class="btn danger" id="endBtn" type="button">종료</button>
      </div>
      <div class="sess-strip">
        <span class="ss-units">완료 <b id="unitCount">0</b>회</span>
        <span class="ss-tags" id="sessTags">${tagsHtml(s0)}</span>
        ${evalable ? `<button class="chip ss-chip mic-chip" id="evalChip" type="button" aria-label="마이크 켜고 끄기" aria-pressed="false">${MIC_ICON}<span>마이크 OFF</span></button>` : ""}
        <button class="chip ss-chip" id="openSettings" type="button" aria-label="세션 설정 열기">${SLIDERS_ICON}<span>설정</span></button>
      </div>
      ${evalable ? `<div class="eval-box hidden" id="evalBox" aria-live="polite">
        <div class="eb-top"><span class="eb-meter" aria-hidden="true"><i id="ebMeter"></i></span><span class="eb-heard">들린 음 <b id="ebHeard">-</b></span></div>
        <div class="eb-msg" id="evalLast">마이크 켜짐 · 문제가 나오면 판정 시작</div>
      </div>` : ""}
      <div class="content-panel" id="contentArea"></div>
      ${gate}
    </div>
    <div class="ssheet hidden" id="sessSheet" role="dialog" aria-label="세션 설정">
      <div class="sheet-bg" data-close></div>
      <div class="sheet-card">
        <div class="sheet-grip"></div>
        <div class="sheet-top"><b>세션 설정</b><button class="nav-btn" type="button" data-close aria-label="닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
        ${evalable ? `<div class="seg sheet-tabs" id="sheetTabs"><button type="button" data-tab="set" class="sel">연습 설정</button><button type="button" data-tab="eval">연주 평가</button></div>` : ""}
        <div class="sheet-body" data-pane="set">${live}</div>
        ${evalable ? `<div class="sheet-body hidden" data-pane="eval">${evalPanel}</div>` : ""}
      </div>
    </div>` : `
    <div class="session-layout">
      ${head}
      ${gate}
      <div>
        <div class="panel clock-panel">
          <div class="state-label" id="stateLabel">READY</div>
          <div class="big-time" id="bigTime">00:00</div>
          <div class="clock-sub" id="clockSub">실제 연습시간 (일시정지 제외)</div>
        </div>
        <div class="controls" style="margin-top:12px">
          <button class="btn warn" id="pauseBtn" type="button">일시정지</button>
          <button class="btn danger" id="endBtn" type="button">종료</button>
        </div>
      </div>
      <div style="display:grid;gap:12px">
        ${unitsPanel}
        ${metroPanel}
        <div class="panel placeholder">
          <b>학습 콘텐츠는 ${t && t.pending ? esc(t.pending) : `${m ? m.stage : "-"}단계에서 구현 예정`}</b><br>
          지금은 아래 시험용 버튼으로 완료 기록을 확인할 수 있음. 실제 과제가 붙으면 이 버튼은 자동 판정으로 바뀜
          <div style="margin-top:10px"><button class="btn small" id="unitBtn" type="button">완료 1회 기록 (시험용)</button></div>
        </div>
      </div>
    </div>`;

  // 연습 화면 붙이기·다시 붙이기
  let unmount = null;
  const api = { getActive: S.getActive, elapsedMs: S.elapsedMs, addUnit: n => S.addCompletedUnit(n), toast, eval: Ev };
  const mountContent = () => {
    if (!content) return;
    if (unmount) { try { unmount(); } catch (_) {} }
    $("#contentArea").innerHTML = "";
    unmount = content.mount($("#contentArea"), api);
  };
  // 반주·연주형 과제는 "연습 시작"과 함께 재생 시작 (자동 시험에서는 window.__basslabNoAutostart로 끔)
  const autostart = () => { if (window.__basslabNoAutostart) return; const b = $("#contentArea [data-autostart]"); if (b) b.click(); };
  const sheet = $("#sessSheet");
  const openSheet = (tab = "set") => {
    if (!sheet) return;
    sheet.classList.remove("hidden");
    $$("#sessSheet [data-pane]").forEach(p => p.classList.toggle("hidden", p.dataset.pane !== tab));
    $$("#sheetTabs [data-tab]").forEach(b => b.classList.toggle("sel", b.dataset.tab === tab));
  };
  const closeSheet = () => { if (sheet) sheet.classList.add("hidden"); };
  if (sheet) {
    sheet.addEventListener("click", e => {
      if (e.target.closest("[data-close]")) return closeSheet();
      const tb = e.target.closest("#sheetTabs [data-tab]");
      if (tb) openSheet(tb.dataset.tab);
    });
    $("#openSettings").onclick = () => openSheet("set");
  }
  Ev.setSink(r => S.recordEval(r));
  mountContent();
  onCleanup(() => { if (unmount) try { unmount(); } catch (_) {} });
  const mic = { want: evalable && micWanted(s0) };
  if (evalable) bindEvalPanel(mic);
  onCleanup(() => { if (Ev.isOn()) Ev.disable(); Ev.end(); });
  // 세션을 벗어나면(종료·자동 종료·화면 이탈) 재생기·마이크·오디오 장치를 모두 정리 → 아이폰 백그라운드 오디오 표시가 남지 않게
  onCleanup(() => { document.body.classList.remove("sess-ready"); releaseAudio(); });
  // 마이크 기본 켬: "연습 시작"(터치) 때 켬. 이미 진행 중인 세션 화면에 다시 들어오면 바로 켬
  const micAtStart = async () => { if (evalable && mic.want && !Ev.isOn()) { await micOn(); if (mic.draw) mic.draw(); } };
  if (S.getActive().status !== "ready") micAtStart();

  if (content) {
    content.bindSettings($("#liveForm"));
    $("#liveApply").onclick = () => {
      const chosen = $$("#liveTopics input:checked").map(i => i.value);
      if (usable.length && !chosen.length) { toast("학습 주제를 1개 이상 선택해야 함"); return; }
      const options = content.readSettings($("#liveForm"));
      if (topics.length) Store.setSetting(`topics:${s0.module}/${s0.level}/${s0.task}`, chosen);
      S.updateSessionMeta({ options, topics: topics.length ? chosen : undefined });
      if (content.clearFinder) content.clearFinder();
      mountContent();
      $("#sessTags").innerHTML = tagsHtml(S.getActive());
      closeSheet();
      toast("새 설정을 적용함");
      if (S.getActive().status === "running") autostart();
    };
  }

  $("#practiceStart").onclick = async () => {
    S.beginPractice();
    holdScreen(true);
    paint();
    // 마이크를 먼저 연 뒤 반주를 시작(마이크를 여는 순간 아이폰 오디오 경로가 바뀌어 재생이 끊기는 것을 피함)
    if (evalable && mic.want && !Ev.isOn()) { unlockAudio(); await micAtStart(); }
    autostart();
  };

  const hasMetro = !!$("#metroPanel");
  const drawDots = () => {
    if (!hasMetro) return;
    $("#beatDots").innerHTML = Array.from({ length: metro.beats }, (_, i) => `<span class="beat ${i === 0 ? "accent" : ""}" data-i="${i}"></span>`).join("");
  };
  drawDots();
  Metro.onMetronomeBeat(inBar => {
    const dots = $$("#beatDots .beat");
    dots.forEach((d, i) => d.classList.toggle("on", i === inBar));
  });

  const paint = () => {
    const s = S.getActive();
    if (!s) return;
    const ready = s.status === "ready", running = s.status === "running";
    $("#bigTime").textContent = formatDuration(S.elapsedSec());
    const lab = $("#stateLabel");
    lab.textContent = ready ? "READY" : running ? "RUNNING" : "PAUSED";
    lab.className = "state-label sr " + (running ? "running" : "paused");
    if ($("#stateDot")) $("#pauseBtn").innerHTML = running ? `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg><span class="sr">일시정지</span>` : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg><span class="sr">재개</span>`;
    else $("#pauseBtn").textContent = running ? "일시정지" : "재개";
    $("#pauseBtn").className = "btn " + (running ? "warn" : "primary");
    if ($("#stateDot")) $("#stateDot").className = "sc-dot " + (ready ? "" : running ? "running" : "paused");
    $("#pauseBtn").classList.toggle("hidden", ready);
    $("#gate").classList.toggle("hidden", !ready);
    document.body.classList.toggle("sess-ready", ready && !!$("#contentArea"));
    $("#unitCount").textContent = s.completedUnits;
    if ($("#evalSum")) $("#evalSum").textContent = Ev.isOn() || s.eval ? evalText(evalSummary(s.eval)) : "";
    if (!hasMetro) return;
    const sw = $("#metroSwitch");
    sw.textContent = metro.on ? "ON" : "OFF";
    sw.classList.toggle("on", metro.on);
    $("#bpmVal").textContent = metro.bpm;
  };
  paint();
  const tick = setInterval(paint, 250);
  onCleanup(() => clearInterval(tick));
  onCleanup(S.subscribe(() => { if (S.getActive()) paint(); }));

  $("#pauseBtn").onclick = async () => {
    const s = S.getActive();
    if (s.status === "running") {
      metro.resumeAfterPause = metro.on;
      metroStop();
      S.pauseSession();
      holdScreen(false);
    } else if (s.status === "paused") {
      S.resumeSession();
      holdScreen(true);
      if (metro.resumeAfterPause) await metroStart();
      metro.resumeAfterPause = false;
      paint();
    }
  };
  if ($("#unitBtn")) $("#unitBtn").onclick = () => {
    if (S.getActive().status !== "running") { toast("연습을 시작한 뒤 기록할 수 있음"); return; }
    S.addCompletedUnit(1); toast("완료 1회 기록함");
  };
  $("#endBtn").onclick = async () => {
    const s = S.getActive();
    const sec = S.elapsedSec();
    const back = `m/${s.module}/${s.level}`;
    if (S.worthSaving()) {   // v1.2.1 완료 여부와 상관없이 1분 이상이면 기록(완료가 있으면 1분 미만도)
      const k = await ask("세션 종료", `<p>실제 연습시간 <b>${formatDuration(sec)}</b>${s.completedUnits ? `, 완료 <b>${s.completedUnits}회</b>` : ""}로 기록함</p>`, [
        { key: "save", label: "종료하고 기록", kind: "primary" },
        { key: "cancel", label: "계속 연습", kind: "ghost" }
      ]);
      if (k !== "save") return;
      metroStop(); holdScreen(false);
      try {
        const rec = await S.endSession();
        clearContent();
        Store.requestPersistence();
        go(`done/${rec.id}`, { replace: true });
      } catch (e) { toast("저장 실패: " + e.message); }
    } else {
      const k = await ask("세션 종료", `<p>실제 연습시간이 1분 미만이라 이 세션은 <b>기록되지 않음</b></p>`, [
        { key: "discard", label: "기록 없이 종료", kind: "danger" },
        { key: "cancel", label: "계속 연습", kind: "ghost" }
      ]);
      if (k !== "discard") return;
      metroStop(); holdScreen(false);
      S.discardSession();
      clearContent();
      go(back, { replace: true });
    }
  };
  if (hasMetro) $("#metroSwitch").onclick = async () => {
    if (metro.on) metroStop();
    else {
      if (S.getActive().status !== "running") { toast("연습을 시작(재개)한 뒤 메트로놈을 켤 수 있음"); return; }
      await metroStart();
    }
    paint();
  };
  if (hasMetro) $("#metroPanel").addEventListener("click", e => {
    const b = e.target.closest("[data-bpm]");
    if (b) {
      metro.bpm = Math.max(30, Math.min(300, metro.bpm + Number(b.dataset.bpm)));
      Store.setSetting("bpm", metro.bpm);
      Metro.setMetronomeBpm(metro.bpm);
      paint();
    }
    const bt = e.target.closest("[data-beats]");
    if (bt) {
      metro.beats = Number(bt.dataset.beats);
      Store.setSetting("beats", metro.beats);
      Metro.setMetronomeBeats(metro.beats);
      $$("#beatSeg button").forEach(x => x.classList.toggle("sel", x === bt));
      drawDots();
    }
  });
  return m ? m.name : "세션";
}

// ───────────── 종료 결과 ─────────────
// 틀린 자리 누적: 악보를 다시 그려 자주 틀린 음일수록 진한 빨강
const heatKeys = ev => Object.entries((ev && ev.heat) || {}).filter(([, h]) => h.ref && h.ref.kind === "score" && Object.keys(h.bad || {}).length).map(([k]) => k);
function heatHtml(ev) {
  const keys = heatKeys(ev);
  if (!keys.length) return "";
  return `<h4 style="margin:14px 0 0">악보에서 틀린 곳</h4>
    <div class="heat-legend"><span><i style="background:#f07070"></i> 가끔</span><span><i style="background:#e53030"></i> 자주</span><span><i style="background:#d40000"></i> 거의 매번</span></div>
    <div class="heat-list">${keys.map((k, n) => { const h = ev.heat[k]; return `<div class="heat-item"><h4>${esc(h.ref.title)} <small class="muted">${h.tries}번 중 틀린 음 ${Object.keys(h.bad).length}개</small></h4><div class="tab-wrap score-wrap" data-heat="${n}"></div></div>`; }).join("")}</div>`;
}
function paintHeat(root, ev) {
  heatKeys(ev).forEach((k, n) => { const h = ev.heat[k]; const el = root.querySelector(`[data-heat="${n}"]`); try { paintRef(el, h.ref, heatLevels(h.bad, h.tries)); } catch (_) {} });
}
function evalHtml(r) {
  const sm = evalSummary(r.eval);
  if (!sm) return "";
  return `
      <div class="panel eval-result" style="margin-top:16px">
        <h3 style="margin:0 0 10px">연주 평가</h3>
        <div class="result-grid">
          <div class="stat"><div class="k">평가 횟수</div><div class="v">${sm.attempts}회</div></div>
          <div class="stat"><div class="k">정확도</div><div class="v">${sm.accuracy}%</div></div>
          <div class="stat"><div class="k">${sm.avgTimeMs != null ? "평균 수행시간" : "박자 오차 평균"}</div><div class="v">${sm.avgTimeMs != null ? (sm.avgTimeMs / 1000).toFixed(1) + "초" : sm.avgOffsetMs != null ? sm.avgOffsetMs + "ms" : "-"}</div></div>
          <div class="stat"><div class="k">실수</div><div class="v">${sm.mistakes}회</div></div>
        </div>
        ${heatHtml(r.eval)}
        ${sm.top.length && !heatKeys(r.eval).length ? `<p class="muted small" style="margin:10px 0 0">자주 틀린 곳: ${sm.top.map(x => `${esc(x.label)} ${x.n}회`).join(", ")}</p>` : ""}
        <details style="margin-top:8px"><summary class="small">문제별 기록 ${r.eval.log.length}건</summary>
          <ol class="eval-log small">${r.eval.log.map(x => `<li class="${x.ok ? "ok" : "bad"}">${esc(x.l)} · ${x.s}%${x.t != null ? ` · ${(x.t / 1000).toFixed(1)}초` : ""}${x.m.length ? ` · ${esc(x.m.join(", "))}` : ""}</li>`).join("")}</ol></details>
      </div>`;
}

function renderDone(id) {
  view.innerHTML = `<div class="empty-state">기록을 불러오는 중</div>`;
  Store.getAllSessions().then(list => {
    const r = list.find(x => x.id === id);
    if (!r) { view.innerHTML = `<div class="empty-state">기록을 찾을 수 없음</div>`; return; }
    const pauseSec = r.pauses.reduce((a, p) => a + (Date.parse(p.to) - Date.parse(p.from)) / 1000, 0);
    view.innerHTML = `
      <div class="page-head"><div class="eyebrow">Session Complete</div><h1>세션 기록 완료</h1>
        <p>${esc(moduleName(r.module))} · ${esc(levelName(r.module, r.level))} · ${esc(taskName(r.module, r.level, r.task))}${r.topics && r.topics.length ? `<br>${esc(topicLabel(r.module, r.level, r.task, r.topics))}` : ""}</p></div>
      <div class="result-grid">
        <div class="stat"><div class="k">실제 연습시간</div><div class="v">${formatDuration(r.activeSec)}</div></div>
        <div class="stat"><div class="k">완료 횟수</div><div class="v">${r.completedUnits}회</div></div>
        <div class="stat"><div class="k">일시정지</div><div class="v">${r.pauses.length}회</div></div>
        <div class="stat"><div class="k">일시정지 시간</div><div class="v">${formatDuration(pauseSec)}</div></div>
      </div>
      ${evalHtml(r)}
      <div class="btn-row" style="margin-top:16px">
        <button class="btn primary" type="button" id="again">같은 과제 다시</button>
        <button class="btn" type="button" id="toDay">오늘 학습일지</button>
      </div>`;
    if (r.eval) paintHeat(view, r.eval);
    $("#again").onclick = () => go(`m/${r.module}/${r.level}/${r.task}`);
    $("#toDay").onclick = () => go(`journal/d/${r.date}`);
  });
  return "세션 완료";
}

// ───────────── 학습일지 ─────────────
function journalTabs(sel, y, m, d) {
  return `<div class="tabs">
    <button type="button" class="${sel === "y" ? "sel" : ""}" data-jt="journal/y/${y}">연간</button>
    <button type="button" class="${sel === "m" ? "sel" : ""}" data-jt="journal/m/${y}-${pad(m)}">월간</button>
    <button type="button" class="${sel === "d" ? "sel" : ""}" data-jt="journal/d/${y}-${pad(m)}-${pad(d)}">일간</button>
    <button type="button" class="${sel === "log" ? "sel" : ""}" data-jt="log">기록</button>
  </div>`;
}

function figs(acc) {
  return `<span class="figs"><b>${formatShort(acc.sec)}</b> · 완료 <b>${acc.units}</b>회</span>`;
}

function moduleRows(mods) {
  const max = Math.max(1, ...MODULE_ORDER.map(id => (mods[id] ? mods[id].sec : 0)));
  return `<div class="mod-rows">${MODULE_ORDER.map(id => {
    const a = mods[id] || { sec: 0, units: 0 };
    return `<div class="mod-row" style="--c:${modColor(id)}">
      <div class="name"><span class="dot"></span>${esc(moduleName(id))}</div>
      <div class="track"><i style="width:${(a.sec / max) * 100}%"></i></div>
      <div class="num"><b>${formatShort(a.sec)}</b> · ${a.units}회</div>
    </div>`;
  }).join("")}</div>`;
}

function summaryStats(t) {
  return `<div class="summary">
    <div class="stat"><div class="k">연습시간</div><div class="v">${formatShort(t.sec)}</div></div>
    <div class="stat"><div class="k">완료 횟수</div><div class="v">${t.units}회</div></div>
    <div class="stat"><div class="k">세션</div><div class="v">${t.sessions}개</div></div>
  </div>`;
}

function renderJournal(kind, arg) {
  const now = new Date();
  if (!kind) { go(`journal/m/${now.getFullYear()}-${pad(now.getMonth() + 1)}`, { replace: true }); return null; }
  view.innerHTML = `<div class="empty-state">학습일지를 불러오는 중</div>`;
  Store.getAllSessions().then(list => {
    view.onclick = e => {
      const t = e.target.closest("[data-jt]"); if (t) return go(t.dataset.jt);
    };
    if (kind === "y") drawYear(list, Number(arg) || now.getFullYear());
    else if (kind === "m") { const [y, m] = (arg || "").split("-").map(Number); drawMonth(list, y || now.getFullYear(), m || now.getMonth() + 1); }
    else if (kind === "d") drawDay(list, arg || localDateKey(Date.now()));
  });
  return "학습일지";
}

function drawYear(list, y) {
  const s = J.summarizeYear(list, y);
  const now = new Date();
  const dm = y === now.getFullYear() ? now.getMonth() + 1 : 1;
  view.innerHTML = `
    ${journalTabs("y", y, dm, 1)}
    <div class="period"><button type="button" data-jt="journal/y/${y - 1}" aria-label="이전 해">‹</button><h2>${y}년</h2><button type="button" data-jt="journal/y/${y + 1}" aria-label="다음 해">›</button></div>
    ${summaryStats(s.totals)}
    <div class="section-title">모듈별 누적</div>
    ${moduleRows(s.modules)}
    <div class="section-title">월별</div>
    <div class="months">${s.months.map((mo, i) => {
      const total = Math.max(1, mo.sec);
      return `<button type="button" class="month-cell ${mo.sessions ? "" : "empty"}" data-jt="journal/m/${y}-${pad(i + 1)}">
        <div class="mn">${i + 1}월</div>
        <div class="mt">${mo.sessions ? `${formatShort(mo.sec)} · ${mo.units}회` : "기록 없음"}</div>
        <div class="stack">${MODULE_ORDER.filter(id => mo.modules[id]).map(id => `<i style="--c:${modColor(id)};width:${(mo.modules[id].sec / total) * 100}%"></i>`).join("")}</div>
      </button>`;
    }).join("")}</div>`;
}

function drawMonth(list, y, m) {
  const s = J.summarizeMonth(list, y, m);
  const prev = m === 1 ? `${y - 1}-12` : `${y}-${pad(m - 1)}`;
  const next = m === 12 ? `${y + 1}-01` : `${y}-${pad(m + 1)}`;
  const todayKey = localDateKey(Date.now());
  const cells = J.monthGrid(y, m);
  const firstDay = Object.keys(s.days).sort()[0];
  const dSel = todayKey.startsWith(`${y}-${pad(m)}`) ? Number(todayKey.slice(8)) : (firstDay ? Number(firstDay.slice(8)) : 1);
  view.innerHTML = `
    ${journalTabs("m", y, m, dSel)}
    <div class="period"><button type="button" data-jt="journal/m/${prev}" aria-label="이전 달">‹</button>
      <h2><span data-jt="journal/y/${y}" role="link" style="cursor:pointer">${y}년</span> ${m}월</h2>
      <button type="button" data-jt="journal/m/${next}" aria-label="다음 달">›</button></div>
    <div class="cal">
      ${WEEK.map((w, i) => `<div class="wd ${i === 0 ? "sun" : ""}">${w}</div>`).join("")}
      ${cells.map(d => {
        if (!d) return `<div class="day blank"></div>`;
        const key = J.dateKey(y, m, d);
        const info = s.days[key];
        return `<button type="button" class="day ${info ? "has" : ""} ${key === todayKey ? "today" : ""}" data-jt="journal/d/${key}">
          <span class="dn">${d}</span>
          ${info ? `<span class="dm">${info.sec >= 60 ? Math.round(info.sec / 60) + "분" : info.sec + "초"}</span>
          <span class="dots">${MODULE_ORDER.filter(id => info.modules[id]).map(id => `<span class="dot" style="--c:${modColor(id)}"></span>`).join("")}</span>` : ""}
        </button>`;
      }).join("")}
    </div>
    <div class="section-title">${m}월 합계</div>
    ${summaryStats(s.totals)}
    <div class="section-title">모듈 · 레벨별 누적</div>
    ${s.totals.sessions ? `<div class="tree">${MODULE_ORDER.filter(id => s.modules[id]).map(id => {
      const mo = s.modules[id];
      return `<div class="tree-mod" style="--c:${modColor(id)}">
        <div class="hd"><span style="display:flex;gap:8px;align-items:center"><span class="dot"></span>${esc(moduleName(id))}</span>${figs(mo)}</div>
        ${Object.entries(mo.levels).sort().map(([lid, la]) => `<div class="tree-level"><div class="lh"><span>${esc(levelName(id, lid))}</span>${figs(la)}</div></div>`).join("")}
      </div>`;
    }).join("")}</div>` : `<div class="empty-state">이 달에는 기록이 없음</div>`}`;
}

function shiftDate(key, delta) {
  const [y, m, d] = key.split("-").map(Number);
  return localDateKey(new Date(y, m - 1, d + delta).getTime());
}

function drawDay(list, key) {
  const s = J.summarizeDay(list, key);
  const [y, m, d] = key.split("-").map(Number);
  const wd = WEEK[new Date(y, m - 1, d).getDay()];
  view.innerHTML = `
    ${journalTabs("d", y, m, d)}
    <div class="period"><button type="button" data-jt="journal/d/${shiftDate(key, -1)}" aria-label="전날">‹</button>
      <h2><span data-jt="journal/m/${y}-${pad(m)}" role="link" style="cursor:pointer">${m}월</span> ${d}일 (${wd})</h2>
      <button type="button" data-jt="journal/d/${shiftDate(key, 1)}" aria-label="다음 날">›</button></div>
    ${summaryStats(s.totals)}
    <div class="section-title">모듈 · 레벨 · 과제별</div>
    ${s.totals.sessions ? `<div class="tree">${MODULE_ORDER.filter(id => s.modules[id]).map(id => {
      const mo = s.modules[id];
      return `<div class="tree-mod" style="--c:${modColor(id)}">
        <div class="hd"><span style="display:flex;gap:8px;align-items:center"><span class="dot"></span>${esc(moduleName(id))}</span>${figs(mo)}</div>
        ${Object.entries(mo.levels).sort().map(([lid, la]) => `<div class="tree-level">
          <div class="lh"><span>${esc(levelName(id, lid))}</span>${figs(la)}</div>
          ${Object.entries(la.tasks).map(([tid, ta]) => `<div class="tree-task"><span>${esc(taskName(id, lid, tid))} · ${ta.sessions}세션</span>${figs(ta)}</div>
            ${Object.entries(ta.topics || {}).map(([k, tpa]) => `<div class="tree-topic"><span>${esc(topicLabel(id, lid, tid, k.split("+")))}</span>${figs(tpa)}</div>`).join("")}`).join("")}
        </div>`).join("")}
      </div>`;
    }).join("")}</div>
    <div class="section-title">세션</div>
    ${s.sessions.map(logItem).join("")}` : `<div class="empty-state">이 날에는 기록이 없음</div>`}`;
  bindLogDelete();
}

// ───────────── 텍스트 학습일지 ─────────────
function hm(iso) { return iso ? iso.slice(11, 16) : "--:--"; }

function logItem(r) {
  const pauseSec = r.pauses.reduce((a, p) => a + Math.max(0, (Date.parse(p.to) - Date.parse(p.from)) / 1000), 0);
  const reasons = { user: "직접", auto: "앱 이탈", restore: "앱 재실행" };
  return `<details class="log-item" style="--c:${modColor(r.module)}">
    <summary>
      <span class="t">${hm(r.startedAt)}</span>
      <span class="m"><span style="display:inline-flex;gap:6px;align-items:center"><span class="dot"></span>${esc(moduleName(r.module))}</span>
        <small>${esc(levelName(r.module, r.level))} · ${esc(taskName(r.module, r.level, r.task))}${r.topics && r.topics.length ? " · " + esc(topicLabel(r.module, r.level, r.task, r.topics)) : ""}</small></span>
      <span class="r">${formatDuration(r.activeSec)}<small>완료 ${r.completedUnits}회</small></span>
    </summary>
    <div class="log-detail">
      <dl class="kv">
        <dt>세션 ID</dt><dd class="mono small">${esc(r.id)}</dd>
        <dt>날짜</dt><dd>${esc(r.date)}</dd>
        <dt>모듈</dt><dd>${esc(moduleName(r.module))}</dd>
        <dt>레벨</dt><dd>${esc(levelName(r.module, r.level))}</dd>
        <dt>과제</dt><dd>${esc(taskName(r.module, r.level, r.task))}</dd>
        ${r.topics && r.topics.length ? `<dt>학습 주제</dt><dd>${esc(topicLabel(r.module, r.level, r.task, r.topics))}</dd>` : ""}
        <dt>세션 유형</dt><dd>${esc(SESSION_TYPES[r.type] || r.type || "-")}</dd>
        <dt>시작</dt><dd>${esc(r.startedAt.replace("T", " ").slice(0, 19))}</dd>
        <dt>종료</dt><dd>${esc(r.endedAt.replace("T", " ").slice(0, 19))}</dd>
        <dt>실제 연습</dt><dd>${formatDuration(r.activeSec)} (${r.activeSec}초)</dd>
        <dt>일시정지</dt><dd>${r.pauses.length}회 · ${formatDuration(pauseSec)}${r.pauses.length ? `<br><span class="muted small">${r.pauses.map(p => `${hm(p.from)}~${hm(p.to)} ${reasons[p.reason] || p.reason}`).join(", ")}</span>` : ""}</dd>
        <dt>완료 횟수</dt><dd>${r.completedUnits}회</dd>
        ${r.eval ? `<dt>연주 평가</dt><dd>${esc(evalText(evalSummary(r.eval)))}${evalSummary(r.eval).top.length ? `<br><span class="muted small">자주 틀린 곳: ${evalSummary(r.eval).top.map(x => `${esc(x.label)} ${x.n}회`).join(", ")}</span>` : ""}</dd>` : ""}
        ${r.options && r.options.timeLimit ? `<dt>설정</dt><dd>제한시간 ${r.options.timeLimit}초</dd>` : ""}
        ${r.options && r.options.bpm ? `<dt>설정</dt><dd>${r.options.style ? `${esc((PLAY_KEYS.find(k => k.pc === r.options.key) || {}).name || "")} 장조 · ${esc((PLAY_STYLES[r.options.style] || {}).name || r.options.style)} · ` : ""}시작 BPM ${r.options.bpm}</dd>` : ""}
      </dl>
      <div style="margin-top:12px"><button class="btn small danger" type="button" data-del="${esc(r.id)}">이 기록 삭제</button></div>
    </div>
  </details>`;
}

function bindLogDelete() {
  $$("[data-del]").forEach(b => b.onclick = async e => {
    e.preventDefault();
    const k = await ask("기록 삭제", "<p>이 세션 기록을 삭제함. 백업 파일이 없으면 되돌릴 수 없음</p>", [
      { key: "del", label: "삭제", kind: "danger" }, { key: "no", label: "취소", kind: "ghost" }
    ]);
    if (k === "del") { await Store.deleteSession(b.dataset.del); toast("삭제함"); render(); }
  });
}

function renderLog(filter) {
  view.innerHTML = `<div class="empty-state">기록을 불러오는 중</div>`;
  Store.getAllSessions().then(list => {
    const now = new Date();
    const sel = filter && MODULE_ORDER.includes(filter) ? filter : "all";
    const rows = list.filter(r => sel === "all" || r.module === sel).sort((a, b) => b.startedAtMs - a.startedAtMs);
    const groups = new Map();
    for (const r of rows) { if (!groups.has(r.date)) groups.set(r.date, []); groups.get(r.date).push(r); }
    view.innerHTML = `
      ${journalTabs("log", now.getFullYear(), now.getMonth() + 1, now.getDate())}
      <div class="filters">
        <button type="button" class="chip ${sel === "all" ? "sel" : ""}" data-jt="log">전체 ${list.length}</button>
        ${MODULE_ORDER.map(id => `<button type="button" class="chip ${sel === id ? "sel" : ""}" data-jt="log/${id}">${esc(moduleName(id))}</button>`).join("")}
      </div>
      ${rows.length ? [...groups.entries()].map(([date, items]) => {
        const [y, m, d] = date.split("-").map(Number);
        const tot = items.reduce((a, r) => a + r.activeSec, 0);
        return `<div class="log-day"><h3>${y}.${pad(m)}.${pad(d)} (${WEEK[new Date(y, m - 1, d).getDay()]}) · ${formatShort(tot)}</h3>${items.map(logItem).join("")}</div>`;
      }).join("") : `<div class="empty-state" style="margin-top:14px">기록이 없음</div>`}`;
    view.onclick = e => { const t = e.target.closest("[data-jt]"); if (t) go(t.dataset.jt); };
    bindLogDelete();
  });
  return "학습일지";
}

// ───────────── 데이터 관리 ─────────────
function renderData() {
  view.innerHTML = `<div class="empty-state">불러오는 중</div>`;
  Store.getAllSessions().then(async list => {
    const last = Store.getSetting("lastBackupAt", 0);
    let persisted = "확인 불가";
    try { if (navigator.storage && navigator.storage.persisted) persisted = (await navigator.storage.persisted()) ? "보호됨" : "일반"; } catch (_) {}
    const standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    view.innerHTML = `
      <div class="page-head"><div class="eyebrow">Data</div><h1>데이터 관리</h1>
        <p>기록은 이 기기 안에만 저장됨. 기기 변경·앱 삭제에 대비해 JSON 파일로 백업해 둘 것</p></div>
      <div class="panel data-block">
        <h3>백업</h3>
        <p>세션 기록 ${list.length}개 · 마지막 백업 ${last ? new Date(last).toLocaleString("ko-KR") : "없음"}</p>
        <button class="btn primary wide" id="exportBtn" type="button" ${list.length ? "" : "disabled"}>JSON 백업 파일 만들기</button>
      </div>
      <div class="panel data-block">
        <h3>복원</h3>
        <p>BASS LAB 백업 파일(.json)을 선택하면 내용을 확인한 뒤 복원함</p>
        <input type="file" id="importFile" accept="application/json,.json" class="hidden">
        <button class="btn wide" id="importBtn" type="button">백업 파일 선택</button>
      </div>
      <div class="panel data-block">
        <h3>저장 상태</h3>
        <dl class="kv small">
          <dt>저장 방식</dt><dd>${esc(Store.storageBackend())}</dd>
          <dt>삭제 보호</dt><dd>${esc(persisted)}</dd>
          <dt>실행 방식</dt><dd>${standalone ? "홈 화면 앱" : "브라우저 탭"}${standalone ? "" : ' <span class="muted">(iPhone은 홈 화면에 추가해 실행해야 기록이 오래 보존됨)</span>'}</dd>
          <dt>앱 버전</dt><dd>${APP_VERSION}</dd>
        </dl>
      </div>
      <div class="panel data-block">
        <h3>모든 기록 삭제</h3>
        <p>이 기기의 세션 기록을 모두 지움. 먼저 백업할 것</p>
        <button class="btn danger wide" id="wipeBtn" type="button" ${list.length ? "" : "disabled"}>모든 기록 삭제</button>
      </div>`;

    $("#exportBtn").onclick = () => exportBackup(list);
    $("#importBtn").onclick = () => $("#importFile").click();
    $("#importFile").onchange = async e => {
      const f = e.target.files[0];
      e.target.value = "";
      if (f) await importBackup(await f.text(), list);
    };
    $("#wipeBtn").onclick = async () => {
      const k = await ask("모든 기록 삭제", `<p>세션 기록 ${list.length}개를 모두 삭제함. 되돌릴 수 없음</p>`, [
        { key: "backup", label: "먼저 백업하기", kind: "primary" },
        { key: "wipe", label: "삭제", kind: "danger" },
        { key: "no", label: "취소", kind: "ghost" }
      ]);
      if (k === "backup") return exportBackup(list);
      if (k !== "wipe") return;
      const k2 = await ask("정말 삭제할까요", "<p>마지막 확인임</p>", [{ key: "yes", label: "모두 삭제", kind: "danger" }, { key: "no", label: "취소", kind: "ghost" }]);
      if (k2 === "yes") { await Store.clearSessions(); toast("모든 기록을 삭제함"); render(); }
    };
  });
  return "데이터 관리";
}

async function exportBackup(list) {
  const now = Date.now();
  const data = B.buildBackup(list, { bpm: metro.bpm, beats: metro.beats, myLicks: loadMyLicks(), lickFlags: getLickFlags() }, now);
  const text = JSON.stringify(data, null, 2);
  const name = B.backupFileName(now);
  const file = new File([text], name, { type: "application/json" });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: "BASS LAB 백업" });
    } else {
      const url = URL.createObjectURL(file);
      const a = document.createElement("a");
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }
    Store.setSetting("lastBackupAt", now);
    toast(`백업 파일을 만들었음 (${list.length}개 기록)`);
    if (parseRoute()[0] === "data") render();
  } catch (e) {
    if (e && e.name === "AbortError") toast("백업을 취소함");
    else toast("백업 실패: " + (e && e.message));
  }
}

async function importBackup(text, existing) {
  const p = B.parseBackup(text);
  if (!p.ok) { await ask("복원할 수 없음", `<p>${esc(p.error)}</p>`, [{ key: "ok", label: "확인" }]); return; }
  const plan = B.mergePlan(existing, p.records);
  const body = `
    <p>백업 시각 ${esc(p.exportedAt || "알 수 없음")} · 기록 ${p.records.length}개${p.rejected.length ? ` · 형식 오류로 제외 ${p.rejected.length}개` : ""}</p>
    <div class="radio-row">
      <label><input type="radio" name="mode" value="merge" checked><span><b>합치기</b><br>현재 기록 유지 + 새 기록 ${plan.added}개 추가, 같은 기록 ${plan.replaced}개는 백업 내용으로 교체 → 총 ${plan.total}개</span></label>
      <label><input type="radio" name="mode" value="replace"><span><b>전체 교체</b><br>현재 기록 ${existing.length}개를 지우고 백업의 ${p.records.length}개로 바꿈</span></label>
    </div>`;
  const k = await ask("백업 복원", body, [{ key: "go", label: "복원", kind: "primary" }, { key: "no", label: "취소", kind: "ghost" }]);
  if (k !== "go") return;
  const mode = (document.querySelector('#modal input[name="mode"]:checked') || {}).value || "merge";
  try {
    if (mode === "replace") await Store.clearSessions();
    await Store.putMany(p.records);
    if (p.settings) {
      if (Number.isFinite(p.settings.bpm)) { metro.bpm = p.settings.bpm; Store.setSetting("bpm", metro.bpm); }
      if (Number.isFinite(p.settings.beats)) { metro.beats = p.settings.beats; Store.setSetting("beats", metro.beats); }
      if (Array.isArray(p.settings.myLicks)) mergeMyLicks(p.settings.myLicks);
      if (p.settings.lickFlags && typeof p.settings.lickFlags === "object") localStorage.setItem("basslab:lickflags", JSON.stringify({ ...getLickFlags(), ...p.settings.lickFlags }));
    }
    toast(mode === "replace" ? `전체 교체 완료 (${p.records.length}개)` : `합치기 완료 (총 ${plan.total}개)`);
    render();
  } catch (e) {
    toast("복원 실패: " + e.message);
  }
}

// ───────────── 하단 진행 중 세션 표시 ─────────────
let dockTimer = null;
function updateDock() {
  const dock = $("#sessionDock");
  const s = S.getActive();
  const onSession = parseRoute()[0] === "session";
  const show = !!s && !onSession;
  dock.classList.toggle("hidden", !show);
  document.body.classList.toggle("has-dock", show);
  clearInterval(dockTimer);
  if (!show) return;
  const paint = () => {
    const cur = S.getActive();
    if (!cur) { dock.classList.add("hidden"); clearInterval(dockTimer); return; }
    dock.classList.toggle("paused", cur.status !== "running");
    $("#dockText").textContent = `${cur.status === "running" ? "진행 중" : "일시정지"} · ${moduleName(cur.module)} · ${taskName(cur.module, cur.level, cur.task)}`;
    $("#dockTime").textContent = formatDuration(S.elapsedSec());
  };
  paint();
  dockTimer = setInterval(paint, 500);
}

// ───────────── 시작 ─────────────
async function boot() {
  await Store.initStorage();
  await S.initSessions();
  const restored = S.consumeAutoEnd();
  S.subscribe(s => {
    // 앱 이탈로 자동 종료됐는데 세션 화면에 있으면: 기록 화면 또는 과제 목록으로
    if (!s && parseRoute()[0] === "session") {
      const r = S.consumeAutoEnd();
      if (r) { notifyAutoEnd(r); go(r.saved ? `done/${r.record.id}` : "", { replace: true }); }
    }
    // 자동 일시정지 등으로 실행이 멈추면 메트로놈·화면 유지도 멈춤
    if (!s || s.status !== "running") {
      if (metro.on) { metro.resumeAfterPause = true; metroStop(); }
      holdScreen(false);
    }
    updateDock();
  });
  document.addEventListener("visibilitychange", () => {
    const s = S.getActive();
    if (document.visibilityState === "visible" && s && s.status === "running") holdScreen(true);
  });
  const dock = $("#sessionDock");
  dock.onclick = () => go("session");
  dock.onkeydown = e => { if (e.key === "Enter") go("session"); };
  window.addEventListener("hashchange", render);
  // 오디오 멈춤 안내: 소리를 한 번 낸 뒤 시계가 안 흐르면(아이폰 마이크·USB 장치 전환 등) 세션·백킹 화면 위에 띄움
  const banner = $("#audioBanner");
  setInterval(() => {
    const where = parseRoute()[0];
    const show = document.visibilityState === "visible" && (where === "session" || where === "jam") && audioHealth().stalled;
    banner.classList.toggle("hidden", !show);
  }, 1000);
  $("#audioFix").onclick = async () => {
    $("#audioFix").disabled = true;
    try {
      await resetAudio();
      const h = audioHealth();
      toast(h.state === "running" ? "오디오를 다시 연결함 · 재생 버튼을 다시 누름" : "다시 연결하지 못함 · 앱을 완전히 닫았다 다시 열어야 함");
    } finally { $("#audioFix").disabled = false; }
  };
  if (!location.hash) history.replaceState(null, "", "#/");
  if (parseRoute()[0] === "session") history.replaceState(null, "", "#/");
  render();
  if (restored) notifyAutoEnd(restored);

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}

boot();

// 테스트에서 상태 확인용
window.__basslab = { S, Store, Metro, Ev, audioHealth, version: APP_VERSION };
