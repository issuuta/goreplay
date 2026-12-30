// 새 버전: 앱을 켤 때 한 번 살피고, 고르면 받아서 맞는 파일인지 확인한 뒤 설치한다. 인터넷이 없거나 아직 공개 전이면 조용히 넘어간다.
const crypto = require('crypto'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const FEED = 'https://api.github.com/repos/issuuta/goreplay/releases/latest', PAGE = 'https://github.com/issuuta/goreplay/releases/latest', FROM = 'https://github.com/issuuta/goreplay/releases/download/';
const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
class Update {
  constructor(o) { Object.assign(this, { feed: FEED, from: FROM, run: (f, a) => spawn(f, a, { detached: true, stdio: 'ignore' }).unref() }, o); this.found = null; }
  check() { return this.job ||= (async () => {
    try {
      const j = await fetch(this.feed, { signal: AbortSignal.timeout(6000), headers: { Accept: 'application/vnd.github+json' } }).then(r => r.ok ? r.json() : null), v = /^v?(\d+\.\d+\.\d+)$/.exec(j?.tag_name || '')?.[1]; if (!v || j.draft || j.prerelease || !newer(v, this.ver)) return null;
      const a = (j.assets || []).find(a => a.name === `GoReplay-Setup-v${v}.exe`), h = /^sha256:([a-f0-9]{64})$/.exec(a?.digest || '')?.[1]; this.found = { ver: v, url: a && h && String(a.browser_download_url).startsWith(this.from) ? a.browser_download_url : '', size: a?.size || 0, hash: h }; return { ver: v };
    } catch { return null; }
  })(); }
  // 설치해서 쓰는 앱만 스스로 바꾼다. ZIP으로 쓰는 앱은 받는 페이지를 연다
  async start(tell) {
    const f = this.found; if (!f) return 'none'; if (!f.url || !this.installed) { this.open(PAGE); return 'page'; } if (this.busy) return 'busy'; this.busy = true; const to = path.join(this.tmp, `GoReplay-Setup-v${f.ver}-${crypto.randomBytes(4).toString('hex')}.exe`);
    try {
      const r = await fetch(f.url, { signal: AbortSignal.timeout(900000) }); if (!r.ok || !r.body) throw new Error('net'); const h = crypto.createHash('sha256'), w = fs.createWriteStream(to, { flags: 'wx' }); let n = 0, p = -1;
      for await (const c of r.body) { n += c.length; if (n > 600e6 || (f.size && n > f.size)) throw new Error('size'); h.update(c); if (!w.write(c)) await new Promise(r => w.once('drain', r)); const q = f.size ? Math.floor(n / f.size * 100) : 0; if (q !== p) tell(p = q); }
      await new Promise((r, e) => w.end(x => x ? e(x) : r())); if (h.digest('hex') !== f.hash || (f.size && n !== f.size)) throw new Error('hash'); this.run(to, ['/S', '/run']); return 'ok';
    } catch (e) { fs.rmSync(to, { force: true }); return 'fail'; } finally { this.busy = false; }
  }
}
module.exports = { Update, newer };
