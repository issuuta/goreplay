// 발표 화면을 받아 실시간 그림을 보내고, 전체를 녹화하고, 페이지를 알아낸다. 창이 가려져도 멈추지 않게 워커에서 돈다.
import { Detector, rgbaToSig, W, H } from './detect.js';
import { initSegment, fragment, mimeOf } from './mp4.js';

let run = 0, covered = false, seq = 0, lastSend = 0, bigPng = 0, prevSig = null, at = 0, T0 = performance.now();
const now = () => Math.round(performance.now() - T0), post = (m, x) => postMessage(m, x || []), ev = e => post({ t: 'ev', e });
const small = new OffscreenCanvas(W, H), sc = small.getContext('2d', { willReadFrequently: true });
const full = new OffscreenCanvas(16, 10), fc = full.getContext('2d', { alpha: false });

// ── 페이지 ────────────────────────────────────────────────
let shotId = 0, visitId = 0, curPage = 0, still = false, line = Promise.resolve(); const shotsOf = new Map();
const det = new Detector(e => {
  if (e.type === 'motion') { if (!e.on) push('still'); return; }
  const since = e.since, list = shotsOf.get(e.page) || shotsOf.set(e.page, []).get(e.page); let id;
  if (e.type === 'shot') {
    id = ++shotId; list.push(id); const drop = e.drop >= 0 ? list.splice(e.drop, 1)[0] : 0;
    ev({ k: 'shot', id, page: e.page, key: e.key, w: full.width, h: full.height, t: e.t, drop }); keep(id);
  } else id = list[e.i];
  if (e.page !== curPage) { curPage = e.page; vt0 = since; vn = 0; for (const a of acts) if (a < Math.floor(since * 60 / unit)) acts.delete(a); ev({ k: 'visit', id: ++visitId, page: e.page, t0: since, shot: id }); rec.key = true; }
  else if (e.type === 'shot') ev({ k: 'step', shot: id, t: since });
  ev({ k: 'still', shot: id, t0: e.t }); still = true;
});
const shrink = (w, h) => { const c = new OffscreenCanvas(w, h), x = c.getContext('2d', { alpha: false }); x.imageSmoothingQuality = 'high'; x.drawImage(full, 0, 0, w, h); return c; };
const copy = () => { const c = new OffscreenCanvas(full.width, full.height); c.getContext('2d', { alpha: false }).drawImage(full, 0, 0); return c; };
// 한 장면에서 영상이 이어지면 1분마다 그때의 작은 그림을 남긴다. 거의 안 변한 1분은 남기지 않는다
let vt0 = 0, vn = 0, unit = 60000; const acts = new Set();
function minute(t) {
  if (!curPage || t - vt0 < (vn + 1) * unit) return; while (t - vt0 >= (vn + 1) * unit) vn++; const live = acts.size >= 10; acts.clear(); if (!live || covered) return;
  const id = ++shotId, n = vn; ev({ k: 'snap', t: vt0 + n * unit, n, shot: id }); const tc = shrink(320, Math.max(1, Math.round(320 * full.height / full.width))); line = line.then(async () => { const y = await (await tc.convertToBlob({ type: 'image/jpeg', quality: .85 })).arrayBuffer(); post({ t: 'pic', id, type: 'image/jpeg', full: new ArrayBuffer(0), thumb: y }, [y]); });
}
async function crisp(c) { // 멈춘 화면은 되도록 손실 없이
  if (bigPng < 3) { const p = await c.convertToBlob({ type: 'image/png' }); if (p.size < 1.3e6) { bigPng = 0; return p; } bigPng++; }
  else if (++bigPng > 20) bigPng = 0;
  return c.convertToBlob({ type: 'image/jpeg', quality: .94 });
}
function keep(id) {
  const c = copy(), tc = shrink(320, Math.max(1, Math.round(320 * full.height / full.width)));
  line = line.then(async () => { const [a, b] = await Promise.all([crisp(c), tc.convertToBlob({ type: 'image/jpeg', quality: .85 })]), x = await a.arrayBuffer(), y = await b.arrayBuffer(); post({ t: 'pic', id, type: a.type, full: x, thumb: y }, [x, y]); });
}

