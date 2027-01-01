import { t, onLang, getLang, setLang } from './i18n.js'; import { el, brand, icon, tip } from './kit.js'; import { tipBtn } from './tips.js'; import { mountHost } from './host.js'; import { sheet, sheetOpen, toggle, act, langRow, devices } from './sets.js';
const box = document.getElementById('app'); let page = 'pick', info = await gbp.info(), found = [], tm, err = '', upd = null, upMsg = '', autoJoin = info.set.autoJoin !== false, looking = false, alone = /[?&]solo=/.test(location.search), stay = alone || /[?&]pick=/.test(location.search), dlg = null; if (info.lang && info.lang !== getLang()) setLang(info.lang);
const big = (id, ic, k, a, b, f) => el('button', { type: 'button', id, onclick: f }, icon(ic), el('b', {}, a, tip(k)), el('span', {}, b));
function draw() {
  if (page === 'host') return; const back = page === 'pick' ? el('span', {}) : act('home', t('home'), home, '.sm', 'Esc'); let main;
  if (page === 'pick') main = el('main', {}, el('h1', {}, t('pickRole')), el('div.pick', {}, big('asHost', 'auto', '1', t('roleHost'), t('roleHostSub'), host), big('asView', 'b10', '2', t('roleView'), t('roleViewSub'), () => look()), big('asSolo', 'solo', '3', t('roleSolo'), t('roleSoloSub'), solo)));
  else { const old = document.getElementById('addr')?.value || '', inp = el('input', { id: 'addr', placeholder: t('addrPh'), value: old, autocomplete: 'off' }); inp.setAttribute('aria-label', t('typeAddr')); main = el('main', {}, el('h1', {}, t('roleView')), found.length ? el('div.found', {}, ...found.map(f => el('button', { type: 'button', onclick: () => go(f.addr) }, el('b', {}, f.name, f.kept ? el('small', {}, t('keptTag')) : ''), el('span', {}, f.addr)))) : el('p.lead', {}, looking ? t('autoing') : t('finding') + '. ' + t('none')), el('form.form', { onsubmit: e => { e.preventDefault(); go(inp.value); } }, inp, el('button.kb', { type: 'submit' }, t('open'), tip('Enter'))), el('p.err', { role: 'alert' }, err)); }
  const news = upd ? el('section.news', { role: 'alertdialog' }, el('div', {}, el('b', {}, t('upT', { v: upd.ver })), el('p', {}, upMsg || t('upS'))), act('up', t('upGo'), update, '.lead', 'U'), act('later', t('upLater'), later, '', 'Esc')) : '';
  const f = document.activeElement?.id; box.replaceChildren(el('header', {}, brand(), el('span.fill', {}), tipBtn(''), act('sets', t('sets'), sets, '', 'G')), main, el('footer', {}, el('small', {}, info.ver, el('span.maker', {}, t('maker'))), back), news); if (f) document.getElementById(f)?.focus();
}
let going1 = false; async function solo() { if (going1) return; going1 = true; clearInterval(tm); await gbp.solo().catch(() => { going1 = false; }); }
function home() { page = 'pick'; clearInterval(tm); looking = false; gbp.set({ role: '' }); draw(); }
async function go(a) { err = ''; if (!await gbp.watch(a)) { err = t('cantReach'); draw(); } }
function look(auto) { page = 'look'; looking = !!auto; draw(); let on = false; const f = async () => { if (on || page !== 'look') return; on = true; try { if (autoJoin && await gbp.auto()) return clearInterval(tm); const l = await gbp.find(); if (page === 'look' && JSON.stringify(l) !== JSON.stringify(found)) { found = l; draw(); } } finally { on = false; } }; f(); clearInterval(tm); tm = setInterval(f, 2500); }
async function host() { if (page === 'host') return; page = 'host'; clearInterval(tm); dlg?.close(); const net = await gbp.host(); info = await gbp.info(); box.className = ''; box.style.height = '100%'; window.gbpHost = mountHost(box, gbp, net, info); }
async function sets() { if (dlg) return dlg.close(); let pairs = await gbp.pairs(); const list = () => pairs.map(p => ({ id: p.hid, name: p.name, addr: p.addr, at: p.at })).sort((a, b) => b.at - a.at); dlg = sheet(box, t('sets'), d => [toggle('autoJ', t('autoJ'), t('autoJS'), autoJoin, v => { autoJoin = v; gbp.set({ autoJoin: v }); d.paint(); }), devices(t('pairsT'), list(), t('pairs0'), async id => { pairs = await gbp.unpair(id); d.paint(); }), langRow()]); dlg.onclose = () => { dlg = null; }; }
// 새 버전
let choose = () => { }, going = false; async function update() { if (going) return; going = true; choose('up'); const r = await gbp.updateGo(); going = false; upMsg = t({ ok: 'upRun', page: 'upPage' }[r] || 'upFail'); draw(); }
function later() { if (going) return; upd = null; choose('later'); draw(); }
gbp.on('up', p => { upMsg = t('upWait', { n: p }); const n = document.querySelector('.news p'); if (n) n.textContent = upMsg; });
window.addEventListener('keydown', e => {
  if (page === 'host' || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return; if (sheetOpen()) { if (e.code === 'KeyG') sets(); return; } if (e.key === 'Escape') return upd ? later() : page !== 'pick' && home(); if (/INPUT/.test(e.target.tagName)) return;
  const f = { KeyG: sets, KeyU: () => upd && update(), Digit1: () => page === 'pick' && host(), Digit2: () => page === 'pick' && look(), Digit3: () => page === 'pick' && solo(), Numpad3: () => page === 'pick' && solo(), Numpad1: () => page === 'pick' && host(), Numpad2: () => page === 'pick' && look() }[e.code]; if (f) { e.preventDefault(); f(); }
});
onLang(() => { gbp.set({ lang: getLang() }); draw(); dlg?.paint(); }); if (alone) host(); else draw();
// 켤 때: 새 버전이 있으면 먼저 알리고, 전에 쓰던 역할로 자동으로 이어 간다. 답이 없으면 15초 뒤 이어 간다
if (!stay) {
  upd = await Promise.race([gbp.update(), new Promise(r => setTimeout(() => r(null), 3000))]); const role = info.set.role, auto = (role === 'host' && info.set.devs?.length && info.set.allow !== false) || (role === 'view' && autoJoin && (await gbp.pairs()).length);
  if (upd && page === 'pick') { draw(); if (await new Promise(r => { choose = r; if (auto) setTimeout(() => r('go'), 15000); }) === 'up') stay = true; else upd = null; }
  if (auto && !stay && page === 'pick') role === 'host' ? host() : look(true);
}
