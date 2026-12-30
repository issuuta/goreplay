// 쪽 넘김 알아내기. 작은 그림(W×H, RGB)만 보고 판단하므로 어떤 발표 프로그램이든 같은 방식으로 동작한다.
// 파워포인트가 알려 주는 쪽 번호(key)가 있으면 그것을 먼저 믿는다.
export const W = 128, H = 72, N = W * H;

const DIFF = 14;          // 한 점이 바뀌었다고 보는 색 차이
const QUIET = 220;        // 이만큼(ms) 조용하면 화면이 멈춘 것으로 본다
const SAME = 0.0012;      // 이보다 적게 바뀌면 같은 화면
const KEEP = 0.62;        // 앞 화면의 글과 그림이 이만큼 남아 있으면 같은 페이지에서 내용이 더해진 것
const KEY_WAIT = 350;     // 쪽 번호가 늦게 올 수 있어 기다리는 시간
const C = 8, CX = W / C, CY = H / C, CN = CX * CY; // 움직임은 8×8점 칸마다 잰다
const HOT = 900;          // 이만큼(ms) 계속 움직인 칸은 영상이나 되풀이되는 움직임으로 본다
const JUMP = 0.1;         // 조용하던 칸이 한꺼번에 이만큼 바뀌면 넘어간 것으로 의심한다
const FEW = 0.12;         // 비교할 수 있는 조용한 곳이 이보다 적으면 큰 색 배치로만 판단한다
const FARJ = 0.22, EARLY = 1500, FARO = 0.3; // 비교할 곳이 적을 때: 새 페이지로 보는 색 배치 차이, 기다리는 시간(ms), 옛 페이지로 보는 한계
const MAX_SHOTS = 12;     // 한 페이지에 남기는 단계 수

const far = (a, b, i) => { // i: 점 번호
  const k = i * 3;
  return Math.abs(a[k] - b[k]) > DIFF || Math.abs(a[k + 1] - b[k + 1]) > DIFF || Math.abs(a[k + 2] - b[k + 2]) > DIFF;
};

export function rgbaToSig(d) {
  const s = new Uint8Array(N * 3);
  for (let i = 0, j = 0; j < s.length; i += 4) { s[j++] = d[i]; s[j++] = d[i + 1]; s[j++] = d[i + 2]; }
  return s;
}

export function edges(s) { // 글자와 그림의 윤곽
  const e = new Uint8Array(N); let n = 0;
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const i = y * W + x, k = i * 3, r = k + 3, d = k + W * 3;
    let m = 0;
    for (let c = 0; c < 3; c++) m = Math.max(m, Math.abs(s[k + c] - s[r + c]), Math.abs(s[k + c] - s[d + c]));
    if (m > 18) { e[i] = 1; n++; }
  }
  return { e, n };
}

export function isBlank(s, ed) { // 검은 화면, 흰 화면, "쇼가 끝났습니다"처럼 거의 빈 화면
  if (ed.n > 70) return false;
  let same = 0; const a = s[0], b = s[1], c = s[2];
  for (let k = 0; k < s.length; k += 3) if (Math.abs(s[k] - a) + Math.abs(s[k + 1] - b) + Math.abs(s[k + 2] - c) < 12) same++;
  if (same / N < 0.97) return false;
  const dark = a + b + c < 36, white = a + b + c > 740;
  return ed.n < 6 || ((dark || white) && ed.n <= 70 && dark);
}

const cellOf = i => ((i / W / C) | 0) * CX + ((i % W / C) | 0);

function means(s) { const m = new Float32Array(CN * 3); for (let i = 0; i < N; i++) { const c = cellOf(i) * 3, k = i * 3; m[c] += s[k]; m[c + 1] += s[k + 1]; m[c + 2] += s[k + 2]; } for (let i = 0; i < m.length; i++) m[i] /= C * C; return m; }

