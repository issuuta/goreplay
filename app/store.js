// 녹화와 페이지 그림 보관. 임시 폴더에 두고 앱이 꺼지면 지운다.
const fs = require('fs'), path = require('path'); const CHUNK = 32 * 1024 * 1024;
class Store {
  constructor(dir) { this.dir = dir; this.keep = 0; this.clear(); }
  static sweep(tmp) { for (const n of fs.readdirSync(tmp)) { const m = /^(?:goreplay|govar)-(\d+)$/.exec(n); if (!m || +m[1] === process.pid) continue; try { process.kill(+m[1], 0); } catch (e) { if (e.code === 'ESRCH') fs.rmSync(path.join(tmp, n), { recursive: true, force: true }); } } } // 갑자기 꺼졌을 때 남은 것
  clear() { this.remove(); fs.mkdirSync(this.dir, { recursive: true, mode: 0o700 }); this.pics = new Map(); this.inits = new Map(); this.idx = []; this.bytes = 0; this.files = []; this.fd = null; this.next = 0; }
  remove() { if (this.fd != null) try { fs.closeSync(this.fd); } catch { } this.fd = null; fs.rmSync(this.dir, { recursive: true, force: true }); }
  pic(id, type, full, thumb) { this.pics.set(id, { type, full, thumb }); this.bytes += full.length + thumb.length; const w = this.wait?.get(id); if (w) { this.wait.delete(id); w.forEach(f => f()); } }
  ready(id) { if (this.pics.has(id)) return Promise.resolve(); this.wait ||= new Map(); return new Promise(r => { const l = this.wait.get(id) || []; l.push(r); this.wait.set(id, l); setTimeout(r, 3000); }); } // 방금 만든 그림은 곧 도착한다
  init(e, conf, buf) { this.inits.set(e, { conf, buf }); }
  frag(m, buf) {
    if (this.fd == null || this.files.at(-1).len > CHUNK) { if (this.fd != null) fs.closeSync(this.fd); const f = { path: path.join(this.dir, `r${this.next++}`), len: 0 }; this.fd = fs.openSync(f.path, 'w+'); this.files.push(f); }
    const f = this.files.at(-1); fs.writeSync(this.fd, buf, 0, buf.length, f.len); this.idx.push({ n: m.n, e: m.e, t0: m.t0, t1: m.t1, key: m.key, file: f, off: f.len, len: buf.length }); f.len += buf.length; this.bytes += buf.length;
  }
  length() { return this.idx.length ? this.idx.at(-1).t1 - this.idx[0].t0 : 0; }
  read(a, b) { const l = this.idx.filter(x => x.n >= a && x.n <= b); return Buffer.concat(l.map(x => { const o = Buffer.alloc(x.len), fd = fs.openSync(x.file.path, 'r'); try { fs.readSync(fd, o, 0, x.len, x.off); } finally { fs.closeSync(fd); } return o; })); }
  prune(ses) { // 보관 시간이 지난 녹화는 지운다. 다시 볼 수 있게 열쇠 장면부터 남긴다
    if (!this.keep || !this.idx.length) return null; const lim = this.idx.at(-1).t1 - this.keep; if (this.idx[0].t1 > lim - 5000) return null; let i = this.idx.findIndex(x => x.t1 > lim); while (i > 0 && !this.idx[i].key) i--; if (i < 1) return null;
    const cut = this.idx[i].t0, old = this.idx.splice(0, i); for (const x of old) this.bytes -= x.len; const live = new Set(this.idx.map(x => x.file)); this.files = this.files.filter(f => { if (live.has(f) || f === this.files.at(-1)) return true; fs.rm(f.path, { force: true }, () => { }); return false; });
    const used = new Set(); for (const v of ses.visits) if (v.t1 == null || v.t1 > cut) used.add(v.shot); for (const s of ses.stills) if (s.t1 == null || s.t1 > cut) used.add(s.shot); for (const v of ses.visits) for (const x of v.snaps || []) if (x.t < cut - 600000 && this.pics.has(x.shot)) { this.bytes -= this.pics.get(x.shot).thumb.length; this.pics.delete(x.shot); } const shots = []; for (const [id, s] of ses.shots) if (!used.has(id) && s.t < cut) { shots.push(id); const p = this.pics.get(id); if (p) { this.bytes -= p.full.length + p.thumb.length; this.pics.delete(id); } }
    return { k: 'prune', t: cut, shots };
  }
  async save(file) { // 화면 크기가 바뀐 곳마다 파일을 나눈다
    const { initSegment } = await import('./core/mp4.js'), groups = []; for (const x of this.idx) { const g = groups.at(-1); if (g && g.e === x.e) g.l.push(x); else groups.push({ e: x.e, l: [x] }); } const out = [];
    groups.forEach((g, i) => {
      const p = i ? file.replace(/(\.mp4)?$/i, ` (${i + 1}).mp4`) : file, base = g.l[0].t0, c = this.inits.get(g.e); if (!c) return; const fd = fs.openSync(p, 'w'); fs.writeSync(fd, initSegment({ ...c.conf, description: c.conf.description }, g.l.at(-1).t1 - base));
      for (const x of g.l) { const b = this.read(x.n, x.n), k = b.indexOf('tfdt') + 8; b.writeBigUInt64BE(b.readBigUInt64BE(k) - BigInt(base), k); fs.writeSync(fd, b); } fs.closeSync(fd); out.push(p);
    }); return out;
  }
}
module.exports = { Store };
