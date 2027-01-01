// 창과 화면 고르기: 녹화하거나 보낼 것이 없을 때 큰 화면에 바로 나온다. 그림은 보이는 동안 새로 고친다
import { t } from './i18n.js'; import { el } from './kit.js'; import { toggle } from './sets.js';
export const SHOW = /^Presenting: |^(PowerPoint 슬라이드 쇼|PowerPoint Slide Show|슬라이드 쇼 -|Slide Show -)|(슬라이드 쇼|Slide Show) - PowerPoint$/i; // 파워포인트가 쇼 창에 붙이는 이름. 발표자 도구 창은 이름이 다르다
export class Picker {
  // list(그림): { screens: [{ id, name, n, here, img }], wins: [{ id, name, img }], cur, last: { screen, name }, auto }  take(고른 것)  auto(켜기)  again(닫기)
  constructor(o) {
    Object.assign(this, o); this.on = false; this.d = null; this.h = el('h2', {}); this.p = el('p.pks', {}); this.x = el('button.btn', { type: 'button', onclick: () => this.again?.() }); this.z = el('button.btn', { type: 'button', onclick: () => this.stop?.() }); this.grid = el('div.g', {}); this.line = el('div.ln', {}); this.end = el('div.pf', {}); this.err = el('p.err', { role: 'alert', hidden: true });
    this.box = el('div.pk', { hidden: true }, el('div.hd', {}, el('div', {}, this.h, this.p), this.z, this.x), this.err, this.grid, this.line, this.end); this.box.addEventListener('wheel', e => e.stopPropagation()); this.box.addEventListener('dblclick', e => e.stopPropagation());
  }
  show(on, live) { this.live = live; this.x.hidden = this.z.hidden = !live; if (on === this.on) return; this.on = on; this.box.hidden = !on; clearInterval(this.iv); if (on) { this.err.hidden = true; this.fill(); this.iv = setInterval(() => this.fill(), 2500); } }
  async fill() { if (!this.on) return; if (this.busy) { this.next = true; return; } this.busy = true; const d = await this.list(true).catch(() => null); this.busy = false; if (d) { this.d = d; this.paint(); } if (this.next) { this.next = false; this.fill(); } }
  async choose(s) { this.err.hidden = true; const ok = await this.take(s).catch(() => false); if (ok === false) { this.err.textContent = t('pickNo'); this.err.hidden = false; this.fill(); } }
  paint() {
    const { screens, wins, cur, last, auto } = this.d; this.h.textContent = this.title(); this.x.textContent = t('close'); this.p.textContent = this.sub?.() || ''; this.z.textContent = this.stopT(); const had = new Map([...this.grid.children].map(n => [n.dataset.id, n])), show = w => SHOW.test(w.name) ? 0 : 1, l = [...screens.map((s, i) => ({ ...s, cap: i ? '' : t('screens'), nm: t('scr', { n: s.n ?? i + 1 }), sub: s.here ? t('outHere1') : s.w ? `${s.w}×${s.h}` : '', old: !!last?.screen && last.screen === s.disp })), ...[...wins].sort((a, b) => show(a) - show(b)).map((w, i) => ({ ...w, cap: i ? '' : t('wins'), nm: w.name, sub: '', old: !!last?.name && last.name === w.name }))]; let at = null, mark = false;
    for (const s of l) { let n = had.get(s.id); if (!n) { n = el('div.c', {}, el('h3', {}), el('button', { type: 'button', onclick: () => this.choose(n._s) }, el('img', { alt: '' }), el('span', {}, el('b', {}), el('small', {})), el('i', {}))); n.dataset.id = s.id; } had.delete(s.id); n._s = s; const b = n.children[1], [im, sp, tg] = b.children;
      n.firstChild.textContent = s.cap; if (s.img && im.getAttribute('src') !== s.img) im.src = s.img; if (sp.firstChild.textContent !== s.nm) sp.firstChild.textContent = b.title = s.nm; sp.lastChild.textContent = s.sub; const now = s.id === cur, old = !cur && s.old && !mark; if (old) mark = true; b.classList.toggle('on', !!(now || old)); tg.textContent = now ? t('pkNow') : old ? t('pkOld') : ''; tg.hidden = !tg.textContent;
      const want = at ? at.nextSibling : this.grid.firstChild; if (want !== n) this.grid.insertBefore(n, want); at = n; }
    had.forEach(n => n.remove()); const f = document.activeElement?.dataset?.k === 'pkAuto', sw = toggle('pkAuto', t('pkAuto'), '', !!auto, async v => { await this.auto(v); this.fill(); }); this.line.replaceChildren(sw); if (f) sw.focus(); this.foot();
  }
  foot() { this.end.replaceChildren(...(this.footer?.() || [])); }
}
