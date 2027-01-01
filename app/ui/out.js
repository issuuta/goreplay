// 출력 화면: 다른 모니터에 단추 없는 화면만 띄운다. 새로 받지 않고 이 화면의 그림을 그대로 옮겨 그리므로 조작과 어긋나지 않는다
import { el } from './kit.js';
export class Out {
  // src(): 지금 보이는 그림 { node, w, h, key }. change(): 켜지거나 꺼졌을 때
  constructor(o) { Object.assign(this, o); this.w = null; this.n = ''; this.down = new Set(); window.addEventListener('pagehide', () => this.close()); }
  get on() { return !!this.w && !this.w.closed; }
  open(name = '') {
    this.close(true); const w = window.open('about:blank', 'gr-out', window.gbpOut ? '' : `popup,width=${Math.round(screen.availWidth * .5)},height=${Math.round(screen.availWidth * .28)}`); if (!w) return false; this.w = w; this.n = name;
    const d = w.document; d.title = 'GoReplay'; const css = d.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('style.css', location.href).href; d.head.append(css); d.documentElement.style.cssText = d.body.style.cssText = 'height:100%;margin:0;background:#000;overflow:hidden;cursor:none';
    this.cv = el('canvas.pic', { width: 16, height: 9 }); this.g = this.cv.getContext('2d', { alpha: false }); this.tag = el('div.tag', { hidden: true }); this.film = el('div.film', {}, this.cv, this.tag); this.osd = el('div.osd', {}); this.box = el('div.gbp.viewer.fs.out', {}, el('div.stage', {}, this.film, this.osd)); this.box.style.height = '100%'; d.body.append(this.box); this.key = this.ok = null;
    for (const k of ['keydown', 'keyup']) w.addEventListener(k, e => { if (k === 'keydown') this.down.add(e.code); else this.down.delete(e.code); if (d.fullscreenElement && e.key === 'Escape') return; e.preventDefault(); window.dispatchEvent(new KeyboardEvent(k, { key: e.key, code: e.code, repeat: e.repeat, ctrlKey: e.ctrlKey, altKey: e.altKey, shiftKey: e.shiftKey, metaKey: e.metaKey, bubbles: true, cancelable: true })); if (k === 'keyup' && !this.down.size) this.up?.(); }); this.down.clear(); if (this.wheel) w.addEventListener('wheel', e => { e.preventDefault(); this.wheel(e); }, { passive: false });
    w.addEventListener('blur', () => { this.down.clear(); window.dispatchEvent(new Event('blur')); this.up?.(); }); if (!window.gbpOut) w.addEventListener('dblclick', () => d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen().catch(() => { }));
    w.addEventListener('pagehide', () => { if (this.w === w) { this.w = null; this.change(); } }); const run = () => { if (this.w !== w || w.closed) return; this.draw(); w.requestAnimationFrame(run); }; w.requestAnimationFrame(run); this.change(); return true;
  }
  draw() {
    const s = this.src(), m = this.look(); if (s && s.key !== this.key && s.w && s.h) { if (this.cv.width !== s.w || this.cv.height !== s.h) { this.cv.width = s.w; this.cv.height = s.h; this.film.style.setProperty('--ar', s.w / s.h); } this.g.drawImage(s.node, 0, 0, s.w, s.h); this.key = s.key; this.count = (this.count || 0) + 1; }
    if (m.id !== this.ok) { this.ok = m.id; this.box.dataset.state = m.fx ? m.state : ''; this.box.classList.toggle('fx', m.fx); this.osd.className = 'osd' + (m.osd ? ' on' : ''); if (m.osd) this.osd.innerHTML = m.osd; this.tag.hidden = !m.tag; this.tag.classList.toggle('run', !!m.run); if (m.tag) this.tag.innerHTML = m.tag; }
  }
  close(quiet) { const w = this.w; this.w = null; if (w && !w.closed) w.close(); if (w && !quiet) this.change(); }
}
