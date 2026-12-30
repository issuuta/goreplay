// 손에 쥐는 컨트롤러(볼륨 노브, 단추 세 개짜리 미디어 키보드)를 기능에 잇는다.
// 노브는 손을 뗐다는 신호가 없으므로 한 칸 한 칸을 받아 세기로 쌓는다(쌓기는 viewer.js). 앱에서는 본체가 볼륨·미디어 키를 이 창을 쓰는 동안만 받아 넘긴다.
import { t } from './i18n.js'; import { el, tip } from './kit.js'; import { step } from './sets.js';
const DEF = { stop: 'MediaStop', pause: 'MediaPlayPause', play: 'MediaPlayPause', back: 'AudioVolumeDown', fwd: 'AudioVolumeUp', press: 'AudioVolumeMute' }, ROWS = Object.keys(DEF);
const SPLIT = { MediaPlay: 'play', MediaPause: 'pause', BracketLeft: 'pause', BracketRight: 'play' }; // 재생과 일시정지를 따로 보내는 장치. 대괄호는 QLab의 일시정지와 다시 재생
const idOf = e => { const c = e.code || e.key; if (!c || /^(Control|Shift|Alt|Meta|OS)/.test(c)) return ''; return (e.ctrlKey ? 'Ctrl+' : '') + (e.altKey ? 'Alt+' : '') + (e.metaKey ? 'Win+' : '') + (e.shiftKey ? 'Shift+' : '') + c; };
export class Knob {
  constructor(root, act) {
    this.root = root; this.act = act; this.app = !!window.gbpKeys; this.on = false; this.map = { ...DEF }; this.gap = 2; this.step = 4; this.ear = null;
    try { const s = JSON.parse(localStorage.getItem('gbp-knob') || '{}'); this.on = !!s.on; if (s.gap >= 1 && s.gap <= 6) this.gap = s.gap; if (s.step >= 2 && s.step <= 10) this.step = s.step; for (const k of ROWS) if (typeof s.map?.[k] === 'string') this.map[k] = s.map[k]; } catch { }
    if (this.app) window.gbpKeys.on(id => this.take(id)); this.tell();
  }
  save() { try { localStorage.setItem('gbp-knob', JSON.stringify({ on: this.on, map: this.map, gap: this.gap, step: this.step })); } catch { } this.tell(); }
  tell() { if (this.app) window.gbpKeys.want(this.dlg ? 'all' : this.on ? [...new Set(Object.values(this.map))] : []); }
  set(on) { this.on = on; this.save(); }
  what(id) { const l = ROWS.filter(k => this.map[k] === id); return l.includes('pause') && l.includes('play') ? 'flip' : l[0] || SPLIT[id] || ''; } // 한 키가 둘을 맡으면 번갈아
  key(e) { const id = idOf(e); if (!id) return false; if (this.dlg) { if (id === 'Tab' || (!this.ear && /^(Enter|Space|Escape)$/.test(id) && !this.what(id))) { if (id === 'Escape') { e.preventDefault(); this.shut(); } return true; } e.preventDefault(); if (id === 'Escape' && !this.ear) this.shut(); else this.take(id, e.repeat); return true; } if (!this.on || !this.what(id)) return false; e.preventDefault(); this.take(id, e.repeat); return true; }
  take(id, again) {
    if (this.dlg) { if (this.ear) { if (again || (this.seq && id === this.last && this.ear !== 'play')) return; this.last = id; this.map[this.ear] = id; this.on = true; const i = ROWS.indexOf(this.ear); this.ear = this.seq ? ROWS[i + 1] || null : null; this.save(); this.act.change(); } else { const w = this.what(id); this.lit = w === 'flip' ? ['pause', 'play'] : [w]; clearTimeout(this.lt); this.lt = setTimeout(() => { this.lit = []; this.draw(); }, 500); } return this.draw(); }
    if (!this.on) return; const w = this.what(id); if (w === 'back' || w === 'fwd') this.act.turn(w === 'fwd' ? 1 : -1); else if (w && !again) this.act.press(w);
  }
  learn() { if (this.dlg) return; this.dlg = el('div.dlg', { onclick: e => e.target === this.dlg && this.shut() }); this.root.append(this.dlg); this.lit = []; this.ear = null; this.seq = false; this.tell(); this.draw(); this.dlg.querySelector('button')?.focus(); }
  shut() { this.dlg?.remove(); this.dlg = null; this.ear = null; this.tell(); }
  label() { if (this.dlg) this.draw(); }
  draw() { if (!this.dlg) return;
    const b = (x, f, c = '') => el('button.btn' + c, { type: 'button', onclick: e => { e.currentTarget.blur(); f(); this.draw(); } }, x);
    this.dlg.replaceChildren(el('div.knobs', { role: 'dialog' }, el('h2', {}, t('knobT')), el('p', { role: 'status' }, this.ear ? t('knobAsk', { n: t('kn_' + this.ear) }) : t('knobS')),
      el('div.krows', {}, ...ROWS.map(k => { const r = el('button.krow', { type: 'button', onclick: () => { this.seq = false; this.ear = this.ear === k ? null : k; r.blur(); this.draw(); } }, el('b', {}, t('kn_' + k)), el('kbd', {}, this.ear === k ? t('knobWait') : nice(this.map[k]))); r.classList.toggle('ear', this.ear === k); r.classList.toggle('lit', this.lit.includes(k)); return r; })),
      el('div.krows.kset', {}, step('gap', t('knGap'), t('knGapS'), this.gap, 1, 6, v => { this.gap = v; this.save(); this.draw(); }), step('step', t('knStep'), t('knStepS'), this.step, 2, 10, v => { this.step = v; this.save(); this.draw(); })),
      el('div.kend', {}, b(t('knobSeq'), () => { this.seq = true; this.last = ''; this.ear = ROWS[0]; }, '.lead'), b(t('knobDef'), () => { this.map = { ...DEF }; this.gap = 2; this.step = 4; this.ear = null; this.save(); }), el('div.fill', {}), el('button.btn', { type: 'button', onclick: () => this.shut() }, t('close'), tip('Esc'))), this.app ? '' : el('small', {}, t('knobWeb'))));
  }
}
const nice = id => id.split('+').map(k => { const n = t('key_' + k); return n !== 'key_' + k ? n : k.replace(/^(Key|Digit)/, '').replace('Bracket', '').replace('Left', '[').replace('Right', ']').replace('Arrow[', '←').replace('Arrow]', '→').replace('ArrowUp', '↑').replace('ArrowDown', '↓'); }).join(' + ');
