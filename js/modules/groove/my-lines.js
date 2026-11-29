// 내 라인: 앱 안에서 넣은 사용자 라인(모듈별, 이 기기 localStorage)
// { id, name, key, feel, prog, line } 또는 { id, name, tab }
const K = mod => `basslab:mylines:${mod}`;
export function loadMyLines(mod) {
  try { const v = JSON.parse(localStorage.getItem(K(mod)) || "[]"); return Array.isArray(v) ? v : []; } catch (_) { return []; }
}
function save(mod, list) { try { localStorage.setItem(K(mod), JSON.stringify(list)); } catch (_) {} }
export function saveMyLine(mod, u) {
  const list = loadMyLines(mod);
  const n = list.reduce((m, x) => Math.max(m, Number(String(x.id).split("-").pop()) || 0), 0) + 1;
  const item = { ...u, id: u.id || `MY-${mod[0].toUpperCase()}-${String(n).padStart(2, "0")}` };
  save(mod, [...list.filter(x => x.id !== item.id), item]);
  return item;
}
export function deleteMyLine(mod, id) { save(mod, loadMyLines(mod).filter(x => x.id !== id)); }
