// 발표 PC 화면: 무엇을 보내는지, 누가 보는지, 어떻게 들어오는지.
import { t, onLang, clock } from './i18n.js'; import { el, btn, relabel, reel, reveal, brand, tip as kt } from './kit.js'; import { tipBtn } from './tips.js'; import { Session } from '../core/session.js'; import qrcode from './qr.js'; import { sheet, sheetOpen, toggle, row, act, langRow, devices } from './sets.js';
const SHOW = /^Presenting: |^(PowerPoint 슬라이드 쇼|PowerPoint Slide Show|슬라이드 쇼 -|Slide Show -)|(슬라이드 쇼|Slide Show) - PowerPoint$/i; // 파워포인트가 쇼 창에 붙이는 이름. 발표자 도구 창은 이름이 다르다
export function mountHost(root, api, net, info) {
  const ses = new Session(), pics = new Map(); let mode = info.set?.mode === 'pick' ? 'pick' : 'auto', src = null, stream = null, covered = false, viewers = [], ended = false, size = { rec: 0, len: 0 }, norec = false, tip = '', busy = false, codec = '';
  const work = new Worker('../core/capture-worker.js', { type: 'module' });
  if (info.unit) work.postMessage({ t: 'unit', ms: info.unit }); // 시험에서 1분을 짧게
  const apply = e => { ses.apply(e); if (e.k === 'reset') pics.clear(); };
  work.onmessage = ({ data: m }) => {
    if (m.t === 'ev') { apply(m.e); api.feed(m); if (m.e.k !== 'still' && m.e.k !== 'stillEnd') paint(); } else if (m.t === 'pic') { pics.set(m.id, { thumb: URL.createObjectURL(new Blob([m.thumb], { type: 'image/jpeg' })), full: new Blob([m.full], { type: m.type }) }); api.feed(m); paint(); }
    else if (m.t === 'live') { show(m); api.feed(m); } else if (m.t === 'norec') { norec = true; paint(); } else if (m.t === 'codec') codec = m.codec; else if (m.t === 'err') console.warn(m.m); else api.feed(m);
  };
  work.postMessage({ t: 'reset' }); setInterval(() => work.postMessage({ t: 'clock' }), 4000);
  const state = s => { api.sending(s !== 'wait'); ses.state = s; api.feed({ t: 'ev', e: { k: 'state', s } }); api.awake(s === 'on'); };
  // 미리 보기: 보내는 그림 그대로
  const cv = el('canvas', { width: 16, height: 9 }), g = cv.getContext('2d', { alpha: false }); let seen = 0;
  async function show(m) { const b = await createImageBitmap(new Blob([m.buf], { type: m.type })).catch(() => null); if (!b || m.seq < seen) return; seen = m.seq; if (cv.width !== b.width || cv.height !== b.height) { cv.width = b.width; cv.height = b.height; } g.drawImage(b, 0, 0); b.close(); }
  async function take(s) {
    drop(); ended = false; let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: false, video: { mandatory: { chromeMediaSource: 'desktop', chromeMediaSourceId: s.id, maxWidth: 1920, maxHeight: 1200, maxFrameRate: 30 } } }); } catch (e) { console.warn('capture', e); ended = true; paint(); return; }
    const tr = st.getVideoTracks()[0]; stream = st; src = s; tr.onended = () => { if (stream === st) { drop(); ended = mode === 'pick'; paint(); } }; const rd = new MediaStreamTrackProcessor({ track: tr, maxBufferSize: 2 }).readable; work.postMessage({ t: 'track', readable: rd }, [rd]); if (mode === 'auto') api.ppt(true); state(covered ? 'cover' : 'on'); paint();
  }
  function drop() { if (!stream) return; stream.getTracks().forEach(x => x.stop()); stream = null; src = null; work.postMessage({ t: 'stop' }); work.postMessage({ t: 'key', key: null }); api.ppt(false); state('wait'); }
  api.on('ppt', k => { if (mode === 'auto' && stream) work.postMessage({ t: 'key', key: k }); }); api.on('viewers', v => { viewers = v; paint(); }); let devs = info.set?.devs || [], allow = info.set?.allow !== false, dlg = null; api.on('devs', d => { devs = d; dlg?.paint(); }); api.devs().then(d => { devs = d; });
  // 누가 들어왔는지 알린다
  let toT; const toast = el('div.toast', { hidden: true, role: 'status' }); api.on('join', c => { toast.textContent = t('joinedN', { n: c.name }) + ', ' + t(c.how === 'auto' ? 'byAuto' : 'byCode') + ' ' + c.ip; toast.hidden = false; clearTimeout(toT); toT = setTimeout(() => { toast.hidden = true; }, 6000); });
  function sets() { if (dlg) return dlg.close(); dlg = sheet(root, t('sets'), d => [toggle('allow', t('allow'), t('allowS'), allow, async v => { allow = await api.allow(v); d.paint(); }), devices(t('devsT'), devs, t('devs0'), async id => { devs = await api.forget(id); d.paint(); }), langRow(), row(t('endHost'), t('endHostS'), act('end', t('endHost'), () => api.leave()))]); dlg.onclose = () => { dlg = null; }; }
  setInterval(async () => { if (mode !== 'auto') return; const l = await api.sources(['window'], false).catch(() => []), s = l.find(x => SHOW.test(x.name)); if (mode !== 'auto') return; if (s && s.id !== src?.id) take(s); else if (!s && stream) { drop(); paint(); } }, 700);
  setInterval(async () => { size = await api.size(); const n = await api.net(); if (JSON.stringify(n) !== JSON.stringify(net)) net = n; paint(); }, 3000);
  function setMode(m) { mode = m; api.set({ mode: m }); if (m === 'auto') { drop(); ended = false; } paint(); }
  function cover() { covered = !covered; work.postMessage({ t: 'cover', on: covered }); if (stream) state(covered ? 'cover' : 'on'); paint(); }
  // 고르기 창
  const dlg0 = el('div.dlg', { hidden: true });
  async function pick() {
    const list = el('div', {}), close = () => { dlg0.hidden = true; }, head = el('div.row', {}, el('h2', {}, t('pickT')), el('div.row', {}, btn('kb', 'again', t('again'), fill), btn('kb', 'x', t('close'), close))); dlg0.replaceChildren(el('div', { role: 'dialog' }, head, el('p', {}, t('pickS')), list)); dlg0.hidden = false; dlg0.onclick = e => e.target === dlg0 && close(); dlg0.onkeydown = e => e.key === 'Escape' && close(); fill();
    async function fill() { const [w, s] = await Promise.all([api.sources(['window'], true), api.sources(['screen'], true)]), cell = (x, n) => el('button.win', { type: 'button', title: n, onclick: () => { close(); mode = 'pick'; api.set({ mode }); take({ ...x, name: n }); } }, el('img', { src: x.img, alt: '' }), el('span', {}, n)); list.replaceChildren(el('h3', {}, t('wins')), w.length ? el('div.wins', {}, ...w.map(x => cell(x, x.name))) : el('p', {}, t('noWin')), el('h3', {}, t('screens')), el('div.wins', {}, ...s.map((x, i) => cell(x, t('scr', { n: i + 1 }))))); list.querySelector('button')?.focus(); }
  }
  // 틀
  const say = el('b', {}), sub = el('span', {}), cov = btn('kb', 'cover', '', cover), empty = el('p', {}), bAuto = btn('kb', 'auto', '', () => setMode('auto')), bPick = btn('kb', 'pick', '', pick), side = el('aside.side', {}), strip = el('div.reel', {}), hint = el('p.reel-empty', {}), tape = el('div.tape', {});
  const keep = el('select', { onchange: () => { api.keep(+keep.value); api.set({ keep: +keep.value }); } }), bRec = btn('kb', 'save', '', saveRec), bPdf = btn('kb', 'save', '', savePdf), bNew = btn('kb', 'again', '', fresh), tl = el('b', {}), ts = el('small', {}); tape.append(tl, ts, keep, bRec, bPdf, bNew); const bTip = el('span', {}), bSet = btn('kb', 'gear', '', sets), srcBar = el('div.src', {}, bAuto, bPick, el('div.fill', {}), bTip, bSet);
  root.classList.add('gbp', 'host'); root.replaceChildren(el('div.air', {}, brand(), el('div.st', { role: 'status' }, say, sub), cov), el('div.main', {}, el('div.see', {}, cv, empty), srcBar), side, el('div.foot', {}, tape, el('div.track', {}, strip, hint)), dlg0, toast);
  api.keep(info.set?.keep ?? 0);
  async function saveRec() { if (busy) return; busy = true; tip = t('saving'); paint(); const r = await api.saveRec().catch(() => null); busy = false; tip = r ? t('saved') : ''; paint(); }
  async function savePdf() { if (busy) return; busy = true; tip = t('saving'); paint(); const l = []; for (const p of [...ses.pages.values()].sort((a, b) => (a.key ?? 1e9) - (b.key ?? 1e9) || a.id - b.id)) { const s = [...ses.shots.values()].filter(s => s.page === p.id).at(-1), f = s && pics.get(s.id); if (!f) continue; const b = await createImageBitmap(f.full), c = new OffscreenCanvas(b.width, b.height); c.getContext('2d', { alpha: false }).drawImage(b, 0, 0); l.push({ w: b.width, h: b.height, jpg: new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: .94 })).arrayBuffer()) }); } const r = await api.savePdf(l).catch(() => null); busy = false; tip = r ? t('saved') : ''; paint(); }
  let sure = 0; function fresh() { if (Date.now() - sure > 4000) { sure = Date.now(); tip = t('sure'); paint(); setTimeout(() => { tip = ''; paint(); }, 4000); return; } sure = 0; tip = ''; const s = src; drop(); work.postMessage({ t: 'reset' }); if (s) take(s); else state('wait'); }
  const mb = n => n < 1e6 ? '0 MB' : n < 1e9 ? Math.round(n / 1e6) + ' MB' : (n / 1e9).toFixed(1) + ' GB';
  let codeSure = 0, cutSure = 0; async function fresher() { if (!codeSure) { codeSure = 1; setTimeout(() => { codeSure = 0; paint(); }, 4000); return paint(); } codeSure = 0; net = await api.newcode(); paint(); }
  function cutAll() { if (!viewers.length) return; if (!cutSure) { cutSure = 1; setTimeout(() => { cutSure = 0; paint(); }, 4000); return paint(); } cutSure = 0; api.kick(null); paint(); }
  window.addEventListener('keydown', e => {
    if (!root.isConnected || !dlg0.hidden || e.ctrlKey || e.altKey || e.metaKey || e.repeat || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; const k = /^Key([A-Z])$/.exec(e.code)?.[1]; if (sheetOpen()) { if (k === 'G') { e.preventDefault(); sets(); } return; }
    const f = { H: () => stream && cover(), G: sets, A: () => setMode('auto'), W: pick, S: () => bRec.click(), P: () => bPdf.click(), N: () => bNew.click(), C: fresher, Q: cutAll }[k]; if (f) { e.preventDefault(); f(); }
  });
  let sideKey = '';
  function paint() {
    const st = !stream ? 'wait' : covered ? 'cover' : 'on'; root.dataset.state = st; const auto = mode === 'auto';
    say.textContent = t(st === 'on' ? 'hOn' : st === 'cover' ? 'hCover' : auto ? 'hWait' : 'hNone'); sub.textContent = st === 'on' ? src.name : st === 'cover' ? t('hdCover') : auto ? t('hdAuto') : t(ended ? 'hdEnd' : 'hdNone'); relabel(cov, covered ? 'auto' : 'cover', t(covered ? 'uncover' : 'cover'), false, 'H'); bTip.replaceChildren(tipBtn('.kb')); relabel(bSet, 'gear', t('sets'), false, 'G'); cov.hidden = !stream; cv.hidden = !stream; empty.hidden = !!stream; empty.textContent = auto ? t('hdAuto') : t(ended ? 'hdEnd' : 'hdNone');
    relabel(bAuto, 'auto', t('srcAuto'), false, 'A'); relabel(bPick, 'pick', t('srcPick'), false, 'W'); bAuto.setAttribute('aria-pressed', auto); bPick.setAttribute('aria-pressed', !auto);
    const key = JSON.stringify([net, viewers, t('other'), codeSure, cutSure]); if (key !== sideKey) {
      sideKey = key; const ip = net.ips[0], qr = el('div.qr', { title: t('qr') }); if (ip) { const q = qrcode(0, 'M'); q.addData(`http://${ip}:${net.port}/#${net.code}`); q.make(); qr.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
      side.replaceChildren(el('div', {}, el('h3', {}, t('addrT')), ip ? el('div.addr', {}, `${ip}:${net.port}`) : el('p', {}, t('noNet')), net.ips.length > 1 ? el('small', {}, t('others') + ' ' + net.ips.slice(1, 4).map(x => x + ':' + net.port).join(', ')) : ''), el('div.row', {}, el('div', {}, el('h3', {}, t('codeT')), el('div.code', {}, net.code)), ip ? qr : ''), el('div', {}, el('button.plain', { type: 'button', onclick: fresher }, t(codeSure ? 'newCodeK' : 'newCode'), kt('C')), el('small', {}, t('newCodeS'))),
        el('div', {}, el('div.shead', {}, el('h3', {}, t('viewers') + (viewers.length ? ' ' + viewers.length : '')), viewers.length ? el('button.plain', { type: 'button', onclick: cutAll }, t(cutSure ? 'leaveS' : 'cutAll'), kt('Q')) : ''), viewers.length ? el('ul', {}, ...viewers.map(v => el('li.' + (v.mode === 'live' ? 'live' : 'back'), {}, el('div', {}, el('b', {}, v.name), el('small', {}, v.ip + ', ', el('span', {}, t({ live: 'vLive', pause: 'vPause', play: 'vPlay' }[v.mode])))), el('button.btn.sm', { type: 'button', onclick: () => api.kick(v.id) }, t('cut'))))) : el('p', { style: 'margin:0;color:var(--sub)' }, t('viewers0'))));
    }
    tl.textContent = t('taken'); ts.textContent = tip || (ses.visits.length ? `${t('recLen', { n: clock(size.len) })}, ${mb(size.rec)}. ${norec ? t('noRec') : t('memo')}` : t('memo')); const kv = String(keep.value || (info.set?.keep ?? 0)); if (keep._l !== t('k10')) { keep._l = t('k10'); keep.setAttribute('aria-label', t('keepT')); keep.title = t('keepT'); keep.replaceChildren(...[[0, 'k0'], [60, 'k60'], [30, 'k30'], [10, 'k10']].map(([v, k]) => el('option', { value: v }, t(k)))); keep.value = kv; }
    relabel(bRec, 'save', t('saveRec'), false, 'S'); relabel(bPdf, 'save', t('saveAll'), false, 'P'); relabel(bNew, 'again', t('newSes'), false, 'N'); bRec.disabled = !size.len || busy; bPdf.disabled = bNew.disabled = !ses.shots.size || busy; hint.textContent = t('empty'); hint.hidden = !!ses.visits.length;
    const n0 = strip.children.length; reel(strip, ses.visits, () => el('div.cell', {}, el('img', { alt: '' }), el('b', {}), el('i', {})), (n, v) => { const p = pics.get(v.shot); if (p && n._s !== v.shot) { n._s = v.shot; n.firstChild.src = p.thumb; } n.children[1].textContent = ses.label(v.page); const now = v.t1 == null && !!stream; n.classList.toggle('now', now); n.children[2].textContent = now ? t('now') : clock(v.t0); }); if (strip.children.length !== n0) reveal(strip, strip.lastElementChild);
  }
  onLang(() => { paint(); dlg?.paint(); }); paint(); return { sets, ses, take, pick, cover, setMode, savePdf, saveRec, fresh, get codec() { return codec; }, work };
}
