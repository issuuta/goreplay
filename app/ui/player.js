// 녹화 재생기: 필요한 조각만 받아 MSE로 재생한다. 시각은 발표 시작부터의 밀리초.
export class Player {
  constructor(video, ses, link, onTime) { Object.assign(this, { v: video, s: ses, link, onTime }); this.v.muted = true; this.v.playsInline = true; this.have = new Set(); this.epoch = 0; this.job = 0; this.q = Promise.resolve(); this.t = 0; this.want = false; this.rate = 1;
    this.v.addEventListener('seeked', () => this._seen()); this.v.addEventListener('timeupdate', () => this.want && this._tick()); }
  get ok() { return this.s.frags.length > 0 && ('MediaSource' in self || 'ManagedMediaSource' in self); }
  _open(mime) {
    const MS = self.MediaSource || self.ManagedMediaSource; if (!MS.isTypeSupported(mime)) return Promise.reject(new Error('codec'));
    this.ms = new MS(); this.v.disableRemotePlayback = true; if (this.url) URL.revokeObjectURL(this.url); this.v.src = this.url = URL.createObjectURL(this.ms); this.have.clear(); this.mime = mime; this.epoch = 0;
    return new Promise(r => this.ms.addEventListener('sourceopen', () => { this.sb = this.ms.addSourceBuffer(mime); this.ms.duration = 1e6; r(); }, { once: true }));
  }
  _sb(f) { return new Promise((r, x) => { const sb = this.sb, ok = () => { sb.removeEventListener('error', no); r(); }, no = () => { sb.removeEventListener('updateend', ok); x(new Error('append')); }; sb.addEventListener('updateend', ok, { once: true }); sb.addEventListener('error', no, { once: true }); try { f(sb); } catch (e) { sb.removeEventListener('updateend', ok); sb.removeEventListener('error', no); x(e); } }); }
  _load(i, j) { // i..j 조각을 순서대로 채운다
    const list = this.s.frags.slice(i, j + 1).filter(f => !this.have.has(f.n)); if (!list.length) return this.q; const job = this.job;
    return this.q = this.q.catch(() => { }).then(async () => {
      for (let a = 0; a < list.length;) {
        let b = a, len = 0; while (b < list.length && list[b].e === list[a].e && (b === a || list[b].n === list[b - 1].n + 1) && len < 3e6) len += list[b++].len;
        const part = list.slice(a, b).filter(f => !this.have.has(f.n)); a = b; if (!part.length) continue; if (job !== this.job) return;
        const buf = await this.link.frags(part[0].n, part.at(-1).n), init = this.s.inits[part[0].e]; if (job !== this.job || !buf || !init) return;
        if (!this.ms || this.mime !== init.mime) await this._open(init.mime);
        if (this.epoch !== part[0].e) { const ib = await this.link.init(part[0].e); await this._sb(sb => sb.appendBuffer(ib)); this.epoch = part[0].e; }
        await this._sb(sb => sb.appendBuffer(buf)); part.forEach(f => this.have.add(f.n));
      }
      await this._trim();
    });
  }
  async _trim() { // 멀리 있는 조각은 비운다
    if (this.have.size < 500) return; const far = this.s.frags.filter(f => this.have.has(f.n) && (f.t1 < this.t - 90000 || f.t0 > this.t + 120000)); if (far.length < 100) return;
    const c = this.t / 1000; if (c > 90) await this._sb(sb => sb.remove(0, c - 90)); await this._sb(sb => sb.remove(c + 120, 1e6)); far.forEach(f => this.have.delete(f.n));
    const near = this.s.fragAt(this.t - 90000); for (let i = near; i < this.s.frags.length && !this.s.frags[i].key; i++) this.have.delete(this.s.frags[i].n);
  }
  _key(i) { while (i > 0 && !this.s.frags[i].key) i--; return i; }
  async seek(t) { // 그 순간의 화면이 준비되면 true
    this.t = t; const my = this.go = (this.go || 0) + 1, i = this.s.fragAt(t); if (i < 0) return false; const f = this.s.frags[i]; if (t > f.t1 + 1500) t = this.t = f.t1 - 1;
    if (i === this.s.frags.length - 1 && t > f.t1 - 40 && this.dry?.()) t = this.t = Math.max(f.t0, f.t1 - 40);
    if (t < f.t0) t = this.t = f.t0; const k = this._key(i);
    if (!this.s.frags.slice(k, i + 1).every(f => this.have.has(f.n))) { if (Math.abs(t - (this.near || 0)) > 60000) this.job++; }
    this.near = t; await this._load(k, i); if (my !== this.go) return false; if (!this.have.has(f.n)) return false;
    const c = (t + .5) / 1000; if (Math.abs(this.v.currentTime - c) < .0004 && this.v.readyState >= 2) { this._load(i, i + 12); return true; }
    const done = new Promise(r => { const d = () => { this.v.removeEventListener('seeked', d); r(); }; this.v.addEventListener('seeked', d); setTimeout(d, 1500); });
    this.v.currentTime = c; await done; this._load(i, i + 12).catch(() => { }); return my === this.go;
  }
  play(rate = this.rate) { this.want = true; this.rate = rate; this.v.playbackRate = this.v.defaultPlaybackRate = rate; const p = this.v.play(); p?.catch?.(() => { }); clearInterval(this.iv); this.iv = setInterval(() => this._tick(), 60); }
  stop() { this.want = false; clearInterval(this.iv); this.v.pause(); }
  _seen() { if (!this.want) return; this._tick(); }
  _tick() {
    if (!this.want || this.v.seeking) return; const t = this.v.currentTime * 1000; this.t = t; const i = this.s.fragAt(t), f = this.s.frags[i]; if (!f) return;
    this._load(i, i + 14).catch(() => { });
    const nx = this.s.frags[i + 1], out = t > f.t1 - 20 || (this.v.readyState < 3 && t > f.t1 - 250); if (out && nx && nx.t0 > f.t1 + 60) { this.v.currentTime = nx.t0 / 1000 + .002; return; } // 쉬었던 구간은 건너뛴다
    this.onTime(t, !nx && (out || t > f.t1 - 40));
  }
}
