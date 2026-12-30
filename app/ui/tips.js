// 단축키 보이기: Alt를 누르고 있는 동안, 또는 단축키 단추를 켜 두면 단추마다 단축키가 겹쳐 보인다. 단추 자리는 움직이지 않는다
import { t } from './i18n.js'; import { act } from './sets.js';
let held = false, on = false, btns = new Set();
const show = () => { document.documentElement.classList.toggle('keys', held || on); for (const b of btns) b.isConnected ? b.setAttribute('aria-pressed', on) : btns.delete(b); };
const hold = v => { if (held !== v) { held = v; show(); } };
export function tipBtn(cls = '.sm') { const b = act('keys', t('keys'), e => { on = !on; show(); if (e?.detail) b.blur(); }, cls, 'Alt'); b.title = t('h_keys'); b.setAttribute('aria-pressed', on); btns.add(b); return b; }
// Alt를 방향키와 함께 쓰면(4배) 숨기고, 다른 창으로 넘어가면 남지 않게 한다
window.addEventListener('keydown', e => { if (e.key === 'Alt') { e.preventDefault(); if (!e.repeat) hold(!e.ctrlKey && !e.metaKey && !e.shiftKey); } else hold(false); }, true);
window.addEventListener('keyup', e => { if (e.key === 'Alt') e.preventDefault(); if (e.key === 'Alt' || !e.altKey) hold(false); }, true);
window.addEventListener('blur', () => hold(false)); document.addEventListener('visibilitychange', () => hold(false)); window.addEventListener('pointermove', e => { if (held && !e.altKey) hold(false); });