export class Detector {
  // emit({type:'shot', page, i, isNew, key, since, t}) 지금 화면을 page의 새 단계(i)로 저장. since: 바뀌기 시작한 때, t: 멈춘 때
  // emit({type:'go', page, i, since, t})  이미 저장한 page의 i번째 그림으로 돌아감
  // emit({type:'motion', on})             움직임이 시작되거나 멈춤
  constructor(emit) { this.emit = emit; this.reset(); }
  reset() {
    this.pages = []; this.cur = null; this.next = 1; this.prev = null; this.key = null; this.keyed = false; this.t = this.frameT = this.anyMove = 0; this.old = [];
    this.heat = new Float32Array(CN); this.drift = new Float32Array(CN); this.last = new Float32Array(CN).fill(-1e9); this.mean = new Float32Array(CN * 3);
    this.lastMove = this.moveAt = this.jumpAt = this.jumpLast = 0; this.moving = false; this.dirty = false; this.rested = true; this.busyFrom = 0; this.busyDone = false; this.calmFrom = 0; this.madeAt = this.madeJump = -1e9;
  }
  removePage(id) { this.pages = this.pages.filter(p => p.id !== id); if (this.cur?.id === id) this.cur = null; }
  setKey(t, key) { // 파워포인트가 알려 준 쪽 번호. null이면 모름
    this.keyed = key != null; if (key !== this.key) { this.key = key; this.dirty = true; this.moveAt = this.moving ? Math.min(this.moveAt, t) : t; this.lastMove = Math.max(this.lastMove, t); }
  }

