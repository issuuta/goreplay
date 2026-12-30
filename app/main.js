// GoReplay 본체: 창, 화면 고르기, 녹화 보관, 보는 PC로 보내기.
const { app, BrowserWindow, ipcMain, desktopCapturer, session, dialog, powerSaveBlocker, shell, Menu, globalShortcut, safeStorage, screen } = require('electron');
const path = require('path'), fs = require('fs'), os = require('os'), crypto = require('crypto');
const { Hub } = require('./server'); const { answer, find } = require('./discover'); const { watchPpt } = require('./ppt'); const { Store } = require('./store'), { Update } = require('./update');
const VER = require('./package.json').version, UI = path.join(__dirname, 'ui');
for (const [k, v] of [['disable-renderer-backgrounding'], ['disable-backgrounding-occluded-windows'], ['disable-background-timer-throttling'], ['autoplay-policy', 'no-user-gesture-required']]) app.commandLine.appendSwitch(k, v);
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
if (process.env.GBP_DATA) app.setPath('userData', process.env.GBP_DATA);
if (!process.env.GBP_MULTI && !app.requestSingleInstanceLock()) app.quit();
app.setAppUserModelId('issuuta.goreplay'); Menu.setApplicationMenu(null);

let win, hub, store, disc, ppt, awake, unsaved = false, quitting = false;
const ko = () => { const l = settings().lang; return l ? l === 'ko' : /^ko/.test(app.getLocale()); };
const setFile = () => path.join(app.getPath('userData'), 'settings.json');
const settings = () => { try { return JSON.parse(fs.readFileSync(setFile(), 'utf8')); } catch { return {}; } };
const setSet = o => { try { fs.writeFileSync(setFile(), JSON.stringify({ ...settings(), ...o })); } catch { } };

function open() {
  win = new BrowserWindow({ width: 1280, height: 860, minWidth: 760, minHeight: 560, backgroundColor: '#0a0c0e', title: `GoReplay ${VER}`, icon: path.join(__dirname, 'icon.ico'), show: false, webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false, sandbox: true, contextIsolation: true, additionalArguments: ['--gr-name=' + encodeURIComponent(os.hostname())] } });
  win.once('ready-to-show', () => win.show()); win.loadFile(path.join(UI, 'home.html'));
  win.on('page-title-updated', e => e.preventDefault());
  win.on('focus', grip); win.on('blur', grip); win.webContents.on('did-start-navigation', e => { if (e.isMainFrame && !e.isSameDocument) { keys = []; grip(); outOff(); } });
  // 다른 PC의 화면(보는 쪽)은 앱 기능에 손댈 수 없다. 주소가 앱 파일일 때만 IPC를 받는다
  // 새 창은 보는 화면이 여는 출력 화면 하나만 허락한다
  win.webContents.setWindowOpenHandler(d => d.frameName === 'gr-out' && d.url === 'about:blank' && /^http:/.test(win.webContents.getURL()) && outTo ? { action: 'allow', overrideBrowserWindowOptions: { ...outTo.bounds, frame: false, thickFrame: false, hasShadow: false, roundedCorners: false, resizable: false, movable: false, focusable: false, skipTaskbar: true, alwaysOnTop: true, backgroundColor: '#000000', title: 'GoReplay', icon: path.join(__dirname, 'icon.ico'), webPreferences: { backgroundThrottling: false } } } : { action: 'deny' });
  win.webContents.on('did-create-window', (w, d) => { if (d.frameName !== 'gr-out') return w.destroy(); outWin?.destroy(); outWin = w; w.setMenu(null); w.setBounds(outTo.bounds); w.setAlwaysOnTop(true, 'screen-saver'); w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.webContents.on('will-navigate', e => e.preventDefault()); const a = powerSaveBlocker.start('prevent-display-sleep'); w.on('closed', () => { powerSaveBlocker.stop(a); if (outWin === w) outWin = null; }); });
  win.on('move', () => { clearTimeout(mvT); mvT = setTimeout(outCheck, 300); });
  win.webContents.on('will-navigate', (e, u) => { if (!u.startsWith('file:')) e.preventDefault(); });
  win.on('close', e => {
    if (quitting || !unsaved) return; if (!sure()) e.preventDefault();
  });
  win.on('closed', () => { win = null; app.quit(); });
}
const first = () => win.loadFile(path.join(UI, 'home.html'), { query: { pick: String(Date.now()) } }); // 해시만 바꾸면 화면이 새로 열리지 않는다
function sure() { const k = ko(); return dialog.showMessageBoxSync(win, { type: 'question', buttons: k ? ['그만두기', '저장하지 않고 끄기'] : ['Cancel', 'Close without saving'], defaultId: 0, cancelId: 0, message: k ? '저장하지 않은 발표 기록이 있습니다' : 'This presentation isn’t saved', detail: k ? '끄면 녹화와 페이지 그림이 지워집니다.' : 'Closing erases the recording and the page pictures.' }) !== 0; }
const mine = e => e.senderFrame && e.senderFrame.url.startsWith('file:');
const on = (ch, f) => ipcMain.handle(ch, (e, ...a) => { if (!mine(e)) throw new Error('no'); return f(...a); });
const say = (ch, ...a) => { if (win && !win.isDestroyed()) win.webContents.send(ch, ...a); };

