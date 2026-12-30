// 보는 쪽 연결: 끊기면 스스로 다시 잇는다.
export class Link {
  constructor() { this.fs = []; this.pics = new Map(); this.offs = []; this.off = null; this.dead = false; this.miss = 0; }
  on(f) { this.fs.push(f); } emit(e) { this.fs.forEach(f => f(e)); }
  open() {
    const ws = this.ws = new WebSocket(`ws://${location.host}/live`); ws.binaryType = 'arraybuffer'; let iv;
    ws.onopen = () => { this.offs = []; this.miss = 0; const ping = () => this.send({ t: 'ping', c: performance.now() }); ping(); setTimeout(ping, 200); setTimeout(ping, 500); iv = setInterval(ping, 5000); };
    ws.onmessage = ({ data: d }) => {
      if (typeof d !== 'string') { const v = new DataView(d), at = v.getFloat64(5); return this.emit({ t: 'frame', seq: v.getUint32(1), at, still: !!(v.getUint8(0) & 16), type: (v.getUint8(0) & 15) === 2 ? 'image/png' : 'image/jpeg', buf: d.slice(13), recv: performance.now(), off: this.off }); }
      const m = JSON.parse(d); if (m.t === 'pong') { const n = performance.now(); this.offs.push([n - m.c, m.s - (m.c + n) / 2]); if (this.offs.length > 12) this.offs.shift(); this.off = this.offs.reduce((a, b) => b[0] < a[0] ? b : a)[1]; return; }
      if (m.t === 'dump') { this.pics.clear(); this.emit({ t: 'up' }); this.emit(m); this.emit({ t: 'clock', now: m.now }); } else { if (m.t === 'ev' && m.e.k === 'reset') this.pics.clear(); this.emit(m); }
    };
    ws.onclose = async e => { clearInterval(iv); if (this.dead) return; this.emit({ t: 'down' }); if (e.code === 4001 || e.code === 4002) return this.emit({ t: 'denied', why: e.code === 4002 ? 'kick' : 'code' }); setTimeout(async () => { const h = await fetch('hello').then(r => r.json()).catch(() => null); if (h && !h.in) return this.emit({ t: 'denied', why: h.held ? 'kick' : 'again' }); if (!h && ++this.miss % 6 === 5) this.emit({ t: 'lost' }); this.open(); }, 900); };
  }
  send(o) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(o)); }
  now() { return this.off == null ? null : performance.now() + this.off; }
  pic(id, k) { const key = k + id; let p = this.pics.get(key); if (!p) { p = fetch(`${k}/${id}`).then(r => r.ok ? r.blob() : null).then(b => { if (!b) this.pics.delete(key); return b && URL.createObjectURL(b); }); p.catch(() => this.pics.delete(key)); this.pics.set(key, p); if (k === 'full') { const l = [...this.pics.keys()].filter(x => x.startsWith('full')); if (l.length > 24) { const o = this.pics.get(l[0]); this.pics.delete(l[0]); o.then(u => u && URL.revokeObjectURL(u)).catch(() => { }); } } } return p; }
  async frags(a, b) { const r = await fetch(`frags/${a}-${b}`); return r.ok ? r.arrayBuffer() : null; } async init(e) { return (await fetch('init/' + e)).arrayBuffer(); }
}
