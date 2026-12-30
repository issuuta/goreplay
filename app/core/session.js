// 발표 한 번의 기록. 발표 PC와 보는 쪽이 같은 사건(event)을 받아 같은 모습을 만든다.
// 시각은 모두 발표 시작부터의 밀리초.
export class Session {
  constructor() { this.clear(); }
  clear() { this.state = 'wait'; this.pages = new Map(); this.visits = []; this.shots = new Map(); this.stills = []; this.frags = []; this.inits = {}; this.from = 0; }
  apply(e) {
    switch (e.k) {
      case 'reset': this.clear(); break;
      case 'state': this.state = e.s; break;
      case 'shot': this.shots.set(e.id, e); if (!this.pages.has(e.page)) this.pages.set(e.page, { id: e.page, key: e.key ?? null, no: e.no ?? this.pages.size + 1 }); if (e.drop) this.shots.delete(e.drop); break;
      case 'visit': { const v = this.visits.at(-1); if (v && v.t1 == null) v.t1 = e.t0; if (v?.snaps) v.snaps = v.snaps.filter(x => x.t < e.t0 - 500); this.visits.push({ id: e.id, page: e.page, t0: e.t0, t1: null, shot: e.shot, steps: [] }); break; }
      case 'step': { const v = this.visits.at(-1); if (v) { v.shot = e.shot; if (e.t != null) v.steps.push(e.t); } break; }
      case 'snap': { const v = this.visits.at(-1); if (v) (v.snaps ||= []).push({ t: e.t, n: e.n, shot: e.shot }); break; } // 한 장면에서 영상이 이어질 때 1분마다 남기는 표시
      case 'end': { const v = this.visits.at(-1); if (v && v.t1 == null) v.t1 = e.t; const s = this.stills.at(-1); if (s && s.t1 == null) s.t1 = e.t; break; }
      case 'still': { const s = this.stills.at(-1); if (s && s.t1 == null) s.t1 = e.t0; this.stills.push({ shot: e.shot, t0: e.t0, t1: null }); break; }
      case 'stillEnd': { const s = this.stills.at(-1); if (s && s.t1 == null) s.t1 = e.t1; break; }
      case 'init': this.inits[e.e] = e; break;
      case 'frag': this.frags.push(e); break;
      case 'prune': this.from = e.t; this.frags = this.frags.filter(f => f.t1 > e.t); this.stills = this.stills.filter(s => s.t1 == null || s.t1 > e.t); this.visits = this.visits.filter(v => v.t1 == null || v.t1 > e.t); for (const id of e.shots || []) this.shots.delete(id); break;
    }
  }
  dump() { // 늦게 들어온 사람에게 한꺼번에 보낼 사건들
    const o = [{ k: 'reset' }, ...[...this.shots.values()].map(({ drop, ...s }) => ({ ...s, no: this.pages.get(s.page)?.no })), ...Object.values(this.inits)];
    return { list: o, pages: [...this.pages.values()], visits: this.visits, stills: this.stills, frags: this.frags, from: this.from, state: this.state };
  }
  load(d) { d.list.forEach(e => this.apply(e)); this.pages = new Map(d.pages.map(p => [p.id, p])); this.visits = d.visits; this.stills = d.stills; this.frags = d.frags; this.from = d.from; this.state = d.state; }
  label(page) { const p = this.pages.get(page); return p ? p.key ?? p.no : ''; }
  // 목록의 칸: 영상이 길게 이어진 장면은 every분마다 6-1, 6-2로 나눈다. 녹화는 그대로 이어져 있고 보이는 칸만 나뉜다
  cells(every, folded) {
    const o = []; for (const v of this.visits) { const s = every && v.snaps ? v.snaps.filter(x => x.n % every === 0) : [], n = s.length + 1; if (n === 1 || folded?.has(v.id)) { o.push({ id: String(v.id), v, t0: v.t0, t1: v.t1, shot: v.shot, sub: 0, n }); continue; }
      const T = [v.t0, ...s.map(x => x.t)]; for (let i = 0; i < n; i++) { const t1 = i + 1 < n ? T[i + 1] : v.t1; if (t1 != null && t1 <= this.from) continue; o.push({ id: v.id + (i ? '_' + s[i - 1].n : ''), v, t0: T[i], t1, shot: i ? s[i - 1].shot : v.shot, sub: i + 1, n }); } } return o;
  }
  end() { const f = this.frags.at(-1), v = this.visits.at(-1); return Math.max(f ? f.t1 : 0, v ? v.t0 : 0); }
  visitAt(t) { let r = null; for (const v of this.visits) { if (v.t0 <= t) r = v; else break; } return r || this.visits[0] || null; }
  stillAt(t) { for (let i = this.stills.length - 1; i >= 0; i--) { const s = this.stills[i]; if (s.t0 <= t) return s.t1 == null || t < s.t1 ? s : null; } return null; }
  fragAt(t) { const f = this.frags; let a = 0, b = f.length - 1, r = -1; while (a <= b) { const m = (a + b) >> 1; if (f[m].t0 <= t) { r = m; a = m + 1; } else b = m - 1; } return r < 0 ? (f.length ? 0 : -1) : r; }
  hit(t, d) { // 화면이 실제로 바뀐 앞뒤 순간
    let i = this.fragAt(t); if (i < 0) return null;
    if (d > 0) { for (; i < this.frags.length; i++) for (const h of this.frags[i].hits) if (h > t + 1) return h; }
    else for (; i >= 0; i--) { const h = this.frags[i].hits; for (let j = h.length - 1; j >= 0; j--) if (h[j] < t - 2) return h[j]; }
    return null;
  }
}
