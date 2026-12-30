// 패널 가운데 노브. 방향과 배속만큼 바늘이 돌고 둘레의 결이 그 빠르기로 구른다. 멈추면 가운데로 돌아온다. 마우스로 끌어도 된다
import { el } from './kit.js';
const AT = [0, 24, 52, 92, 132], rot = (r, a) => [50 + r * Math.sin(a * Math.PI / 180), 50 - r * Math.cos(a * Math.PI / 180)].map(x => x.toFixed(2)).join(' ');
export const angle = x => Math.sign(x) * AT[x ? Math.min(4, Math.max(1, Math.round(Math.log2(Math.abs(x))) + 1)) : 0];
const speed = a => { const n = Math.abs(a); return n < 13 ? 0 : Math.sign(a) * (n < 38 ? 1 : n < 72 ? 2 : n < 112 ? 4 : 8); };
export class Dial {
  constructor(act) {
    this.box = el('div.dial.rest', { role: 'slider', 'aria-valuemin': -8, 'aria-valuemax': 8 }); let t = '', k = ''; for (const s of [-1, 1]) for (let i = 1; i < 5; i++) t += `<path class="tk" data-a="${s * AT[i]}" d="M${rot(44, s * AT[i])}L${rot(49, s * AT[i])}"/>`;
    for (let i = 0; i < 30; i++) k += `<path d="M${rot(30.500, i * 12)}L${rot(35, i * 12)}"${i % 10 ? '' : ' class="hi"'}/>`;
    this.box.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="dg1" x2="0" y2="1"><stop stop-color="#6c7780"/><stop offset=".5" stop-color="#3a434a"/><stop offset="1" stop-color="#1d2327"/></linearGradient><linearGradient id="dg2" x2="0" y2="1"><stop stop-color="#2a3137"/><stop offset="1" stop-color="#485159"/></linearGradient></defs>
      <path class="tr" d="M${rot(40, -132)}A40 40 0 1 1 ${rot(40, 132)}"/><path class="arc l" pathLength="132" d="M${rot(40, 0)}A40 40 0 0 0 ${rot(40, -132)}"/><path class="arc r" pathLength="132" d="M${rot(40, 0)}A40 40 0 0 1 ${rot(40, 132)}"/>${t}<path class="tk c" d="M50 6V1"/>
      <circle cx="50" cy="51.500" r="36" fill="#0008"/><circle cx="50" cy="50" r="35.500" fill="url(#dg1)"/><g class="knurl">${k}</g><circle cx="50" cy="50" r="28.500" fill="url(#dg2)" stroke="#0d1012" stroke-width="1"/><g class="ptr"><path d="M50 22.500V31"/></g></svg><b></b>`;
    this.txt = this.box.lastChild; this.knurl = this.box.querySelector('.knurl'); this.tks = [...this.box.querySelectorAll('[data-a]')]; this.a = 0; this.x = 0; this.w = 0; this.soft = matchMedia('(prefers-reduced-motion:reduce)').matches;
    let d = null; const b = this.box; b.addEventListener('pointerdown', e => { if (e.button || b.getAttribute('aria-disabled') === 'true') return; d = { x: e.clientX, y: e.clientY, m: 0 }; b.setPointerCapture(e.pointerId); });
    b.addEventListener('pointermove', e => { if (!d) return; const v = (e.clientX - d.x) * 1.2; if (Math.abs(v) > 5) d.m = 1; if (!d.m) return; this.drag = Math.max(-132, Math.min(132, v)); act.drag(speed(this.drag)); });
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, () => { if (!d) return; const m = d.m; d = null; this.drag = null; m ? act.drop() : act.press(); });
  }
  // a: 바늘 각도, x: 배속
  set(a, x) {
    if (this.drag != null) a = this.drag; x ||= 0; if (a === this.a && x === this.x) return; this.a = a; this.x = x; const b = this.box; b.classList.toggle('rest', !a); b.style.setProperty('--a', a.toFixed(1) + 'deg'); b.style.setProperty('--l', Math.max(0, -a)); b.style.setProperty('--r', Math.max(0, a));
    for (const t of this.tks) { const k = +t.dataset.a; t.classList.toggle('on', !!a && k * a > 0 && Math.abs(k) <= Math.abs(a) + .5); } this.txt.textContent = x ? Math.abs(x) + 'x' : ''; b.setAttribute('aria-valuenow', x); if (x && !this.run && !this.soft) this.spin();
  }
  spin() { this.run = true; let p = performance.now(); const f = n => { const d = Math.min(50, n - p); p = n; if (!this.x || !this.box.isConnected) { this.run = false; return; } this.w = (this.w + d / 1000 * Math.sign(this.x) * [40, 90, 170, 300][Math.round(Math.log2(Math.abs(this.x)))]) % 360; if (this.box.offsetParent) this.knurl.setAttribute('transform', `rotate(${this.w.toFixed(1)} 50 50)`); requestAnimationFrame(f); }; requestAnimationFrame(f); }
}
