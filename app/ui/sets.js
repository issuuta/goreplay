// 설정 창: 켜고 끄기, 기억한 장비, 단추
import { t, getLang, setLang } from './i18n.js'; import { el, tip } from './kit.js';
let cur = null; export const sheetOpen = () => !!cur?.box.isConnected;
export function sheet(root, title, draw) {
  cur?.close(); const box = el('div.dlg', { onclick: e => e.target === box && s.close() }), body = el('div.sbody', {}); const x = el('button.btn', { type: 'button', onclick: () => s.close() }, t('close'), tip('Esc'));
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); s.close(); } }, s = { box, paint() { const f = document.activeElement?.dataset?.k; body.replaceChildren(...draw(s).filter(Boolean)); if (f) body.querySelector(`[data-k="${f}"]`)?.focus(); }, close() { window.removeEventListener('keydown', key, true); box.remove(); if (cur === s) cur = null; s.onclose?.(); } };
  window.addEventListener('keydown', key, true); box.append(el('div.sets', { role: 'dialog' }, el('div.shead', {}, el('h2', {}, title), x), body, el('p.maker', {}, t('maker')))); root.append(box); cur = s; s.paint(); x.focus({ focusVisible: false }); return s;
}
const mk = (n, k) => { n.dataset.k = k; return n; };
export const toggle = (k, name, sub, on, f) => { const b = mk(el('button.trow', { type: 'button', role: 'switch', onclick: () => f(!on) }, el('span', {}, el('b', {}, name), sub ? el('small', {}, sub) : ''), el('i', {})), k); b.setAttribute('aria-checked', on); return b; };
export const row = (name, sub, ...r) => el('div.trow', {}, el('span', {}, el('b', {}, name), sub ? el('small', {}, sub) : ''), ...r);
export const act = (k, label, f, cls = '', kbd) => mk(el('button.btn' + cls, { type: 'button', onclick: f }, label, kbd ? tip(kbd) : ''), k);
export const langRow = () => row(t('lang'), '', act('lang', getLang() === 'ko' ? 'English' : '한국어', () => setLang(getLang() === 'ko' ? 'en' : 'ko')));
export const step = (k, name, sub, v, lo, hi, f) => row(name, sub, el('span.step', {}, act(k + '-', '−', () => v > lo && f(v - 1)), el('output', {}, v), act(k + '+', '+', () => v < hi && f(v + 1))));
const ago = ms => { const d = new Date(ms), n = new Date(), p = x => String(x).padStart(2, '0'), h = p(d.getHours()) + ':' + p(d.getMinutes()); return d.toDateString() === n.toDateString() ? t('today', { h }) : `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${h}`; };
// 기억한 장비 목록. 하나씩 지우거나 모두 지운다
export function devices(title, list, none, del) {
  let sure = false; const all = act('all', t('delAll'), () => { if (!sure) { sure = true; all.firstChild.data = t('sure'); setTimeout(() => { sure = false; if (all.isConnected) all.firstChild.data = t('delAll'); }, 4000); return; } del(null); });
  return el('section.devs', {}, el('div.shead', {}, el('h3', {}, title + (list.length ? ' ' + list.length : '')), list.length > 1 ? all : ''), list.length ? el('ul', {}, ...list.map(d => el('li', {}, el('span', {}, el('b', {}, d.name), el('small', {}, [d.at ? ago(d.at) : '', d.ip || d.addr || ''].filter(Boolean).join(', '))), act('del' + d.id, t('delAuto'), () => del(d.id))))) : el('p', {}, none));
}
