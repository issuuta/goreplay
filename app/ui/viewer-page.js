import { mountViewer } from './viewer.js'; import { Link } from './link.js'; import { t, onLang } from './i18n.js'; import { el, brand, langBtn, btn } from './kit.js';
const gate = document.getElementById('gate'), room = document.getElementById('room'); let link, view, msg = '', slow = 0, hi = {};
const ver = el('small', {}); fetch('hello').then(r => r.json()).then(h => { hi = { ...h, off: h.auto === false }; ver.textContent = h.ver; if (h.in) { window.gbpApp?.joined(); start(); } else ask(h.held ? t('cutBy') : ''); }).catch(ask);
function ask(m = '') {
  msg = m; const inp = el('input.codein', { id: 'code', inputMode: 'numeric', autocomplete: 'off', maxLength: 7, placeholder: '000000' }); inp.setAttribute('aria-label', t('codeT')); const err = el('p.err', { role: 'alert' }, msg), go = el('button.kb', { type: 'submit' }, t('join'));
  const f = el('form.form', { onsubmit: async e => { e.preventDefault(); go.disabled = true; const r = await fetch('join', { method: 'POST', body: JSON.stringify({ code: inp.value, name: window.gbpApp?.name }) }).catch(() => null); go.disabled = false; if (r?.ok) { hi.kept = (await r.json().catch(() => ({}))).kept; window.gbpApp?.joined(); return start(); } const j = r ? await r.json().catch(() => ({})) : {}; err.textContent = !r ? t('cantReach') : j.err === 'slow' ? t('slow', { n: j.s }) : t('badCode'); inp.select(); } }, inp, go); f.style.maxWidth = '460px';
  inp.oninput = () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 6); if (inp.value.length === 6) f.requestSubmit(); };
  gate.replaceChildren(el('header', {}, brand(), langBtn()), el('main', {}, el('h1', {}, t('enter')), el('p.lead', {}, t('codeAsk')), f, err), el('footer', {}, ver, window.gbpBack ? el('button.plain', { type: 'button', onclick: () => window.gbpBack() }, t('home')) : '')); gate.hidden = false; room.hidden = true; inp.focus();
  const h = location.hash.slice(1); if (/^\d{6}$/.test(h)) { history.replaceState(null, '', location.pathname + location.search); inp.value = h; f.requestSubmit(); }
}
function start() {
  gate.hidden = true; room.hidden = false; if (link) { link.dead = true; link.ws?.close(); location.reload(); return; } link = new Link();
  if (window.gbpPrefs) { for (const [k, v] of Object.entries(window.gbpPrefs.got)) localStorage.setItem(k, v); let was = ''; const save = () => { const o = {}; for (const k of ['gbp-mon', 'gbp-fx', 'gbp-knob', 'gbp-outfx', 'gbp-split']) { const v = localStorage.getItem(k); if (v != null) o[k] = v; } const j = JSON.stringify(o); if (j !== was) { was = j; window.gbpPrefs.set(o); } }; setInterval(save, 1500); window.addEventListener('pagehide', save); }
  view = mountViewer(room, link, { ver: ver.textContent, conn: { info: () => ({ name: hi.name, addr: location.host, kept: hi.kept, off: hi.off }), keep, leave },  onDraw: e => { const n = link.now(); if (n != null && e.at) window.dispatchEvent(new CustomEvent('gbp-lag', { detail: n - e.at })); } }); window.gbpView = view; window.gbpLink = link; room.style.height = '100%';
  link.on(e => { if (e.t === 'lost') window.gbpApp?.lost(); if (e.t === 'denied') { link.dead = true; const m = t(e.why === 'kick' ? 'cutBy' : e.why === 'again' ? 'again2' : 'kicked'); link = null; view.out.close(); room.replaceChildren(); room.className = ''; ask(m); } }); link.open();
}
const post = p => fetch(p, { method: 'POST', body: '{}' }).catch(() => null);
async function keep(on) { const r = await post(on ? 'keep' : 'forget'); if (on) { hi.off = r?.status === 403; hi.kept = !!r?.ok; if (hi.kept) window.gbpApp?.joined(); } else if (r?.ok) { hi.kept = false; window.gbpApp?.unjoin(); } }
async function leave() { if (link) link.dead = true; await post('leave'); link?.ws?.close(); view?.out.close(); if (window.gbpBack) return window.gbpBack(); link = null; room.replaceChildren(); room.className = ''; ask(t('cutMe')); }
onLang(() => { if (!gate.hidden) ask(msg); });