on('info', () => ({ ver: VER, lang: settings().lang || '', name: os.hostname(), set: settings(), unit: +process.env.GBP_UNIT || 0 }));
on('set', o => { setSet(o); if (o.lang && win) win.setTitle(`GoReplay ${VER}`); });
on('host', async () => {
  if (hub) return hub.info(); store = new Store(path.join(app.getPath('temp'), 'goreplay-' + process.pid));
  hub = new Hub({ ui: UI, core: path.join(__dirname, 'core'), ver: VER, store, name: os.hostname(), onViewers: v => say('viewers', v), hid: hostId(), devs: settings().devs || [], auto: settings().allow !== false, save: () => { setSet({ devs: hub.devs }); say('devs', kept()); }, onJoin: c => { say('join', c); popup(c); } }); await hub.listen(+process.env.GBP_PORT || 8686); setSet({ role: 'host' }); disc = answer(() => ({ n: os.hostname(), p: hub.port, i: hub.hid })); return hub.info();
});
const up = new Update({ ver: VER, tmp: app.getPath('temp'), installed: process.platform === 'win32' && fs.existsSync(path.join(path.dirname(process.execPath), 'uninstall.exe')), open: u => shell.openExternal(u) });
on('update', () => up.check()); on('updateGo', async () => { const r = await up.start(p => say('up', p)); if (r === 'ok') { quitting = true; setTimeout(() => app.quit(), 300); } return r; });
on('kick', id => hub?.kick(id)); on('devs', () => kept()); on('forget', id => { hub?.forget(id || null); return kept(); }); on('allow', yes => { setSet({ allow: !!yes }); if (hub) hub.auto = !!yes; return !!yes; });
on('leave', () => { // 발표 보내기를 끝내고 처음으로
  if (unsaved && !sure()) return false; unsaved = false; hub?.close(); disc?.close(); store?.remove(); ppt?.stop(); hub = disc = store = ppt = null; setSet({ role: '' }); first(); return true;
});
on('sending', yes => { sending = !!yes; });
on('net', () => hub?.info()); on('newcode', () => { hub.newCode(); return hub.info(); });
on('sources', async (types, thumbs) => {
  const own = win?.getMediaSourceId?.(), l = await desktopCapturer.getSources({ types, thumbnailSize: thumbs ? { width: 400, height: 240 } : { width: 0, height: 0 }, fetchWindowIcons: false });
  return l.filter(s => s.id !== own && s.name).map(s => ({ id: s.id, name: s.name, img: thumbs && !s.thumbnail.isEmpty() ? s.thumbnail.toDataURL() : '' }));
});
on('ppt', yes => { ppt?.stop(); ppt = yes ? watchPpt(k => say('ppt', k)) : null; });
on('awake', yes => { if (yes && awake == null) awake = powerSaveBlocker.start('prevent-display-sleep'); if (!yes && awake != null) { powerSaveBlocker.stop(awake); awake = null; } });
on('size', () => ({ rec: store?.bytes || 0, len: store?.length() || 0 })); on('keep', m => store && (store.keep = m * 60000));
on('saveRec', async () => {
  const k = ko(), d = stamp(), r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('videos'), `GoReplay ${d}.mp4`), filters: [{ name: 'MP4', extensions: ['mp4'] }] }); if (r.canceled) return null;
  const l = await store.save(r.filePath); unsaved = false; shell.showItemInFolder(l[0]); return l;
});
on('savePdf', async pages => { const k = ko(), r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), `GoReplay ${stamp()}.pdf`), filters: [{ name: 'PDF', extensions: ['pdf'] }] }); if (r.canceled) return null; fs.writeFileSync(r.filePath, require('./pdf').pdf(pages.map(p => ({ ...p, jpg: Buffer.from(p.jpg) })))); unsaved = false; shell.showItemInFolder(r.filePath); return r.filePath; });
on('find', async () => { const P = pairs(); return (await find()).map(f => ({ ...f, kept: P.some(p => p.hid && p.hid === f.hid) })); });
on('pairs', () => pairs().map(({ hid, name, addr, at }) => ({ hid, name, addr, at }))); on('unpair', hid => { unpair(hid || null); return pairs().map(({ hid, name, addr, at }) => ({ hid, name, addr, at })); });
on('auto', () => { setSet({ role: 'view' }); return auto(); });
on('watch', a => { const m = /^(?:http:\/\/)?((?:\d{1,3}\.){3}\d{1,3}|[a-z0-9-]+(?:\.local)?)(?::(\d{2,5}))?\/?$/i.exec(String(a).trim()); if (!m) return false; const u = `http://${m[1]}:${m[2] || 8686}/`; return fetch(u + 'hello', { signal: AbortSignal.timeout(4000) }).then(r => r.json()).then(async j => { if (j.app !== 'goreplay') return false; const p = pairs().find(p => p.hid === j.hid); held.delete(j.hid); if (p) await enter(p, m[1] + ':' + (m[2] || 8686)); win.loadURL(u + '?app=1'); return true; }).catch(() => false); });
// ── 자동 연결(보는 쪽): 발표 PC마다 받은 비밀 값을 이 PC에만 두고, 주소가 바뀌어도 발표 PC의 번호로 찾는다 ──
const hostId = () => { let h = settings().hid; if (!/^[a-f0-9]{16}$/.test(h)) setSet({ hid: h = crypto.randomBytes(8).toString('hex') }); return h; };
const kept = () => (hub?.devs || settings().devs || []).map(({ id, name, ip, at }) => ({ id, name, ip, at })).sort((a, b) => b.at - a.at);
const held = new Set(), lock = k => { try { if (safeStorage.isEncryptionAvailable()) return 'e:' + safeStorage.encryptString(k).toString('base64'); } catch { } return 'p:' + k; }, open1 = k => { try { return k.startsWith('e:') ? safeStorage.decryptString(Buffer.from(k.slice(2), 'base64')) : k.slice(2); } catch { return ''; } };
const pairs = () => Array.isArray(settings().pairs) ? settings().pairs : [];
const unpair = hid => { for (const p of pairs()) if (!hid || p.hid === hid) session.defaultSession.cookies.remove('http://' + p.addr + '/', 'gbpd').catch(() => { }); setSet({ pairs: hid ? pairs().filter(p => p.hid !== hid) : [] }); };
async function enter(p, addr) { // 그 PC가 맞는지 먼저 확인한 뒤에만 비밀 값을 건넨다
  const key = open1(p.key), n = crypto.randomBytes(16).toString('hex'), r = await fetch(`http://${addr}/prove`, { method: 'POST', body: JSON.stringify({ id: p.id, n }), signal: AbortSignal.timeout(3000) }).catch(() => null); if (!r) return 'no'; const j = await r.json().catch(() => ({}));
  if (!r.ok) { if (j.err === 'gone') unpair(p.hid); return j.err || 'no'; } const want = crypto.createHmac('sha256', crypto.createHash('sha256').update(key).digest('hex')).update(p.hid + n).digest('hex'); if (!key || j.p !== want) return 'no';
  await session.defaultSession.cookies.set({ url: `http://${addr}/`, name: 'gbpd', value: `${p.id}.${key}`, path: '/', httpOnly: true, sameSite: 'strict', expirationDate: Date.now() / 1000 + 31536000 }); setSet({ pairs: pairs().map(x => x.hid === p.hid ? { ...x, addr, at: Date.now() } : x) }); return 'ok';
}
async function auto(except) { // 기억한 발표 PC 가운데 지금 켜져 있고 가장 최근에 쓴 것으로 들어간다
  const P = pairs().filter(p => !held.has(p.hid)).sort((a, b) => b.at - a.at); if (settings().autoJoin === false || !P.length) return false; const l = await find();
  for (const p of P) { let a = l.find(f => f.hid === p.hid)?.addr; if (!a) { const j = await fetch(`http://${p.addr}/hello`, { signal: AbortSignal.timeout(1500) }).then(r => r.json()).catch(() => null); if (j?.hid === p.hid) a = p.addr; } if (!a || a === except) continue; if (await enter(p, a) === 'ok') { if (win) win.loadURL(`http://${a}/?app=1`); return true; } }
  return false;
}
const here = e => win && e.sender === win.webContents && e.senderFrame === win.webContents.mainFrame && /^http:/.test(e.senderFrame.url) ? new URL(e.senderFrame.url).host : null;
ipcMain.on('joined', async e => { const a = here(e); if (!a) return; const [c] = await session.defaultSession.cookies.get({ url: `http://${a}/`, name: 'gbpd' }), j = await fetch(`http://${a}/hello`).then(r => r.json()).catch(() => null), m = /^([a-f0-9]{16})\.([a-f0-9]{48})$/.exec(c?.value || ''); setSet({ role: 'view' }); if (!m || !/^[a-f0-9]{16}$/.test(j?.hid)) return; setSet({ pairs: [...pairs().filter(p => p.hid !== j.hid), { hid: j.hid, name: String(j.name).slice(0, 60), addr: a, id: m[1], key: lock(m[2]), at: Date.now() }].slice(-40) }); });
ipcMain.on('unjoin', e => { const a = here(e); if (a) for (const p of pairs()) if (p.addr === a) unpair(p.hid); });
let chasing = false; ipcMain.on('lost', async e => { const a = here(e); if (!a || chasing) return; chasing = true; try { await auto(a); } finally { chasing = false; } }); // 발표 PC의 주소가 바뀌었는지
// 연결 알림: 관객이 보는 화면과 녹화에 찍히지 않게 한다
let sending = false, note, noteT; function popup(c) {
  if (!win) return; win.flashFrame(true); if (sending && screen.getAllDisplays().length < 2) return; // 화면이 하나면 발표 위에 뜨므로 앱 안에만 남긴다
  const k = ko(), a = screen.getDisplayMatching(win.getBounds()).workArea, W = 360, H = 86; note?.destroy(); clearTimeout(noteT); note = new BrowserWindow({ x: a.x + a.width - W - 16, y: a.y + a.height - H - 16, width: W, height: H, frame: false, resizable: false, focusable: false, skipTaskbar: true, alwaysOnTop: true, show: false, backgroundColor: '#1a1e22', webPreferences: { sandbox: true } });
  note.setContentProtection(true); note.setAlwaysOnTop(true, 'screen-saver'); const n = note; n.loadFile(path.join(UI, 'note.html'), { hash: encodeURIComponent(JSON.stringify([k ? `${c.name} 연결됨` : `${c.name} connected`, (c.how === 'auto' ? (k ? '자동 연결' : 'Automatic') : (k ? '코드로 연결' : 'With the code')) + ', ' + c.ip])) }); n.once('ready-to-show', () => { if (!n.isDestroyed()) n.showInactive(); }); noteT = setTimeout(() => { if (!n.isDestroyed()) n.destroy(); }, 5000);
}
on('home', () => win.loadFile(path.join(UI, 'home.html')));
const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}.${p(d.getMinutes())}`; };
// 발표 화면에서 오는 그림과 녹화. 응답을 기다리지 않는다
ipcMain.on('feed', (e, m) => {
  if (!mine(e) || !hub) return;
  if (m.t === 'live') hub.live(m); else if (m.t === 'ev') { if (m.e.k === 'reset') { store.clear(); unsaved = false; } if (m.e.k === 'shot') unsaved = true; hub.event(m.e); }
  else if (m.t === 'pic') store.pic(m.id, m.type, Buffer.from(m.full), Buffer.from(m.thumb)); else if (m.t === 'init') { store.init(m.e, m.conf, Buffer.from(m.buf)); hub.event({ k: 'init', e: m.e, mime: m.mime }); }
  else if (m.t === 'frag') { store.frag(m.e, Buffer.from(m.buf)); hub.event(m.e); const p = store.prune(hub.ses); if (p) hub.event(p); } else if (m.t === 'clock') hub.clock(m.now);
});
ipcMain.on('back', async e => { const a = here(e); if (!a) return; for (const p of pairs()) if (p.addr === a) held.add(p.hid); setSet({ role: '' }); first(); }); // 끊은 발표 PC에는 앱을 다시 켤 때까지 저절로 붙지 않는다

// 컨트롤러의 볼륨·미디어 키. 보는 화면이 켜 달라고 했고 이 창을 쓰는 동안만 받는다. 그 밖에는 윈도우와 다른 프로그램이 그대로 쓴다
const KEYS = { AudioVolumeUp: 'VolumeUp', AudioVolumeDown: 'VolumeDown', AudioVolumeMute: 'VolumeMute', MediaPlayPause: 'MediaPlayPause', MediaStop: 'MediaStop', MediaTrackNext: 'MediaNextTrack', MediaTrackPrevious: 'MediaPreviousTrack' }; for (let i = 13; i <= 24; i++) KEYS['F' + i] = 'F' + i;
let keys = [];
function grip() { globalShortcut.unregisterAll(); if (!win || win.isDestroyed() || !win.isFocused()) return; for (const k of keys) try { globalShortcut.register(KEYS[k], () => say('key', k)); } catch { } }
ipcMain.on('keys', (e, l) => { if (!win || e.sender !== win.webContents || e.senderFrame !== win.webContents.mainFrame) return; keys = l === 'all' ? Object.keys(KEYS) : Array.isArray(l) ? l.filter(k => Object.hasOwn(KEYS, k)) : []; grip(); });

// ── 출력 화면: 이 창이 없는 다른 모니터에만 띄운다. 포커스를 받지 않으므로 단축키와 컨트롤러는 계속 이 창으로 온다 ──
let outTo = null, outWin = null, mvT, nums = []; const web = (ch, f) => ipcMain.handle(ch, (e, ...a) => { if (!here(e)) throw new Error('no'); return f(...a); });
const homeDisplay = () => screen.getDisplayMatching(win.getBounds()), spot = d => [d.bounds.x, d.bounds.y, d.bounds.width, d.bounds.height].join();
const screens = () => { const h = homeDisplay().id, s = settings().out || {}, l = screen.getAllDisplays().sort((a, b) => a.bounds.x - b.bounds.x || a.bounds.y - b.bounds.y).map((d, i) => ({ id: String(d.id), n: i + 1, w: Math.round(d.bounds.width * d.scaleFactor), h: Math.round(d.bounds.height * d.scaleFactor), here: d.id === h, spot: spot(d) })), m = l.find(d => d.id === s.id) || l.find(d => d.spot === s.spot); return { on: !!s.on, list: l.map(({ spot, ...d }) => ({ ...d, saved: d.id === m?.id })), now: outWin && outTo ? String(outTo.id) : '' }; };
const outOff = () => { const w = outWin; outWin = null; outTo = null; if (w && !w.isDestroyed()) w.destroy(); };
function outCheck() { if (!win || win.isDestroyed() || !outWin || !outTo) return; if (homeDisplay().id === outTo.id) { outOff(); say('out', 'same'); } }
web('outScreens', screens); web('outUse', id => { const d = screen.getAllDisplays().find(d => String(d.id) === String(id)); if (!d || d.id === homeDisplay().id) return false; outOff(); outTo = d; setSet({ out: { on: true, id: String(d.id), spot: spot(d) } }); return true; }); web('outOff', forget => { outOff(); if (forget) setSet({ out: { ...settings().out, on: false } }); });
web('outShow', () => { for (const w of nums) if (!w.isDestroyed()) w.destroy(); nums = screens().list.map(s => { const b = screen.getAllDisplays().find(d => String(d.id) === s.id).bounds, w = new BrowserWindow({ x: b.x + Math.round(b.width / 2) - 130, y: b.y + Math.round(b.height / 2) - 130, width: 260, height: 260, frame: false, resizable: false, focusable: false, skipTaskbar: true, alwaysOnTop: true, show: false, backgroundColor: '#10233f', webPreferences: { sandbox: true } }); w.setAlwaysOnTop(true, 'screen-saver', 1); w.loadFile(path.join(UI, 'num.html'), { hash: String(s.n) }); w.once('ready-to-show', () => !w.isDestroyed() && w.showInactive()); setTimeout(() => !w.isDestroyed() && w.destroy(), 2500); return w; }); });
// 보는 화면의 설정(컨트롤러 맞추기, 효과 등)은 발표 PC의 주소가 바뀌어도 남게 이 PC에 둔다
ipcMain.on('prefs', e => { e.returnValue = here(e) ? settings().prefs || {} : {}; }); ipcMain.on('prefsSet', (e, o) => { if (!here(e) || !o || typeof o !== 'object') return; const p = {}; for (const [k, v] of Object.entries(o)) if (/^gbp-[a-z]{2,8}$/.test(k) && typeof v === 'string' && v.length < 2000) p[k] = v; setSet({ prefs: p }); });

app.whenReady().then(() => {
  screen.on('display-removed', (e, d) => { if (outTo && d.id === outTo.id) { outOff(); say('out', 'gone'); } else say('out', 'screens'); }); screen.on('display-added', () => say('out', 'screens'));
  screen.on('display-metrics-changed', (e, d) => { if (outWin && outTo && d.id === outTo.id) { outTo = d; outWin.setBounds(d.bounds); } outCheck(); });
  Store.sweep(app.getPath('temp'));
  try { for (const f of fs.readdirSync(app.getPath('temp'))) if (/^GoReplay-Setup-v[\d.]+-[a-f0-9]{8}\.exe$/.test(f)) fs.rmSync(path.join(app.getPath('temp'), f), { force: true }); } catch { } // 지난 업데이트 파일
  session.defaultSession.setPermissionRequestHandler((wc, p, cb) => cb(wc.getURL().startsWith('file:') ? p === 'media' || p === 'display-capture' : p === 'fullscreen'));
  session.defaultSession.setPermissionCheckHandler((wc, p) => p === 'fullscreen' || !!wc?.getURL().startsWith('file:')); open();
});
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('will-quit', () => { globalShortcut.unregisterAll(); ppt?.stop(); disc?.close(); hub?.close(); store?.remove(); });
module.exports = { get hub() { return hub; }, get store() { return store; }, get win() { return win; }, get keys() { return keys; }, get outWin() { return outWin; }, outCheck, get note() { return note; }, up, pairs, auto, settings, setSet, set sending(v) { sending = v; }, quit() { quitting = true; app.quit(); } };
