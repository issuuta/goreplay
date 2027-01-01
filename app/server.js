// 보는 PC로 보내기. 같은 네트워크 안에서만 쓰며 여섯 자리 코드를 넣은 사람만 본다.
// 한 번 코드로 들어온 장비는 저마다 다른 비밀 값을 쿠키로 받아 두고, 다음에는 그것으로 들어온다. 여기에는 그 값의 해시만 남긴다.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'); const { WebSocketServer } = require('ws');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const priv = a => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|127\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(a.replace(/^::ffff:/, '')) || a === '::1' || /^f[cde]/i.test(a);
// 학교나 회사는 공인 주소를 안에서 쓰기도 하므로, 이 PC와 같은 망에 있는 주소도 받는다
const num = a => a.split('.').reduce((n, x) => n * 256 + +x, 0) >>> 0, near = a => { a = a.replace(/^::ffff:/, ''); return /^\d+\.\d+\.\d+\.\d+$/.test(a) && Object.values(os.networkInterfaces()).flat().some(i => i.family === 'IPv4' && !i.internal && num(i.netmask) >= 0xffff0000 && ((num(i.address) ^ num(a)) & num(i.netmask)) === 0); };
function addrs() { // 가상 어댑터는 뒤로 보낸다
  const l = []; for (const [n, v] of Object.entries(os.networkInterfaces())) for (const a of v) if (a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')) l.push({ ip: a.address, n, v: /virtual|vethernet|vmware|vbox|hyper-v|wsl|docker|veth|br-|tailscale|vpn|tun|tap/i.test(n) ? 1 : 0, p: a.address.startsWith('192.168.') ? 0 : 1 }); return l.sort((a, b) => a.v - b.v || a.p - b.p).map(a => a.ip);
}
const sha = s => crypto.createHash('sha256').update(s).digest('hex'), clean = s => String(s ?? '').replace(/[\x00-\x1f<>]/g, '').trim().slice(0, 40);
const agent = q => { const u = q.headers['user-agent'] || ''; return (/iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : 'PC') + ' ' + (/Edg\//.test(u) ? 'Edge' : /Whale\//.test(u) ? 'Whale' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : ''); };
class Hub {
  constructor(o) { Object.assign(this, o); this.cl = new Set(); this.bad = new Map(); this.badAll = 0; this.off = 0; this.hid ||= crypto.randomBytes(8).toString('hex'); this.devs ||= []; this.auto ??= true; this.save ||= () => { }; this.onJoin ||= () => { }; this.hold = new Set(); this.gone = new Map(); this.newCode(); this.wsid = 0; }
  newCode() { this.code = String(crypto.randomInt(0, 1e6)).padStart(6, '0'); this.toks = new Map([...(this.toks || [])].filter(([, t]) => t.own)); this.badAll = 0; for (const c of this.cl) { if (c.own) continue; if (c.did) this.hold.add(c.did); c.ws.close(4001, 'code'); } }
  info() { return { code: this.code, port: this.port, ips: this.solo ? [] : addrs() }; } // solo: 한 대로 쓸 때. 이 PC 안에서만 열려 다른 PC와 방화벽을 거치지 않는다
  async listen(port) {
    const { Session } = await import('./core/session.js'); this.ses = new Session();
    this.srv = http.createServer((q, r) => this.req(q, r).catch(() => { try { r.writeHead(500).end(); } catch { } })); this.srv.on('clientError', (e, s) => s.destroy());
    this.wss = new WebSocketServer({ noServer: true, maxPayload: 4096, perMessageDeflate: false });
    this.srv.on('upgrade', (q, s, h) => { s.setNoDelay(true); const o = q.headers.origin; if (q.url !== '/live' || !this.ok(q) || !o || o !== 'http://' + q.headers.host) return s.destroy(); this.wss.handleUpgrade(q, s, h, ws => this.join(ws, q)); });
    for (let i = 0; i < 12; i++) if (await new Promise(r => { const no = () => r(false); this.srv.once('error', no); this.srv.listen(port + i, this.solo ? '127.0.0.1' : '0.0.0.0', () => { this.srv.off('error', no); r(true); }); })) { this.port = port + i; return; } throw new Error('port');
  }
  tok(q) { return /(?:^|;\s*)gbp=([a-f0-9]{48})/.exec(q.headers.cookie || '')?.[1]; } ok(q) { return this.toks.has(this.tok(q)); }
  // 기억한 장비
  dev(q) { const m = /(?:^|;\s*)gbpd=([a-f0-9]{16})\.([a-f0-9]{48})/.exec(q.headers.cookie || ''); const d = m && this.devs.find(d => d.id === m[1]); return d && crypto.timingSafeEqual(Buffer.from(sha(m[2])), Buffer.from(d.h)) ? d : null; }
  grant(o) { const k = crypto.randomBytes(24).toString('hex'); this.toks.set(k, o); return `gbp=${k}; HttpOnly; SameSite=Strict; Path=/`; }
  remember(q, name) { let d = this.dev(q); if (d) { d.name = name; this.save(); return { d }; } const key = crypto.randomBytes(24).toString('hex'); d = { id: crypto.randomBytes(8).toString('hex'), h: sha(key), name, at: Date.now() }; this.devs.push(d); while (this.devs.length > 40) this.devs.splice(this.devs.reduce((a, x, i, l) => x.at < l[a].at ? i : a, 0), 1); this.save(); return { d, c: `gbpd=${d.id}.${key}; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000` }; }
  forget(id) { this.devs = id ? this.devs.filter(d => d.id !== id) : []; for (const t of this.toks.values()) if (!id || t.did === id) t.did = ''; for (const c of this.cl) if (!id || c.did === id) c.did = ''; this.save(); this.onViewers(this.list()); }
  kick(id) { for (const c of [...this.cl]) if (!c.own && (id == null || c.id === id)) { if (c.did) this.hold.add(c.did); this.toks.delete(c.tok); c.ws.close(4002, 'kick'); } }
  async req(q, r) {
    const ip = q.socket.remoteAddress || '', send = (c, b, t, h) => r.writeHead(c, { 'Content-Type': t || 'application/json', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', ...h }).end(b); if (!priv(ip) && !near(ip)) return send(403, '{}');
    const u = new URL(q.url, 'http://x'), p = u.pathname;
    let b = ''; if (q.method === 'POST') { for await (const c of q) { b += c; if (b.length > 500) return send(413, '{}'); } try { b = JSON.parse(b) || {}; } catch { b = {}; } }
    if (q.method === 'POST' && p === '/prove') { const d = this.devs.find(d => d.id === b.id); return !d || !this.auto || !/^[a-f0-9]{32}$/.test(b.n) ? send(403, JSON.stringify({ err: d ? 'off' : 'gone' })) : send(200, JSON.stringify({ p: crypto.createHmac('sha256', d.h).update(this.hid + b.n).digest('hex') })); } // 이 발표 PC가 정말 그 PC인지 보는 앱에 보인다
    if (q.method === 'POST' && /^\/(leave|keep|forget)$/.test(p)) {
      if (!this.ok(q)) return send(401, '{}'); const k = this.tok(q), t = this.toks.get(k); if (p === '/leave') { this.toks.delete(k); return send(200, '{}'); }
      if (p === '/forget') { const d = this.dev(q); if (d) this.forget(d.id); return send(200, '{}', null, { 'Set-Cookie': 'gbpd=; Path=/; Max-Age=0' }); }
      if (!this.auto) return send(403, JSON.stringify({ err: 'off' })); const g = this.remember(q, t.name); t.did = g.d.id; for (const c of this.cl) if (c.tok === k) c.did = g.d.id; this.onViewers(this.list()); return send(200, '{}', null, g.c ? { 'Set-Cookie': g.c } : {});
    }
    if (q.method === 'POST' && p === '/join') {
      const now = Date.now(), t = this.bad.get(ip) || { n: 0, till: 0 }; if (t.till > now) return send(429, JSON.stringify({ err: 'slow', s: Math.ceil((t.till - now) / 1000) }));
      const c = String(b.code ?? '').replace(/\D/g, ''); if (c.length !== 6 || !crypto.timingSafeEqual(Buffer.from(c), Buffer.from(this.code))) { t.n++; if (t.n % 5 === 0) t.till = now + 30000 * 2 ** Math.min(5, t.n / 5 - 1); this.bad.set(ip, t); if (++this.badAll > 60) { this.newCode(); this.onViewers(this.list()); } return send(403, JSON.stringify(t.till > now ? { err: 'slow', s: 30 } : { err: 'code' })); }
      this.bad.delete(ip); const name = clean(b.name) || agent(q), g = this.auto ? this.remember(q, name) : {}; if (g.d) this.hold.delete(g.d.id); return send(200, JSON.stringify({ ok: 1, kept: !!g.d }), null, { 'Set-Cookie': [this.grant({ did: g.d?.id || '', name, how: 'code' }), ...(g.c ? [g.c] : [])] });
    }
    if (q.method !== 'GET') return send(405, '{}'); if (p === '/hello') {
      const d = this.dev(q), held = !!d && this.hold.has(d.id); let ck, on = this.ok(q); if (!on && d && this.auto && !held) { ck = this.grant({ did: d.id, name: d.name, how: 'auto' }); on = true; }
      return send(200, JSON.stringify({ app: 'goreplay', ver: this.ver, name: this.name, hid: this.hid, in: on, kept: !!d, held, auto: this.auto }), null, ck ? { 'Set-Cookie': ck } : {});
    }
    let m;
    if ((m = /^\/(full|thumb)\/(\d+)$/.exec(p))) { if (!this.ok(q)) return send(401, '{}'); await this.store.ready(+m[2]); const s = this.store.pics.get(+m[2]); return s ? send(200, s[m[1]], m[1] === 'full' ? s.type : 'image/jpeg') : send(404, '{}'); }
    if ((m = /^\/init\/(\d+)$/.exec(p))) { if (!this.ok(q)) return send(401, '{}'); const s = this.store.inits.get(+m[1]); return s ? send(200, s.buf, 'video/mp4') : send(404, '{}'); }
    if ((m = /^\/frags\/(\d+)-(\d+)$/.exec(p))) { if (!this.ok(q)) return send(401, '{}'); const b = this.store.read(+m[1], Math.min(+m[2], +m[1] + 4000)); return b.length ? send(200, b, 'video/mp4') : send(404, '{}'); }
    const rel = p === '/' ? 'viewer.html' : p.slice(1), dir = rel.startsWith('core/') ? path.dirname(this.core) : this.ui, f = path.join(dir, rel); if (!/^[\w./-]+$/.test(rel) || rel.includes('..') || /^(home|host)/.test(rel) || !MIME[path.extname(f)]) return send(404, '');
    fs.readFile(f, (e, b) => e ? send(404, '') : send(200, b, MIME[path.extname(f)], { 'Cache-Control': /woff2|webp/.test(f) ? 'max-age=3600' : 'no-cache', 'Content-Security-Policy': "default-src 'self'; img-src 'self' blob: data:; media-src blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' ws:; frame-ancestors 'none'" }));
  }
  join(ws, q) {
    const tok = this.tok(q), t = this.toks.get(tok), c = { ws, tok, own: !!t.own, did: t.did, name: t.name, how: t.how, id: ++this.wsid, ip: (q.socket.remoteAddress || '').replace('::ffff:', ''), out: 0, next: null, mode: 'live' }; this.cl.add(c);
    ws.on('message', (d, bin) => { if (bin) return; let m; try { m = JSON.parse(d); } catch { return; } if (m.t === 'ack') { c.out = Math.max(0, c.out - 1); this.pump(c); } else if (m.t === 'ping') ws.send(JSON.stringify({ t: 'pong', c: m.c, s: this.now() })); else if (m.t === 'see') { c.mode = ['live', 'pause', 'play'].includes(m.mode) ? m.mode : 'live'; this.onViewers(this.list()); } });
    const who = c.did || c.ip + c.name, quiet = Date.now() - (this.gone.get(who) || 0) < 15000, d = this.devs.find(d => d.id === c.did); if (d) { d.at = Date.now(); d.ip = c.ip; this.save(); }
    ws.on('close', () => { this.gone.set(who, Date.now()); this.cl.delete(c); this.onViewers(this.list()); }); ws.on('error', () => { }); ws.send(JSON.stringify({ t: 'dump', d: this.ses.dump(), now: this.now(), ver: this.ver })); if (this.last) { c.next = Buffer.from(this.last); c.next[0] |= 16; this.pump(c); } this.onViewers(this.list()); if (!quiet && !c.own) this.onJoin({ name: c.name, ip: c.ip, how: c.how }); // 잠깐 끊겼다 붙은 것은 알리지 않는다
  }
  list() { return [...this.cl].filter(c => !c.own).map(c => ({ id: c.id, ip: c.ip, name: c.name, how: c.how, did: c.did, mode: c.mode })); }
  clock(n) { (this.offs ||= []).push(n - performance.now()); if (this.offs.length > 8) this.offs.shift(); this.off = Math.max(...this.offs); /* 늦게 온 값은 버린다 */ this.all({ t: 'clock', now: n }); } now() { return performance.now() + this.off; }
  all(o) { const s = JSON.stringify(o); for (const c of this.cl) if (c.ws.readyState === 1) c.ws.send(s); }
  event(e) { if (e.k === 'reset') { this.last = null; this.offs = []; } this.ses.apply(e); if (e.k === 'shot') e = { ...e, no: this.ses.pages.get(e.page)?.no }; this.all({ t: 'ev', e }); }
  live(m) { // [종류 1][차례 4][시각 8][그림]
    const h = Buffer.alloc(13); h[0] = (m.type === 'image/png' ? 2 : 1) | (m.still ? 16 : 0); h.writeUInt32BE(m.seq, 1); h.writeDoubleBE(m.at, 5); this.last = Buffer.concat([h, Buffer.from(m.buf)]); for (const c of this.cl) { c.next = this.last; this.pump(c); }
  }
  pump(c) { if (!c.next || c.out >= 2 || c.ws.readyState !== 1) return; c.out++; c.ws.send(c.next); c.next = null; } // 느린 PC에는 가장 새 그림만 보낸다
  close() { for (const c of this.cl) c.ws.terminate(); this.srv?.close(); }
}
module.exports = { Hub, addrs };