// ── 실시간 그림: 넘어간 순간은 바로, 움직이는 동안은 가볍게, 멈추면 또렷하게 ──
let busy = false, want = null, quiet = false; const rank = { move: 0, first: 1, still: 2 };
async function push(kind) {
  if (covered || (quiet && kind === 'move' && performance.now() - lastSend < 110)) return; // quiet: 한 대로 쓰며 조작 창이 발표 뒤에 있어 아무도 라이브를 안 보는 동안
  if (busy) { if (!want || rank[kind] >= rank[want]) want = kind; return; }
  busy = true; const n = ++seq, when = at, r = run; let b;
  try {
    b = kind === 'still' ? await crisp(copy()) : kind === 'move' && full.width > 1280 ? await shrink(1280, Math.round(1280 * full.height / full.width)).convertToBlob({ type: 'image/jpeg', quality: .74 }) : await full.convertToBlob({ type: 'image/jpeg', quality: .85 });
    if (r === run && !covered) { const buf = await b.arrayBuffer(); post({ t: 'live', seq: n, at: when, still: kind === 'still', type: b.type, buf }, [buf]); }
  } catch (e) { post({ t: 'err', m: String(e) }); }
  busy = false; lastSend = performance.now();
  if (want) { const k = want; want = null; push(k); }
}

// ── 녹화 ─────────────────────────────────────────────────
const rec = {
  enc: null, epoch: 0, w: 0, h: 0, held: null, samples: [], hits: [], t0: 0, key: true, since: 0, n: 0, last: 0, lastEnc: -1, conf: null, pick: null, chain: Promise.resolve(),
  async choose(w, h) { // 그래픽카드 H.264, 안 되면 VP9
    const lvl = w * h > 1920 * 1088 ? '33' : '28';
    for (const c of [{ codec: 'avc1.6400' + lvl, hardwareAcceleration: 'prefer-hardware', avc: { format: 'avc' } }, { codec: 'vp09.00.41.08', hardwareAcceleration: 'no-preference' }, { codec: 'avc1.4200' + lvl, avc: { format: 'avc' } }]) {
      const o = { ...c, width: w, height: h, framerate: 30, latencyMode: 'realtime', bitrate: Math.round(w * h * 2.4), bitrateMode: 'variable' };
      try { if ((await VideoEncoder.isConfigSupported(o)).supported) return o; } catch { }
    }
    return null;
  },
  async open(w, h) {
    this.close(); this.w = w; this.h = h; const e = ++this.epoch; this.key = true; this.opening = true;
    const o = await this.choose(w, h); if (e !== this.epoch) return; this.opening = false;
    if (!o) return post({ t: 'norec' });
    this.enc = new VideoEncoder({ error: x => { post({ t: 'err', m: 'enc ' + x }); if (this.epoch === e) { this.enc = null; this.w = 0; } }, output: (c, m) => this.out(c, m, e, o.codec) }); this.enc.configure(o);
    post({ t: 'codec', codec: o.codec }); this.add(now(), true);
  },
  add(t, real) { // real: 화면이 정말 바뀜. 아니면 그대로인 화면을 이어 두는 것
    const w = full.width & ~1, h = full.height & ~1; if (w < 32 || h < 32) return;
    if (w !== this.w || h !== this.h) { if (!this.opening || w !== this.w) this.open(w, h); return; }
    if (!this.enc || this.enc.state !== 'configured' || this.enc.encodeQueueSize > 4) { if (real) this.missed = true; return; }
    if (t <= this.lastEnc) t = this.lastEnc + 1; this.lastEnc = t;
    const f = new VideoFrame(full, { timestamp: t * 1000, visibleRect: { x: 0, y: 0, width: w, height: h } }), key = this.key || this.since > 150; if (key) { this.key = false; this.since = 0; } this.since++;
    if (real) this.marks.add(t); this.enc.encode(f, { keyFrame: key }); f.close();
  },
  marks: new Set(),
  out(c, m, e, codec) {
    if (e !== this.epoch) return; const t = Math.round(c.timestamp / 1000), data = new Uint8Array(c.byteLength); c.copyTo(data);
    if (m?.decoderConfig && !this.conf) { const d = m.decoderConfig, cc = d.codec || codec; this.conf = { codec: cc.startsWith('vp09') ? 'vp09.00.41.08' : cc, description: d.description ? new Uint8Array(ArrayBuffer.isView(d.description) ? d.description.buffer.slice(d.description.byteOffset, d.description.byteOffset + d.description.byteLength) : d.description) : null, width: this.w, height: this.h, color: d.colorSpace?.toJSON ? d.colorSpace.toJSON() : d.colorSpace }; const b = initSegment(this.conf); post({ t: 'init', e, mime: mimeOf(this.conf.codec), conf: this.conf, buf: b.buffer }, [b.buffer]); }
    const key = c.type === 'key', p = this.held;
    if (p) { p.dur = Math.max(1, t - p.t); this.samples.push(p); if (this.samples.length === 1) this.t0 = p.t; if (this.marks.delete(p.t)) this.hits.push(p.t); if (key || t - this.t0 > 480) this.flush(t); }
    this.held = { t, data, key };
  },
  flush(t1) {
    if (!this.samples.length) return; const s = this.samples, b = fragment(++this.n, this.t0, s);
    post({ t: 'frag', e: { k: 'frag', n: this.n, e: this.epoch, t0: this.t0, t1, key: s[0].key, len: b.length, hits: this.hits }, buf: b.buffer }, [b.buffer]); this.samples = []; this.hits = [];
  },
  close() { if (this.held && this.enc) { this.held.dur = Math.max(1, now() - this.held.t); if (!this.samples.length) this.t0 = this.held.t; this.samples.push(this.held); this.flush(this.held.t + this.held.dur); } this.held = null; this.samples = []; this.conf = null; try { this.enc?.close(); } catch { } this.enc = null; this.w = 0; },
};

