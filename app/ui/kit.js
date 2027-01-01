import { t, getLang, setLang } from './i18n.js';
// el('button.big', {title:'..', onclick(){}}, 자식…)  글은 모두 textContent로 들어간다
export function el(sel, props, ...kids) {
  const [tag, ...cls] = sel.split('.'), n = document.createElement(tag || 'div'); if (cls.length) n.className = cls.join(' ');
  for (const k in props || {}) k in n && k !== 'list' ? (n[k] = props[k]) : n.setAttribute(k, props[k]);
  n.append(...kids.filter(x => x != null)); return n;
}
const P = {
  hold: '<rect x="5" y="4" width="5" height="16"/><rect x="14" y="4" width="5" height="16"/>', live: '<path d="M4 4l10 8-10 8z"/><rect x="16" y="4" width="4" height="16"/>',
  prev: '<path d="M17 3v18L5 12z"/>', next: '<path d="M7 3v18l12-9z"/>', up: '<path d="M12 6l8 11H4z"/>', dn: '<path d="M12 18L4 7h16z"/>',
  stop: '<circle cx="12" cy="12" r="6"/><path fill-rule="evenodd" d="M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22zm0 2.400a8.600 8.600 0 1 0 0 17.200 8.600 8.600 0 0 0 0-17.200z"/>', fold: '<path d="M3 4h18v3H3zM12 21l-7-8h14z"/>', unfold: '<path d="M3 17h18v3H3zM12 4l7 8H5z"/>',
  play: '<path d="M6 3l15 9-15 9z"/>', b10: '<path d="M12 4v16L2 12zM22 4v16l-10-8z"/>', f10: '<path d="M12 4v16l10-8zM2 4v16l10-8z"/>', fb: '<path d="M14 4v16L4 12z"/><rect x="16.500" y="4" width="4" height="16"/>', ff: '<path d="M10 4v16l10-8z"/><rect x="3.500" y="4" width="4" height="16"/>',
  gear: '<path fill-rule="evenodd" d="M10 2h4l.6 2.700 1.900.8 2.300-1.500 2.800 2.800-1.500 2.300.8 1.900L23.500 11.600v0l-2.600 1.400-.8 1.900 1.500 2.300-2.800 2.800-2.300-1.500-1.900.8L14 22h-4l-.6-2.700-1.900-.8-2.300 1.500-2.800-2.800 1.500-2.300-.8-1.900L.500 12.400v-.800L3.100 11l.8-1.900-1.500-2.300 2.800-2.800 2.300 1.500 1.900-.8zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/>',
  knob: '<path fill-rule="evenodd" d="M12 3a9.500 9.500 0 1 1 0 19 9.500 9.500 0 0 1 0-19zm-1.300 2.500v6h2.600v-6z"/>', pip: '<path fill-rule="evenodd" d="M1.500 4h21v16h-21zM4 6.500v11h16v-11z"/><path d="M11.500 11h7v5h-7z"/>',
  slow: '<path d="M8 3l13 9-13 9z"/><rect x="2" y="3" width="3" height="18"/>', lost: '<path d="M12 5c3.900 0 7.400 1.500 10 4l-2 2.200A11.600 11.600 0 0 0 12 8c-3 0-5.800 1.200-8 3.200L2 9a14.500 14.500 0 0 1 10-4zm0 6.500c2.100 0 4 .8 5.400 2.100l-2 2.300a5 5 0 0 0-6.800 0l-2-2.300A8 8 0 0 1 12 11.500z"/><circle cx="12" cy="19" r="2.200"/><path d="M3.500 2L22 20.500 20.500 22 2 3.500z"/>',
  b10s: '<path d="M12 4a8.500 8.500 0 1 1-8.300 6.700l2.900.6A5.500 5.500 0 1 0 12 7v3.500L5.500 5.500 12 .5z"/>', f10s: '<path d="M12 4a8.500 8.500 0 1 0 8.300 6.700l-2.900.6A5.500 5.500 0 1 1 12 7v3.500l6.500-5L12 .5z"/>',
  mark: '<path d="M5 2h15l-4 5.500L20 13H8v9H5z"/>',
  full: '<path d="M3 3h7v3H6v4H3zM14 3h7v7h-3V6h-4zM3 14h3v4h4v3H3zM18 14h3v7h-7v-3h4z"/>', unfull: '<path d="M7 3h3v7H3V7h4zM14 3h3v4h4v3h-7zM3 14h7v7H7v-4H3zM14 14h7v3h-4v4h-3z"/>',
  cover: '<path d="M2 5h20v14H2zM5 8v8h14V8z" fill-rule="evenodd"/><path d="M3.5 21.5l17-19 1.8 1.6-17 19z"/>', pick: '<path d="M2 4h20v13H2zM5 7v7h14V7z" fill-rule="evenodd"/><rect x="7" y="19" width="10" height="2.5"/>',
  auto: '<path d="M2 4h20v13H2zM5 7v7h14V7z" fill-rule="evenodd"/><path d="M10 7.8v5.4l4.6-2.7z"/><rect x="7" y="19" width="10" height="2.5"/>', x: '<path d="M5.5 3.4L12 9.9l6.5-6.5 2.1 2.1L14.1 12l6.5 6.5-2.1 2.1-6.5-6.5-6.5 6.5-2.1-2.1L9.9 12 3.4 5.5z"/>',
  solo: '<path d="M2 3h20v14H2zM5 6v8h14V6z" fill-rule="evenodd"/><path d="M12.5 7.500v5l-4.500-2.500zM17 7.500v5l-4.500-2.500z"/><rect x="7" y="19" width="10" height="2.5"/>',
  loop: '<path d="M12 4a8 8 0 1 1-7.4 5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="M3.2 3.2l1 7 6.600-2.600z"/>', save: '<path d="M10.5 3h3v9h4L12 18 6.500 12h4zM3 19h18v2.500H3z"/>', again: '<path d="M12 4a8 8 0 1 0 7.700 10.200l-2.900-.8A5 5 0 1 1 15.300 8.300L12.500 11H21V2.600l-3.300 3.200A8 8 0 0 0 12 4z"/>', reel: '<rect x="2" y="6" width="6" height="12"/><rect x="9.500" y="6" width="6" height="12"/><rect x="17" y="6" width="5" height="12"/>',
};
export const tip = k => el('kbd.tip', { 'aria-hidden': 'true' }, k); // 평소에는 숨어 있고 Alt를 누르면 보인다
export const icon = k => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = P[k]; return s; };
export const mark = () => el('img.mark', { src: 'icon.svg', alt: '' });
export const brand = () => el('div.brand', {}, mark(), el('b', {}, 'GoReplay'));
export const langBtn = () => el('button.plain', { type: 'button', onclick: () => setLang(getLang() === 'ko' ? 'en' : 'ko'), lang: getLang() === 'ko' ? 'en' : 'ko' }, t('other'));
export const btn = (cls, ic, label, on, mute) => { const b = el('button.' + cls.replace(/ /g, '.'), { type: 'button', onclick: on, title: label }, icon(ic)); if (mute) b.setAttribute('aria-label', label); else b.append(el('span', {}, label)); return b; };
export const relabel = (b, ic, label, mute, kbd) => { if (b._k === ic + label) return; b._k = ic + label; b.title = kbd ? label + ' (' + kbd + ')' : label; b.replaceChildren(icon(ic)); if (mute) b.setAttribute('aria-label', label); else b.append(el('span', {}, label)); if (kbd) { b.append(tip(kbd)); b.setAttribute('aria-keyshortcuts', kbd); } };
// 조작 단추: 그림, 이름, 단축키
export const key = (cls, ic, kbd, on) => { const b = el('button.' + 'k.' + cls, { type: 'button', onclick: e => { on(e); if (e.detail) b.blur(); } }), s = el('span', {}); if (ic) b.append(icon(ic)); b.append(s, tip(kbd)); b._s = s; b._kbd = kbd; return b; };
export const face = (b, label, title) => { const x = title + ' (' + b._kbd + ')'; if (b._s.textContent !== label) b._s.textContent = label; if (b.title !== x) { b.title = x; b.setAttribute('aria-label', title); b.setAttribute('aria-keyshortcuts', b._kbd); } };
// 가로 목록: 필요한 칸만 새로 그린다
export function reel(box, cells, make, paint) {
  const had = new Map([...box.children].map(n => [n.dataset.id, n])); let at = null;
  for (const c of cells) { let n = had.get(String(c.id)); if (!n) { n = make(c); n.dataset.id = c.id; } had.delete(String(c.id)); const want = at ? at.nextSibling : box.firstChild; if (want !== n) box.insertBefore(n, want); paint(n, c); at = n; }
  had.forEach(n => n.remove());
}
export const reveal = (box, n) => { if (!n) return; const a = n.offsetLeft - 60, b = n.offsetLeft + n.offsetWidth + 60 - box.clientWidth, c = n.offsetTop - 8, d = n.offsetTop + n.offsetHeight + 8 - box.clientHeight, left = box.scrollLeft > a ? a : box.scrollLeft < b ? b : box.scrollLeft, top = box.scrollTop > c ? c : box.scrollTop < d ? d : box.scrollTop; if (left !== box.scrollLeft || top !== box.scrollTop) box.scrollTo({ left, top, behavior: 'smooth' }); };
