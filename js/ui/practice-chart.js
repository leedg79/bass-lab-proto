// 홈 연습량 꺾은선 그래프 (SVG 문자열)
// v2.12.1: 총량(흰 선)은 항상, 모듈별 선은 색상 칩으로 켠 것만(모듈 색 = 메뉴 색)
const W = 326, H = 124, L = 28, R = 10, T = 8, B = 20;
export const MOD_COLOR = { notes: "#5fd4ff", rhythm: "#ff6b6b", groove: "#a993ff", bassline: "#3ddbb0", slap: "#ff8fd8" };
const TOTAL = "#f4efe8";
function niceMax(v) {
  if (v <= 30) return 30;
  if (v <= 60) return 60;
  const step = v <= 180 ? 30 : 60;
  return Math.ceil(v / step) * step;
}
export function practiceChartSvg(pts, shown = []) {
  const max = niceMax(Math.max(1, ...pts.map(p => p.total)));
  const n = pts.length;
  const X = i => L + (W - L - R) * (n === 1 ? 0.5 : i / (n - 1));
  const Y = v => T + (H - T - B) * (1 - v / max);
  const col = k => (k === "total" ? TOTAL : MOD_COLOR[k]);
  const line = k => `<polyline points="${pts.map((p, i) => `${X(i).toFixed(1)},${Y(p[k] || 0).toFixed(1)}`).join(" ")}" fill="none" stroke="${col(k)}" stroke-width="${k === "total" ? 2.6 : 1.9}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const grid = [0, max / 2, max].map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="#33333b"/><text x="${L - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="#8a847c" font-family="ui-monospace, monospace">${Math.round(v)}</text>`).join("");
  const labels = pts.map((p, i) => `<text x="${X(i).toFixed(1)}" y="${H - 4}" text-anchor="middle" font-size="11" fill="${i === n - 1 ? "#f4efe8" : "#b3aca3"}" font-weight="${i === n - 1 ? 700 : 400}">${p.label}</text>`).join("");
  const last = pts[n - 1];
  const keys = [...shown.filter(k => MOD_COLOR[k]), "total"];
  const dots = keys.map(k => `<circle cx="${X(n - 1).toFixed(1)}" cy="${Y(last[k] || 0).toFixed(1)}" r="${k === "total" ? 4 : 3.3}" fill="${col(k)}"/>`).join("");
  return `<svg class="pc-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="연습량 꺾은선 그래프(분): 총량${shown.length ? ", " + shown.join(", ") : ""}">${grid}${keys.map(line).join("")}${dots}${labels}</svg>`;
}
// 처음 켜 둘 모듈: 그 기간 연습량이 많은 순 3개(연습량 0은 제외)
export function defaultShown(pts, mods) {
  return mods.map(m => [m, pts.reduce((a, p) => a + (p[m] || 0), 0)]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([m]) => m);
}
export const fmtMin = m => (m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분`);