const veil = new OffscreenCanvas(16, 10), vc = veil.getContext('2d', { alpha: false }); let veiled = false, held = ''; // 가리는 동안의 화면은 여기까지만 온다. held: 되감은 화면이 덮고 있음(drop), 막 걷힘(ease)
function take(img, w, h) { // img: VideoFrame 또는 그림
  if (held === 'drop') return; if (covered || held) { if (veil.width !== w || veil.height !== h) { veil.width = w; veil.height = h; } vc.drawImage(img, 0, 0, w, h); veiled = true; return; }
  sc.imageSmoothingQuality = 'medium'; sc.drawImage(img, 0, 0, W, H);
  const s = rgbaToSig(sc.getImageData(0, 0, W, H).data); let moved = !prevSig, area = 0;
  if (!moved) for (let i = 0; i < s.length; i++) if (Math.abs(s[i] - prevSig[i]) > 4) area++; if (area) moved = true;
  const t = now(); if (prevSig && moved) det.peek(t, s); prevSig = s;
  if (full.width !== w || full.height !== h) { full.width = w; full.height = h; } fc.drawImage(img, 0, 0, w, h);
  if (moved) { at = t; if (still) { still = false; ev({ k: 'stillEnd', t1: t }); } }
  det.frame(t, s); if (area > s.length * .01) acts.add(Math.floor(t * 60 / unit));
  if (moved) { push(performance.now() - lastSend > 180 && !busy ? 'first' : 'move'); rec.add(t, true); beat = t; }
}
let beat = 0;
// 색: 크로미엄은 화면을 BT.601로 바꿔 놓고 BT.709라고 적어 보낼 때가 있어, 주황이 밝게 뜬다. 화면을 따로 찍은 작은 그림(thumb)과 견주어 맞는 쪽으로 읽는다
let as601 = null, raw = null, judging = false; const mini = [0, 1].map(() => new OffscreenCanvas(64, 40).getContext('2d', { willReadFrequently: true })), mean = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (i % 4 < 3) n += Math.abs(a[i] - b[i]); return n / a.length * 4 / 3; };
async function relabel(f) { const v = f.visibleRect, o = { rect: v }, b = new ArrayBuffer(f.allocationSize(o)), layout = await f.copyTo(b, o); return new VideoFrame(b, { format: f.format, codedWidth: v.width, codedHeight: v.height, layout, timestamp: f.timestamp, colorSpace: { matrix: 'smpte170m', primaries: 'bt709', transfer: 'bt709', fullRange: false }, transfer: [b] }); }
const yuv = f => f.format === 'I420' || f.format === 'NV12';
const judged = () => { judging = false; raw?.close(); raw = null; };
async function judge(bmp) { const f = raw?.clone(); if (!f) return bmp.close(); try { const g = await relabel(f), px = i => { mini[i].drawImage(i ? g : f, 0, 0, 64, 40); return mini[i].getImageData(0, 0, 64, 40).data; }, a = px(0), b = px(1); g.close(); mini[0].drawImage(bmp, 0, 0, 64, 40); const c = mini[0].getImageData(0, 0, 64, 40).data, d7 = mean(a, c), d6 = mean(b, c); if (Math.min(d7, d6) < 5 && Math.abs(d7 - d6) > 1) { as601 = d6 < d7; judged(); post({ t: 'judged', as601, d6, d7 }); } } catch (e) { post({ t: "err", m: "tint " + e }); } f.close(); bmp.close(); }
setInterval(() => { if (!prevSig) return; const t = now(); if (!covered) det.tick(t); minute(t); if (t - beat > 480) { beat = t; rec.add(t, false); } }, 50);

