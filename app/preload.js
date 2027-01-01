const { contextBridge, ipcRenderer } = require('electron');
if (location.protocol === 'file:') {
  const api = {}; for (const k of ['info', 'set', 'host', 'net', 'newcode', 'sources', 'ppt', 'awake', 'size', 'keep', 'saveRec', 'savePdf', 'find', 'watch', 'home', 'kick', 'devs', 'forget', 'allow', 'leave', 'sending', 'pairs', 'unpair', 'auto', 'update', 'updateGo', 'solo', 'src', 'took']) api[k] = (...a) => ipcRenderer.invoke(k, ...a);
  api.feed = m => ipcRenderer.send('feed', m); api.on = (ch, f) => { if (['viewers', 'ppt', 'devs', 'join', 'up', 'hold', 'quiet', 'take', 'pkAuto', 'pkStop'].includes(ch)) ipcRenderer.on(ch, (_, ...a) => f(...a)); };
  contextBridge.exposeInMainWorld('gbp', api);
} else if (location.protocol === 'http:') { // 보는 화면에서는 처음으로 돌아가기, 자동 연결 알리기, 컨트롤러의 볼륨·미디어 키 받기만 된다. 비밀 값과 다른 발표 PC의 목록은 보이지 않는다
  contextBridge.exposeInMainWorld('gbpBack', () => ipcRenderer.send('back'));
  contextBridge.exposeInMainWorld('gbpApp', { name: decodeURIComponent((process.argv.find(a => a.startsWith('--gr-name=')) || '').slice(10)), joined: () => ipcRenderer.send('joined'), unjoin: () => ipcRenderer.send('unjoin'), lost: () => ipcRenderer.send('lost') });
  contextBridge.exposeInMainWorld('gbpOut', { screens: () => ipcRenderer.invoke('outScreens'), use: id => ipcRenderer.invoke('outUse', String(id)), off: f => ipcRenderer.invoke('outOff', !!f), show: () => ipcRenderer.invoke('outShow'), on: f => { ipcRenderer.removeAllListeners('out'); ipcRenderer.on('out', (_, w) => f(String(w))); } });
  if (ipcRenderer.sendSync('isSolo')) contextBridge.exposeInMainWorld('gbpSolo', { spot: () => ipcRenderer.invoke('soloSpot'), srcs: th => ipcRenderer.invoke('soloSrcs', !!th), take: id => ipcRenderer.invoke('soloTake', String(id)), autoSrc: v => ipcRenderer.invoke('soloAuto', !!v), stopSrc: () => ipcRenderer.invoke('soloStop'), pick: id => ipcRenderer.invoke('soloPick', String(id)), hot: k => ipcRenderer.invoke('soloHot', String(k)), host: () => ipcRenderer.invoke('soloHost'), show: m => ipcRenderer.invoke('soloShow', String(m)), on: f => { ipcRenderer.removeAllListeners('solo'); ipcRenderer.on('solo', (_, w) => f(String(w))); } });
  contextBridge.exposeInMainWorld('gbpPrefs', { got: ipcRenderer.sendSync('prefs'), set: o => ipcRenderer.send('prefsSet', o) });
  contextBridge.exposeInMainWorld('gbpKeys', { want: l => ipcRenderer.send('keys', l), on: f => { ipcRenderer.removeAllListeners('key'); ipcRenderer.on('key', (_, id) => f(String(id))); } });
}
