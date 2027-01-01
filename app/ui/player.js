// 녹화 재생기: 필요한 조각만 받아 MSE로 재생한다. 시각은 발표 시작부터의 밀리초.
export class Player {
  constructor(video, ses, link, onTime) { Object.assign(this, { v: video, s: ses, link, onTime }); this.v.muted = true; this.v.playsInline = true; this.have = new Set(); this.epoch = 0; this.job = 0; this.q = Promise.resolve(); this.t = 0; this.want = false; this.rate = 1; this.end = null; // end: 되풀이할 구간의 끝
    this.v.addEventListener('seeked', () => this._seen()); this.v.addEventListener('timeupdate', () => this.want && this._tick()); }
  get ok() { return this.s.frags.length > 0 && ('MediaSource' in self || 'ManagedMediaSource' in self); }
  _open(mime) {
    const MS = self.MediaSource || self.ManagedMediaSource; if (!MS.isTypeSupported(mime)) return Promise.reject(new Error('codec'));
    this.ms = new MS(); this.v.disableRemotePlayback = true; if (this.url) URL.revokeObjectURL(this.url); this.v.src = this.url = URL.createObjectURL(this.ms); this.have.clear(); this.mime = mime; this.epoch = 0; this.tail = 0;
    return new Promise(r => this.ms.addEventListener('sourceopen', () => { this.sb = this.ms.addSourceBuffer(mime); this.ms.duration = 1e6; r(); }, { once: true }));
  }
  _sb(f) { return new Promise((r, x) => { const sb = this.sb, ok = () => { sb.removeEventListener('error', no); r(); }, no = () => { sb.removeEventListener('updateend', ok); x(new Error('append')); }; sb.addEventListener('updateend', ok, { once: true }); sb.addEventListener('error', no, { once: true }); try { f(sb); } catch (e) { sb.removeEventListener('updateend', ok); sb.removeEventListener('error', no); x(e); } }); }
  _load(i, j) { // i..j 조각을 순서대로 채운다
    const list = this.s.frags.slice(i, j + 1).filter(f => !this.have.has(f.n)); if (!list.length) return this.q; const job = this.job;
    return this.q = this.q.catch(() => { }).then(async () => {
      for (let a = 0; a < list.length;) {
        let b = a, len = 0; while (b < list.length && list[b].e === list[a].e && (b === a || list[b].n === list[b - 1].n + 1) && len < 3e6) len += list[b++].len;
        let over = null, part = list.slice(a, b).filter(f => !this.have.has(f.n)); a = b; if (!part.length) continue; if (job !== this.job) return;
        // 바로 앞 조각에 이어 넣는 것이 아니면, 재생기는 열쇠 장면이 나올 때까지 버린다. 그래서 열쇠 장면부터 다시 넣는다
        if (!part[0].key && this.tail !== part[0].n - 1) { const F = this.s.frags, i = F.indexOf(part[0]), k = this._key(i); if (i > 0 && F[k].e === part[0].e) { part = F.slice(k, F.indexOf(part.at(-1)) + 1); over = part.at(-1).t1; } }
        const buf = await this.link.frags(part[0].n, part.at(-1).n), init = this.s.inits[part[0].e]; if (job !== this.job || !buf || !init) return;
        if (!this.ms || this.mime !== init.mime) await this._open(init.mime);
        if (this.epoch !== part[0].e) { const ib = await this.link.init(part[0].e); await this._sb(sb => sb.appendBuffer(ib)); this.epoch = part[0].e; }
        await this._sb(sb => sb.appendBuffer(buf)); this.tail = part.at(-1).n; part.forEach(f => this.have.add(f.n));
        const F = this.s.frags; for (let j = F.indexOf(part.at(-1)) + 1; j < F.length && !F[j].key && this.have.has(F[j].n); j++) this.have.delete(F[j].n); // 겹쳐 넣으면 뒤에 딸린 조각은 재생기가 지운다. 다시 받게 한다
        if (over != null) { const c = this.v.currentTime; this.redo = true; if (this.want && !this.v.seeking && c * 1000 < over) this.v.currentTime = c; } // 재생기는 앞을 미리 읽어 두므로, 읽어 둔 묶음을 갈아 넣으면 그 끝에서 서 버린다. 그 자리로 다시 옮겨 새로 읽게 한다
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
    this.near = t; await this._load(k, i); if (my !== this.go) return false;
    // 뒤에 이어 넣을 자리가 끊겨 있으면 재생하기 전에 미리 잇는다
    const F = this.s.frags; let e = F.indexOf(f); if (e >= 0) { while (e < i + 14 && e + 1 < F.length && this.have.has(F[e + 1].n)) e++; if (e < i + 14 && e + 1 < F.length && !F[e + 1].key && this.tail !== F[e].n) { await this._load(e + 1, e + 1); if (my !== this.go) return false; } } if (!this.have.has(f.n)) return false;
    const c = (t + .5) / 1000; const redo = this.redo; this.redo = false; if (!redo && Math.abs(this.v.currentTime - c) < .0004 && this.v.readyState >= 2) { this._load(i, i + 12); return true; }
    const done = new Promise(r => { const d = () => { this.v.removeEventListener('seeked', d); r(); }; this.v.addEventListener('seeked', d); setTimeout(d, 1500); });
    this.v.currentTime = c; await done; this._load(i, i + 12).catch(() => { }); return my === this.go;
  }
  play(rate = this.rate) { this.want = true; this.rate = rate; this.v.playbackRate = this.v.defaultPlaybackRate = rate; const p = this.v.play(); p?.catch?.(() => { }); clearInterval(this.iv); this.ln = performance.now(); this.iv = setInterval(() => this._tick(), 60); }
  stop() { this.want = false; clearInterval(this.iv); clearTimeout(this.et); this.v.pause(); }
  _heal(t, i) { // 재생이 서 버렸으면 그 언저리를 열쇠 장면부터 다시 넣고 살짝 건너뛴다
    this.healed = (this.healed || 0) + 1; const k = this._key(i); for (let j = k; j < this.s.frags.length && j < i + 15; j++) this.have.delete(this.s.frags[j].n); this.tail = 0; const go = this.go;
    this._load(k, i + 14).then(() => { if (this.want && go === this.go) this.v.currentTime = (t + 15) / 1000; }).catch(() => { });
  }
  _seen() { if (!this.want) return; this._tick(); }
  _tick() {
    if (!this.want || this.v.seeking) return; const t = this.v.currentTime * 1000; this.t = t; const i = this.s.fragAt(t), f = this.s.frags[i], n = performance.now(); if (!f) return;
    if (t !== this.lt) { this.lt = t; this.ln = n; } else if (n - this.ln > 700 && i < this.s.frags.length - 1) { this.ln = n + 1500; return this._heal(t, i); }
    this._load(i, i + 14).catch(() => { });
    const nx = this.s.frags[i + 1], out = t > f.t1 - 20 || (this.v.readyState < 3 && t > f.t1 - 250); if (out && nx && nx.t0 > f.t1 + 60) { if (this.end != null && nx.t0 >= this.end) return this.onTime(t, true); this.v.currentTime = nx.t0 / 1000 + .002; return; } // 쉬었던 구간은 건너뛴다
    if (this.end != null) { const left = (this.end - t) / this.rate; clearTimeout(this.et); if (left > 0 && left < 90) this.et = setTimeout(() => this._tick(), left); }
    this.onTime(t, !nx && (out || t > f.t1 - 40));
  }
}