async function stop() { run++; if (prevSig) { const t = now(); rec.close(); ev({ k: 'end', t }); } prevSig = null; det.prev = null; det.dirty = false; curPage = 0; acts.clear(); veiled = false; still = false; want = null; }
onmessage = async ({ data: m }) => {
  if (m.t === 'track') {
    await stop(); const r = run, rd = m.readable.getReader(); let gap = 0; as601 = null; judged(); judging = true;
    try {
      for (;;) {
        const { value: f, done } = await rd.read(); if (done || r !== run) { f?.close(); break; }
        const n = performance.now(); if (n - gap < 27) { f.close(); continue; }
        gap = n; const v = f.visibleRect, w = v?.width || f.codedWidth, h = v?.height || f.codedHeight; let g = null; if (yuv(f)) { if (as601 ?? f.format === 'I420') g = await relabel(f).catch(() => null); if (judging && !held) { raw?.close(); raw = f.clone(); } } if (r !== run) { g?.close(); f.close(); break; } take(g || f, w, h); g?.close(); f.close();
      }
    } catch { }
    rd.cancel().catch(() => { });
  } else if (m.t === 'picture') { take(m.bmp, m.bmp.width, m.bmp.height); m.bmp.close(); }
  else if (m.t === 'stop') stop(); else if (m.t === 'unit') unit = m.ms;
  else if (m.t === 'quiet') quiet = m.on;
  else if (m.t === 'thumb') m.bmp ? judge(m.bmp) : judged();
  else if (m.t === 'key') det.setKey(now(), m.key);
  else if (m.t === 'cover') { covered = m.on; if (!covered && !held && veiled) { veiled = false; if (prevSig) take(veil, veil.width, veil.height); } }
  else if (m.t === 'hold') { const was = held; held = m.on; if (held) { if (held !== was && !covered) veiled = false; } else if (was && !covered && veiled) { veiled = false; if (prevSig) take(veil, veil.width, veil.height); } }
  else if (m.t === 'reset') { await stop(); det.reset(); shotsOf.clear(); T0 = performance.now(); beat = 0; rec.lastEnc = -1; ev({ k: 'reset' }); }
  else if (m.t === 'clock') post({ t: 'clock', now: now() });
};
post({ t: 'ready' });
