// 스케일 지판 (가로형, 1번 현이 위). 프렛 구간(from~to)만 확대해서 그릴 수 있음
// notes: [{ s, f, label, kind }] kind: "root" | "note" | "active" | "ghost" | "ghostRoot" | "target" | "changed"

import { NUM_STRINGS } from "../theory/notes.js";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const STYLE = {
  root:      { fill: "#ffb547", stroke: "#1a1200", text: "#1a1200", r: 1 },
  note:      { fill: "#ece7e0", stroke: "#1a1200", text: "#1a1200", r: 1 },
  active:    { fill: "#5fd4ff", stroke: "#fff", text: "#04202c", r: 1.18 },
  target:    { fill: "#ffb547", stroke: "#1a1200", text: "#1a1200", r: 1 },
  changed:   { fill: "#ff6b6b", stroke: "#1a1200", text: "#2a0606", r: 1 },
  ghost:     { fill: "none", stroke: "#6e6a66", text: "#8f8a84", r: 0.82 },
  ghostRoot: { fill: "none", stroke: "#ffb547", text: "#ffb547", r: 0.82 },
  bad:       { fill: "#ff4d4d", stroke: "#fff", text: "#fff", r: 1.12 }
};

export function scaleBoardSvg(notes, { from = 0, to = 15, strings = [], labels = true, path = null } = {}) {
  const frets = to - from + 1;           // 그릴 칸 수 (from=0이면 개방현 칸 포함)
  const w = 680, left = 44, right = 16, top = 26, bottom = 40;
  const fw = (w - left - right) / Math.max(1, from === 0 ? frets - 1 : frets);
  const h = 200;
  const sh = (h - top - bottom) / (NUM_STRINGS - 1);
  const focus = strings.length ? new Set(strings) : null;
  const xOfFret = f => (from === 0 ? (f === 0 ? left - 2 : left + (f - 0.5) * fw) : left + (f - from + 0.5) * fw);
  const lineX = k => left + k * fw; // k번째 프렛 줄
  const nLines = from === 0 ? frets - 1 : frets;
  const yOf = s => top + (s - 1) * sh;
  const R = Math.min(15, fw * 0.42);
  let o = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="스케일 지판">`;
  if (focus) for (const s of focus) o += `<rect x="${left}" y="${yOf(s) - sh / 2 + 2}" width="${w - left - right}" height="${sh - 4}" rx="6" fill="#ffb547" fill-opacity=".07"/>`;
  // 포지션 마크
  const marks = [3, 5, 7, 9, 15, 17];
  for (let f = Math.max(1, from); f <= to; f++) {
    const x = xOfFret(f);
    if (marks.includes(f)) o += `<circle cx="${x}" cy="${top + (NUM_STRINGS - 1) / 2 * sh}" r="4" fill="#fff" fill-opacity=".09"/>`;
    if (f === 12) o += `<circle cx="${x}" cy="${top + 0.5 * sh}" r="4" fill="#fff" fill-opacity=".09"/><circle cx="${x}" cy="${top + (NUM_STRINGS - 1.5) * sh}" r="4" fill="#fff" fill-opacity=".09"/>`;
    if ([1, 3, 5, 7, 9, 12, 15, 17].includes(f) || from > 0) o += `<text x="${x}" y="${h - 10}" font-size="17" text-anchor="middle" fill="#a29d97">${f}</text>`;
  }
  for (let k = 0; k <= nLines; k++) {
    const nut = from === 0 && k === 0;
    o += `<line x1="${lineX(k)}" y1="${top - 4}" x2="${lineX(k)}" y2="${h - bottom + 4}" stroke="${nut ? "#d6d1ca" : "#46464f"}" stroke-width="${nut ? 4 : 1.4}"/>`;
  }
  for (let s = 1; s <= NUM_STRINGS; s++) {
    const on = !focus || focus.has(s);
    o += `<line x1="${left}" y1="${yOf(s)}" x2="${w - right}" y2="${yOf(s)}" stroke="${on ? "#bdb7b0" : "#55555e"}" stroke-width="${1.4 + (s - 1) * 0.6}"/>`;
    o += `<text x="16" y="${yOf(s) + 6}" font-size="17" text-anchor="middle" fill="${on ? "#ece7e0" : "#6e6a66"}">${s}</text>`;
  }
  // 경로 선 (음 순서대로)
  if (path && path.length > 1) {
    const pts = path.filter(p => p.f >= from && p.f <= to).map(p => `${xOfFret(p.f).toFixed(1)},${yOf(p.s).toFixed(1)}`).join(" ");
    o += `<polyline points="${pts}" fill="none" stroke="#78a9ff" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" stroke-opacity=".85" data-path="1"/>`;
    // 슬라이드(블록 전환) 구간은 주황 굵은 선
    for (let i = 1; i < path.length; i++) if (path[i].slide) {
      const a = path[i - 1], b = path[i];
      o += `<line x1="${xOfFret(a.f).toFixed(1)}" y1="${(yOf(a.s) - 9).toFixed(1)}" x2="${xOfFret(b.f).toFixed(1)}" y2="${(yOf(b.s) - 9).toFixed(1)}" stroke="#ff9f43" stroke-width="4" stroke-linecap="round" data-slide="1"/>`;
    }
  }
  // 흐린 음 먼저, 강조 음 나중에
  const rank = { ghost: 0, ghostRoot: 1, note: 2, changed: 3, root: 3, target: 4, bad: 4.5, active: 5 };
  for (const n of [...notes].sort((a, b) => rank[a.kind] - rank[b.kind])) {
    if (n.f < from || n.f > to) continue;
    const st = STYLE[n.kind] || STYLE.note;
    const x = xOfFret(n.f), y = yOf(n.s), r = R * st.r;
    o += `<circle cx="${x}" cy="${y}" r="${r}" fill="${st.fill}" stroke="${st.stroke}" stroke-width="${n.kind.startsWith("ghost") ? 1.6 : 1.4}" data-pos="${n.s}-${n.f}" data-kind="${n.kind}"/>`;
    if (labels && n.label) o += `<text x="${x}" y="${y + r * 0.36}" font-size="${Math.min(14, r * (n.label.length > 1 ? 0.95 : 1.15))}" font-weight="700" text-anchor="middle" fill="${st.text}">${esc(n.label)}</text>`;
  }
  return o + "</svg>";
}