  // 새 그림을 넣기 전에 부른다. 갑자기 넘어가면, 아직 남기지 못한 지나간 페이지를 먼저 남긴다
  peek(t, s) {
    if (!this.prev) return; const j = this._jump(t, s); if (j < JUMP) return;
    if (this.dirty && t - this.jumpLast > 450 && t - this.moveAt > 450 && t - this.jumpAt > 900) { this.dirty = false; this._settle(t, true); this.rested = true; }
    if (t - this.jumpLast > 300 && (this.rested || t - this.jumpAt > 900)) { this.jumpAt = t; this.rested = false; } this.jumpLast = t; if (j > .3) for (let c = 0; c < CN; c++) { this.heat[c] = Math.min(this.heat[c], 200); this.drift[c] = 0; }
  }
  _jump(t, s) { const cell = new Uint8Array(CN); for (let i = 0; i < N; i++) if (far(this.prev, s, i)) cell[cellOf(i)] = 1; let n = 0;
    const a = means(this.prev), b = means(s); for (let k = 0; k < a.length; k += 3) if (Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]) > 60) n++; if (n / CN > .4) return n / CN; n = 0; // 색 배치가 한꺼번에 바뀜
    for (let c = 0; c < CN; c++) if (cell[c] && t - this.last[c] > 500 && this.heat[c] < 500) n++; return n / CN; }

  frame(t, s) {
    const dt = Math.min(400, Math.max(1, t - this.frameT)), gone = Math.max(0, t - this.t); this.t = this.frameT = t; // tick이 사이에 돌아도 그림 사이의 시간으로 잰다
    if (!this.prev) { this.prev = s; this.lastMove = this.moveAt = this.jumpAt = this.jumpLast = t; this.dirty = true; this._motion(true); this._means(s, 1); return; }
    const f = Math.exp(-gone / 2000), cell = new Uint8Array(CN), slow = new Uint8Array(CN); let calm = 0, all = 0;
    for (let i = 0; i < N; i++) if (far(this.prev, s, i)) { all++; const c = cellOf(i); if (cell[c] < 255) cell[c]++; }
    while (this.old.length && t - this.old[0].t > 700) this.old.shift(); const o = this.old[0]; if (o && t - o.t > 350) for (let i = 0; i < N; i++) if (far(o.s, s, i)) slow[cellOf(i)] = 1;
    if (!this.old.length || t - this.old.at(-1).t > 120) this.old.push({ t, s });
    for (let c = 0; c < CN; c++) { this.heat[c] = this.heat[c] * f + (cell[c] ? dt : 0); this.drift[c] = slow[c] && t - this.jumpLast > 700 ? this.drift[c] + dt : 0; if (cell[c]) this.last[c] = t; if (this.heat[c] < HOT && this.drift[c] < HOT) calm += cell[c]; }
    if (all > 3) this.anyMove = t;
    this.prev = s; this._means(s, t - this.jumpLast < 250 ? 1 : 1 - Math.exp(-dt / 700));
    if (calm > 3) { if (!this.moving && !this.dirty) this.moveAt = t; this.lastMove = t; this.dirty = true; this._motion(true); }
    this.tick(t); return all / N;
  }
  _means(s, a) { const m = means(s); for (let i = 0; i < m.length; i++) this.mean[i] += (m[i] - this.mean[i]) * a; }
  _busy(t) { let n = 0; for (let c = 0; c < CN; c++) if (this.heat[c] > 600 || this.drift[c] > HOT || t - this.last[c] < 400) n++; return n / CN; }

  tick(t) { // 그림이 새로 오지 않아도 불러 준다
    const dt = t - this.t; if (dt > 0) { this.t = t; const f = Math.exp(-dt / 2000); for (let c = 0; c < CN; c++) this.heat[c] *= f; }
    if (!this.prev) return; const busy = this._busy(t);
    if (busy > .5) { this.busyFrom ||= t; this.calmFrom = 0; } else { this.busyFrom = 0; this.calmFrom ||= t; if (t - this.calmFrom > 1000) this.busyDone = false; }
    if (this.busyFrom && !this.busyDone && t - this.busyFrom > 1500 && t - this.anyMove < 150) { this.busyDone = true; this.dirty = false; this._wild(t); return; } // 화면 가득 영상: 시작할 때 한 번만
    if (!this.dirty) return; const quiet = t - this.lastMove >= QUIET;
    if (quiet) { this._motion(false); this.rested = true; }
    if (this.keyed && t - this.lastMove < KEY_WAIT) return;
    // 멈췄거나, 넘어간 지 조금 지났는데 일부만 계속 움직이면 판단한다
    if (quiet || (t - this.jumpLast > 700 && t - this.moveAt > 700 && busy < .5 && t - this.madeAt > 1200)) { this.dirty = false; this._settle(t); }
  }
  _motion(on) { if (on !== this.moving) { this.moving = on; this.emit({ type: 'motion', on }); } }

  _mask(t) { // 움직이는 곳. 영상처럼 한 덩어리면 그 네모를 통째로 뺀다
    const on = new Uint8Array(CN); for (let c = 0; c < CN; c++) if (this.heat[c] > 600 || this.drift[c] > HOT || t - this.last[c] < 600 && this.lastMove !== this.last[c] && t - this.lastMove < QUIET || t - this.last[c] < QUIET) on[c] = 1;
    const fat = new Uint8Array(CN); for (let c = 0; c < CN; c++) if (on[c]) { const x = c % CX, y = (c / CX) | 0; for (let b = Math.max(0, y - 1); b <= Math.min(CY - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(CX - 1, x + 1); a++) fat[b * CX + a] = 1; }
    const seen = new Uint8Array(CN), out = fat.slice(); for (let c = 0; c < CN; c++) if (fat[c] && !seen[c]) {
      const q = [c]; seen[c] = 1; let x0 = CX, x1 = 0, y0 = CY, y1 = 0; for (let i = 0; i < q.length; i++) { const x = q[i] % CX, y = (q[i] / CX) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) { const d = b * CX + a; if (a >= 0 && a < CX && b >= 0 && b < CY && fat[d] && !seen[d]) { seen[d] = 1; q.push(d); } } }
      if (q.length / ((x1 - x0 + 1) * (y1 - y0 + 1)) > .5) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out[y * CX + x] = 1;
    }
    const m = new Uint8Array(N); for (let i = 0; i < N; i++) m[i] = out[cellOf(i)]; return m;
  }
  _diff(shot, s, mask) { // 움직이는 곳을 뺀 바뀐 비율, 앞 화면 윤곽이 남은 비율
    let ch = 0, seen = 0, ed = 0, kept = 0;
    for (let i = 0; i < N; i++) { if (mask[i] || shot.mask[i]) continue; seen++; const c = far(shot.sig, s, i); if (c) ch++; if (shot.edge.e[i]) { ed++; if (!c) kept++; } }
    return { r: seen ? ch / seen : 1, seen: seen / N, kept: ed ? kept / ed : 0, ed };
  }
  _far(shot) { let n = 0; for (let c = 0; c < CN; c++) { const k = c * 3; if (Math.abs(shot.mean[k] - this.mean[k]) + Math.abs(shot.mean[k + 1] - this.mean[k + 1]) + Math.abs(shot.mean[k + 2] - this.mean[k + 2]) > 60) n++; } return n / CN; } // 큰 색 배치가 다른 정도
  _shot(t, mask) { const s = this.prev; return { sig: s, edge: edges(s), mask, mean: this.mean.slice() }; }

  _wild(t) {
    if (this.keyed) return; const shot = this._shot(t, new Uint8Array(N).fill(1)), last = this.cur?.shots.at(-1); if (isBlank(shot.sig, shot.edge) || (last && this._far(last) < .4)) return;
    for (const p of this.pages) if (p.shots.some((q, i) => this._far(q) < .25)) return this._go(p, 0); this._newPage(shot, null);
  }
  _settle(t, peek) {
    const s = this.prev, mask = this._mask(t), shot = this._shot(t, mask); if (isBlank(s, shot.edge)) return;
    if (this.keyed && this.key != null) {
      const p = this.pages.find(p => p.key === this.key); if (!p) return this._newPage(shot, this.key);
      const i = p.shots.findIndex(q => { const d = this._diff(q, s, mask); return d.r < SAME || d.seen < FEW; }); if (i >= 0) return this._go(p, i); return this._add(p, shot);
    }
    const c = this.cur, last = c?.shots.at(-1), d = last && this._diff(last, s, mask);
    if (d && d.seen < FEW && this.jumpAt > this.madeJump && t - this.jumpAt < 3500 && !peek && !(t - this.jumpAt > EARLY && this._far(last) > FARJ + .05)) { this.dirty = true; return; } // 아직 비교할 곳이 없다. 조금 뒤에 다시 본다
    if (d && (d.r < SAME || (d.seen < FEW && this._far(last) < (this.jumpAt > this.madeJump ? FARJ : .4)))) return this._go(c, c.shots.length - 1);
    let best = null, br = 1, bi = 0; for (const p of this.pages) p.shots.forEach((q, i) => { const e = this._diff(q, s, mask); if (e.seen >= FEW && e.r < SAME * 2 && e.r < br && (e.seen > .35 || this._far(q) < FARO)) { br = e.r; best = p; bi = i; } });
    if (best) return this._go(best, bi);
    if (d && d.seen >= FEW && d.ed > 12 && d.kept >= KEEP && !(d.seen < .3 && this.jumpAt > this.madeJump && this._far(last) > .25)) return this._add(c, shot);
    // 한 번 넘기면 페이지는 하나만 만든다. 넘긴 뒤의 움직임은 같은 페이지의 단계다
    if (c && this.jumpAt <= this.madeJump && !(d.seen > .5 && d.kept < .35 && d.ed > 12)) return this._add(c, shot);
    this._newPage(shot, null);
  }
  _out(type, p, i, more) { this.cur = p; const since = this.jumpAt > this.moveAt ? this.jumpAt : this.moveAt; this.emit({ type, page: p.id, i, key: p.key, since, t: this.lastMove, ...more }); }
  _go(p, i) { this.madeJump = this.jumpAt; this._out('go', p, i); }
  _add(p, shot) {
    p.shots.push(shot); let drop = -1; if (p.shots.length > MAX_SHOTS) { drop = MAX_SHOTS >> 1; p.shots.splice(drop, 1); }
    this._out('shot', p, p.shots.length - 1, { isNew: false, drop });
  }
  _newPage(shot, key) { const p = { id: this.next++, key, shots: [shot] }; this.pages.push(p); this.madeAt = this.t; this.madeJump = this.jumpAt; this._out('shot', p, 0, { isNew: true, drop: -1 }); }
}
