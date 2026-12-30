// 판독실 화면(원격 PC): 실시간으로 보다가 멈추고, 되감고, 느리게 보고, 장면 번호로 옮겨 간다.
import { t, onLang, span, clock } from './i18n.js';
import { el, key, face, reel, reveal, icon, brand, langBtn } from './kit.js';
import { Knob } from './knob.js'; import { sheet, sheetOpen, toggle, row, act, langRow } from './sets.js'; import { tipBtn } from './tips.js';
import { Dial, angle } from './dial.js';
import { Out } from './out.js'; import { Session } from '../core/session.js';
import { Player } from './player.js';

export function mountViewer(root, link, opt = {}) {
  const ses = new Session(); let up = true, mode = 'live', T = 0, playing = false, rate = 1, lag = null, shown = 0, last = null, lastT = 0, got = false, marks = [], live0 = 0, wall0 = 0, ask = 0;
  const pic = el('canvas.pic', { width: 16, height: 9 }), g = pic.getContext('2d', { alpha: false }), video = el('video.pic', { hidden: true }), crisp = el('img.pic', { alt: '', hidden: true, draggable: false });
  const film = el('div.film', {}, pic, video, crisp), note = el('div.note', {}), osdT = el('span', {}), osd = el('div.osd', {}, osdT), lost = el('div.lost', {}, icon('lost')), stage = el('div.stage', {}, film, note, osd, lost);
  // 시간 막대
  const strip = el('div.reel', {}), head = el('div.head', {}), hint = el('p.reel-empty', {}), flags = el('div.flags', {}); const track = el('div.track', {}, strip, hint);
  // 조작 패널: 단추마다 단축키를 적는다. 화면 위에는 아무것도 띄우지 않는다
  const mini = el('canvas', { width: 16, height: 9 }), mg = mini.getContext('2d', { alpha: false }), monT = el('span', {}), mon = el('button.mon', { type: 'button', onclick: () => goStop() }, mini, monT);
  const say = el('b', {}), clk = el('time', {}), sub = el('span', {}), pg = el('i', {}), spd = el('em', {}), lcd = el('div.read', { role: 'status' }, el('div', {}, say, spd), clk, el('div', {}, pg, sub));
  let live = true; try { live = localStorage.getItem('gbp-mon') !== '0'; } catch { }
  const K = {
    stop: key('big.stop', 'stop', 'End', () => goStop()), pause: key('big.pause', 'hold', 'Space', () => pauseKey()), play: key('big.play', 'play', 'Space', () => playKey()),
    wb: key('seek', 'b10', '←', e => { if (!e.detail) { holdGo(-1, e); holdEnd(); } }), wf: key('seek', 'f10', '→', e => { if (!e.detail) { holdGo(1, e); holdEnd(); } }),
    prev: key('s', 'up', '↑', () => pageKey(-1)), next: key('s', 'dn', '↓', () => pageKey(1)), slow: key('s', 'slow', 'S', () => slowKey()), mark: key('s.mk0', 'mark', 'B', () => addMark()), full: key('s', 'full', 'F', () => fullKey()),
    knob: key('s.led', 'knob', 'C', () => { knob.set(!knob.on); say2(knob.on ? t(knob.app ? 'knobOn' : 'knobWeb') : ''); paint(); }), mon: key('s.led', 'pip', 'L', () => { live = !live; try { localStorage.setItem('gbp-mon', live ? 1 : 0); } catch { } paint(); }),
  };
  for (const [k, d] of [['wb', -1], ['wf', 1]]) { K[k].addEventListener('pointerdown', e => { if (!e.button) holdGo(d, e); }); }
  // 노브 그림. 끌면 끈 만큼 돌고 놓으면 멈춘다. 그냥 누르면 0
  const dial = new Dial({ drag: x => { if (!got || (mode === 'live' && x >= 0)) return showDial(); latch = false; kv = 0; if (x) { shuttle(x); was = false; } else if (shut) { was = false; shuttle(0, true); } showDial(); }, drop: () => { if (shut) { was = false; shuttle(0, true); } showDial(); }, press: () => zeroKey() });
  const pad = el('div.pad', { role: 'toolbar' }, el('div.r1', {}, K.stop, K.pause, K.play), el('div.r2', {}, K.wb, dial.box, K.wf), el('div.r3', {}, K.prev, K.next, K.slow, K.mark, K.full, K.knob, K.mon)), panel = el('div.panel', {}, el('div.look', {}, mon, lcd), pad), foot = el('div.foot', {}, track, panel);
  const knob = new Knob(root, { turn: d => turn(d), press: w => ({ stop: goStop, pause: pauseKey, play: playKey, flip: pressKey, press: zeroKey })[w](), change: () => paint() });
  let tip = '', tipT = 0; function say2(x) { tip = x; clearTimeout(tipT); tipT = setTimeout(() => { tip = ''; paintTime(); }, 5000); paintTime(); }
  // 전체 화면에서 잠깐 보이는 아이콘
  let osdH = 0; function flash(ic, txt = '', hold) { osd.replaceChildren(...(ic ? [icon(ic)] : []), osdT); osd.classList.remove('num'); osdT.textContent = txt; osd.classList.add('on'); clearTimeout(osdH); if (!hold) osdH = setTimeout(() => osd.classList.remove('on'), osd.classList.contains('num') ? 900 : 650); }
  const goStop = () => { if (got && mode !== 'live') flash('live'); goLive(); };
  function pauseKey() { if (!got) return; flash('hold'); if (mode === 'live') pauseNow(); else if (shut) { was = false; shuttle(0, true); } else pauseAt(); }
  function playKey() { if (!got || mode === 'live') return; flash('play'); if (shut) { was = true; shuttle(0, true); } else { if (rate < 1) rate = 1; play(); } }
  function pressKey() { if (mode === 'live' || playing || shut) pauseKey(); else playKey(); }
  // 되감기와 빨리 감기: 처음 누르면 바로 1배로 움직인다. 잇달아 두 번 2배, 세 번 4배, 네 번 8배
  // 짧게 두드리면 그 빠르기로 계속 가고, 길게 누르면 누르는 동안만 간다. 반대쪽을 누르거나 스페이스로 멈춘다. Ctrl 2배, Alt 4배, 둘 다 8배도 된다
  let hold = 0, hp = 0, h0 = 0, hd = 0, hn = 0, latch = false; const rateOf = e => (e.ctrlKey ? 2 : 1) * (e.altKey ? 4 : 1);
  function holdGo(d, e) {
    if (!got || (mode === 'live' && d > 0)) return; const n = performance.now(); if (hold === d) { if (shut) { shuttle(d * Math.max(rateOf(e), 2 ** (hn - 1))); was = false; } return; } if (e.repeat) return;
    if (latch && shut && Math.sign(shut) !== d) { hd = hn = 0; was = false; flash('hold'); return shuttle(0, true); }
    hn = latch && shut ? Math.min(4, Math.log2(Math.abs(shut)) + 2) : d === hd && n - h0 < 450 ? Math.min(4, hn + 1) : 1; latch = false; hd = d; h0 = n; hold = d; hp = mode === 'live' ? lastT : T; shuttle(d * Math.max(rateOf(e), 2 ** (hn - 1))); was = false;
  }
  function holdEnd() { if (!hold) return; const d = hold, short = performance.now() - h0 < 300; hold = 0; if (!shut) return; was = false; if (short && hn > 1) { latch = true; return; } const min = Math.max(ses.frags[0]?.t0 ?? 0, hp + d * 200); flash(d < 0 ? 'b10' : 'f10'); if ((T - min) * d < 0) { halt(); playing = false; at(min); } else shuttle(0, true); }
  // 노브: 돌린 칸이 쌓여 세기가 되고, 세기에 따라 2, 4, 8배로 계속 간다. 돌아올 때는 0 근처의 여유 안에 들면 0으로 맞춘다. 누르면 0
  let kv = 0, kl = 0, kb = 0, kt = 0;
  function turn(d) {
    const n = performance.now(); if (!got || n < kb || (mode === 'live' && d > 0)) return; if (!shut && n - kl > 700) kv = 0; kl = n; const { gap, step } = knob, top = gap + 3 * step; if (shut && !kv) kv = Math.sign(shut) * (gap + step * (Math.max(1, Math.log2(Math.abs(shut))) - 1) + 1); latch = false;
    clearTimeout(kt); kt = setTimeout(() => { if (!shut && kv) { kv = 0; showDial(); } }, 700); const p = kv; kv = Math.max(-top, Math.min(top, kv + d)); const a = Math.abs(kv); if (shut && (a <= gap || (a < Math.abs(p) && a <= gap + 1))) { kb = n + 250; was = false; flash('hold'); return shuttle(0, true); } if (a <= gap) return showDial();
    const k = kv; shuttle(Math.sign(kv) * 2 ** Math.min(3, Math.ceil((a - gap) / step))); was = false; kv = mode === 'live' ? 0 : k; showDial();
  }
  // 노브 그림의 각도: 컨트롤러로 돌린 칸은 그 칸만큼, 그 밖에는 배속만큼
  function showDial() { let a = angle(shut); if (kv && !hold) { const n = Math.abs(kv), g = knob.gap, u = Math.min(3, (n - g) / knob.step), A = [24, 52, 92, 132], i = Math.min(2, Math.floor(u)); a = Math.sign(kv) * (n <= g ? n / g * 20 : A[i] + (A[i + 1] - A[i]) * (u - i)); } else if (rolling && !shut) a = rlD * 24; dial.set(a, shut); }
  function zeroKey() { kv = 0; if (!got || mode === 'live') return; flash('hold'); if (shut) { was = false; shuttle(0, true); } else pauseAt(); }
  function slowKey() { if (!got) return; halt(); setRate(rate === 1 || mode === 'live' ? .5 : rate === .5 ? .25 : 1); flash('slow', rate < 1 ? { .5: '½', .25: '¼' }[rate] + 'x' : ''); }
  function pageKey(d) { if (!got || (mode === 'live' && d > 0)) return; halt(); flash(d < 0 ? 'prev' : 'next'); page(d); }
  // 장면 번호: 뒤에 올 수 있는 번호가 더 있으면 잠깐 기다렸다가, Enter를 누르면 바로 간다. 같은 번호가 여럿이면 가장 나중 것부터, 다시 누를 때마다 그 앞의 것
  let num = '', numT = 0; const byNo = n => { const c = mode === 'live' ? null : cur(), l = ses.visits.filter(v => String(ses.label(v.page)) === n), i = l.indexOf(c?.v); return i < 0 ? l.at(-1) : c.sub > 1 ? c.v : l.at(i - 1); };
  function digit(d) { if (!got || (!num && d === '0') || num.length > 3) return; num += d; const more = ses.visits.some(v => { const l = String(ses.label(v.page)); return l.length > num.length && l.startsWith(num); }); clearTimeout(numT); flash('', num, true); osd.classList.add('num'); numT = setTimeout(goNum, more ? 900 : byNo(num) ? 0 : 500); }
  function goNum() { clearTimeout(numT); const v = byNo(num), n = num; num = ''; if (v) { halt(); playing = false; see(cells().find(c => c.v === v) || v); } flash(v ? '' : 'x', n); osd.classList.add('num'); if (!v) say2(t('noScene', { n })); }
  function fullKey() { if (opt.full) opt.full(); else if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen?.().catch(() => { }); }
  // 출력 화면: 다른 모니터에는 화면만, 여기에는 컨트롤 패널
  let outBtn, scr = { list: [], on: false }, outFx = true, vf = 0, df = 0; try { outFx = localStorage.getItem('gbp-outfx') !== '0'; } catch { }
  const out = new Out({ change: () => { outFace(); dlg?.paint(); },
    src: () => !crisp.hidden && crisp.naturalWidth ? { node: crisp, w: crisp.naturalWidth, h: crisp.naturalHeight, key: 'c' + cok } : !video.hidden && video.videoWidth ? { node: video, w: video.videoWidth, h: video.videoHeight, key: 'v' + vf } : got && !pic.hidden ? { node: pic, w: pic.width, h: pic.height, key: 'p' + df } : null,
    look: () => { const f = outFx && fx, o = outFx && osd.classList.contains('on') && !osd.classList.contains('num') ? osd.innerHTML : ''; return { state: root.dataset.state, fx: f, osd: o, id: root.dataset.state + f + o }; } });
  const vframe = () => { vf++; video.requestVideoFrameCallback(vframe); }; video.requestVideoFrameCallback?.(vframe); video.addEventListener('seeked', () => vf++);
  function outFace() { if (!outBtn) return; outBtn.firstChild.data = out.on ? t('outOn', { n: out.n }).trim() : t('out'); outBtn.setAttribute('aria-pressed', out.on); outBtn.title = t(out.on ? 'h_outOff' : 'h_out'); }
  async function outTo(id) { const s = scr.list.find(s => s.id === id); if (!s || s.here || !await window.gbpOut.use(id)) return; if (!out.open(s.n)) say2(t('outNo')); await outRead(); }
  async function outRead() { if (window.gbpOut) scr = await window.gbpOut.screens().catch(() => scr); dlg?.paint(); }
  function outEnd() { out.close(); window.gbpOut?.off(true).then(outRead); }
  async function outKey() { if (out.on) return outEnd(); if (!window.gbpOut) { say2(t(out.open() ? 'outMove' : 'outNo')); return; } await outRead(); const l = scr.list.filter(s => !s.here), s = l.find(s => s.saved) || (l.length === 1 ? l[0] : null); if (s) outTo(s.id); else { say2(t(l.length ? 'outPick' : 'outOne')); if (l.length && !dlg) sets(); } }
  async function outAuto() { await outRead(); const s = scr.on && scr.list.find(s => s.saved && !s.here); if (s && !out.on) outTo(s.id); }
  if (window.gbpOut) { window.gbpOut.on(w => { if (w === 'gone' || w === 'same') { out.close(); say2(t(w === 'gone' ? 'outGone' : 'outSame')); outRead(); } else outAuto(); }); outAuto(); }
  const splitSel = d => { const s = el('select', { 'aria-label': t('split'), onchange: () => { split = +s.value; try { localStorage.setItem('gbp-split', split); } catch { } paint(); d.paint(); } }, ...[1, 3, 5, 10, 0].map(n => el('option', { value: n }, n ? t('mins', { n }) : t('noSplit')))); s.dataset.k = 'split'; s.value = split; return s; };
  const outRows = () => !window.gbpOut ? [row(t('outT'), t('outWeb'), act('outw', t(out.on ? 'outOff' : 'outOpen'), () => outKey()))] : [row(t('outT'), t(scr.list.length > 1 ? 'outS' : 'outOne'), scr.list.length > 1 ? act('nums', t('outNums'), () => window.gbpOut.show()) : ''), ...(scr.list.length > 1 ? scr.list.map(s => s.here ? row(t('outN', { n: s.n }), `${s.w}×${s.h}, ` + t('outHere')) : toggle('o' + s.id, t('outN', { n: s.n }), `${s.w}×${s.h}`, out.on && out.n === s.n, v => v ? outTo(s.id) : outEnd())) : [])].map((n, i) => { if (i) n.classList.add('sub'); return n; });
  const bar = el('div.top', {}); function topBar() { bar.replaceChildren(brand(), el('small', {}, opt.ver || ''), el('div.hints', { 'aria-hidden': 'true' }, ...[['1 2 3', 'kh_num'], ['← →', 'kh_tap'], ['Ctrl + ← →', '2x'], ['Alt + ← →', '4x'], ['Esc', 'kh_esc']].map(([k, n]) => el('span', {}, el('kbd', {}, k), n[0] === 'k' ? t(n) : n))), outBtn = act('out', '', () => outKey(), '.sm.outb', 'O'), tipBtn(), act('sets', t('sets'), () => sets(), '.sm', 'G'), act('leave', t('leave'), () => sets(true), '.sm', 'Q')); outFace(); }
  let fx = true; try { fx = localStorage.getItem('gbp-fx') !== '0'; } catch { } root.classList.toggle('fx', fx);
  let dlg = null, armed = false; function sets(cut) {
    if (cut && dlg && armed) return opt.conn?.leave(); if (knob.dlg) knob.shut(); armed = !!cut; if (cut && dlg) return dlg.paint();
    outRead(); dlg = sheet(root, t('sets'), d => { const c = opt.conn?.info() || {}; return [
      row(c.name || t('hostPc'), c.addr, act('leave', t(armed ? 'leaveS' : 'leave'), () => { if (armed) return opt.conn?.leave(); armed = true; d.paint(); }, armed ? '.red' : '', 'Q')), toggle('keep', t('keepH'), c.off ? t('keepOff') : t('keepHS'), !!c.kept, async v => { await opt.conn?.keep(v); d.paint(); }),
      toggle('mon', t('h_mon'), '', live, () => { K.mon.click(); d.paint(); }), toggle('fx', t('fx'), t('fxS'), fx, v => { fx = v; root.classList.toggle('fx', fx); try { localStorage.setItem('gbp-fx', fx ? 1 : 0); } catch { } d.paint(); }),
      row(t('split'), t('splitS'), splitSel(d)), ...outRows(), toggle('outfx', t('outFx'), t('outFxS'), outFx, v => { outFx = v; try { localStorage.setItem('gbp-outfx', v ? 1 : 0); } catch { } d.paint(); }), row(t('learn'), t('learnS'), act('learn', t('learnB'), () => { d.close(); knob.learn(); })), langRow() ]; }); dlg.onclose = () => { dlg = null; armed = false; };
  }
  root.classList.add('gbp', 'viewer'); root.replaceChildren(bar, stage, foot);

  const player = new Player(video, ses, link, (t, edge) => { T = t; if (edge && rate >= 1 && nowT() - t < 1500) return goLive(); if (edge) { pauseAt(); return; } showStill(); paintTime(); });
  const speed0 = () => shut || (playing ? rate : 0);
  let fragAt = 0; const dry = () => ses.frags.length > 0 && performance.now() - fragAt > 2000; player.dry = dry; // 발표 PC가 끊겨 녹화가 더 오지 않음: 시각도 녹화 끝에서 선다
  const nowT = () => host() === 'on' && !dry() ? Math.max(ses.end(), live0 + (performance.now() - wall0)) : ses.end();
  // 목록의 칸. 긴 영상은 몇 분마다 나눈다
  let split = 5, items = []; const folded = new Set(); try { const n = +(localStorage.getItem('gbp-split') ?? 5); if ([0, 1, 3, 5, 10].includes(n)) split = n; } catch { }
  const cells = () => items = ses.cells(split, folded), name = c => ses.label(c.v.page) + (c.sub ? '-' + c.sub : ''), cellAt = t => { let r = null; for (const c of items) { if (c.t0 <= t) r = c; else break; } return r || items[0] || null; };
  const host = () => ses.state, cur = () => mode === 'live' ? items.at(-1) : cellAt(T);
  function tell() { link.send({ t: 'see', mode: mode === 'live' ? 'live' : playing ? 'play' : 'pause' }); }

  // ── 움직임 ──
  function enter() { if (mode === 'live') mode = 'back'; }
  function pauseNow() { if (!got) return; enter(); playing = false; T = lastT; video.hidden = true; pic.hidden = false; showStill(); tell(); paint(); }
  function pauseAt() { halt(); playing = false; player.stop(); showStill(); tell(); paint(); }
  function halt() { clearInterval(st0); st0 = 0; shut = 0; clearTimeout(rlT); rolling = false; latch = false; kv = 0; }
  function goLive() { halt(); mode = 'live'; rate = 1; playing = false; player.stop(); video.hidden = crisp.hidden = true; pic.hidden = false; busy = false; ask++; if (last) draw(last); tell(); paint(); reveal(strip, strip.lastElementChild); }
  async function at(x) { // 그 순간으로
    if (!ses.frags.length && !ses.visits.length) return; halt(); enter(); const lo = Math.max(ses.from, ses.frags[0]?.t0 ?? ses.visits[0]?.t0 ?? 0); if (x >= nowT() - 120) return goLive(); T = Math.max(lo, x); const my = ++ask; if (playing) player.stop();
    showStill(); paint(); const w = setTimeout(() => { if (my === ask && !stillNow()) { busy = true; paintTime(); } }, 250);
    const ok = await player.seek(T).catch(() => false); clearTimeout(w); if (my !== ask || mode === 'live') return; busy = false;
    if (ok) { video.hidden = false; pic.hidden = true; ratio(video.videoWidth, video.videoHeight); if (playing) player.play(rate); } else playing = false;
    showStill(); paint(); tell();
  }
  function play() { if (mode === 'live') return; playing = true; if (rate >= 1 && nowT() - T < 700) return goLive(); at(T); }
  // 조그: 배속 x로 찾기. 1배 이하 앞으로는 재생기로 부드럽게, 나머지는 건너뛰며 보여 준다
  let busy = false, shut = 0, was = false, st0 = 0, sT = 0, busySeek = false;
  function shuttle(x, end) {
    if (!got) return; if (end) { if (!shut && !st0) return; const p = was; halt(); if (mode !== 'live') { playing = false; player.stop(); if (p) { playing = true; } at(T); } return; }
    if (x === shut) return; if (!st0 && x) { was = mode !== 'live' && playing; if (mode === 'live') { if (x > 0) return; pauseNow(); } playing = false; player.stop(); sT = T; let p = performance.now(); st0 = setInterval(async () => { const n = performance.now(), d = n - p; p = n; if (!shut) return; const lo = ses.frags[0]?.t0 ?? 0; sT = Math.max(lo, sT + d * shut); if (sT <= lo && shut < 0) { was = false; T = sT; flash('b10'); return shuttle(0, true); } if (sT >= nowT() - 150) { clearInterval(st0); st0 = 0; shut = 0; flash('live'); return goLive(); } T = sT; paintTime(); if (busySeek) return; busySeek = true; crisp.hidden = true; const ok = await player.seek(sT).catch(() => false); busySeek = false; if (ok && mode !== 'live') { video.hidden = false; pic.hidden = true; ratio(video.videoWidth, video.videoHeight); } }, 40); }
    shut = x; if (x) flash(x < 0 ? 'b10' : 'f10', label(x), true); paint();
  }
  // 휠: 한 칸씩 굴린 만큼 옮긴다. 빨리 굴릴수록 한 칸이 커지고, 멈추면 그 자리에 선다
  const label = x => { const a = Math.abs(x); return a > 1 ? a + 'x' : ''; };
  let rolling = false, rlT = 0, rlN = 0, rlG = 400, rlB = false, rlD = 0;
  function roll(d) {
    if (!got) return; if (mode === 'live') { if (d > 0) return; pauseNow(); } if (shut) halt(); if (playing) { playing = false; player.stop(); }
    const n = performance.now(); rlG = rolling ? rlG * .4 + Math.min(400, n - rlN) * .6 : 400; rlN = n; rolling = true; const step = Math.min(8000, 200 * Math.max(1, (200 / Math.max(15, rlG)) ** 1.5));
    const x = Math.max(ses.from, ses.frags[0]?.t0 ?? ses.visits[0]?.t0 ?? 0, T + d * step); if (d > 0 && x >= nowT() - 150) { flash('live'); return goLive(); }
    T = x; rlD = d; flash(d < 0 ? 'b10' : 'f10', '', true); paint(); rollTo(); clearTimeout(rlT); rlT = setTimeout(() => { flash(d < 0 ? 'b10' : 'f10'); at(T); }, 200);
  }
  async function rollTo() { if (rlB) return; rlB = true; let x; do { x = T; const ok = await player.seek(x).catch(() => false); if (ok && mode !== 'live') { crisp.hidden = true; video.hidden = false; pic.hidden = true; ratio(video.videoWidth, video.videoHeight); } } while (rolling && T !== x); rlB = false; }
  function page(d) { cells(); const i = items.indexOf(cur()); if (i < 0) return; const n = items[i + d]; if (n) see(n); else if (d > 0) goLive(); }
  const see = v => { if (v.sub > 1) return at(v.t0 + 1); const s = ses.stills.find(s => s.t0 >= v.t0 && (v.t1 == null || s.t0 < v.t1)); at(playing ? v.t0 : s ? s.t0 + 1 : v.t0 + 400); };
  function setRate(r) { rate = r; if (mode === 'live') { if (r < 1) { pauseNow(); playing = true; at(Math.max(0, lastT - 5000)); } } else if (playing) player.play(r); else { playing = true; at(T); } paint(); }

  // 멈춘 순간에 또렷한 페이지 그림이 있으면 그것을 겹친다
  const stillNow = () => mode !== 'live' && !playing && !shut && !rolling ? ses.stillAt(T) : null; let cid = 0, cok = 0; // cok: 다 받아서 보여도 되는 그림
  function showStill() { const s = stillNow(), id = s && ses.shots.has(s.shot) ? s.shot : 0; if (!id) { cid = 0; crisp.hidden = true; return; } if (cid === id) { crisp.hidden = cok !== id; return; } cid = id; crisp.hidden = true; link.pic(id, 'full').then(async u => { if (cid !== id || !u) return; cok = 0; crisp.src = u; await crisp.decode().catch(() => { }); if (cid === id && stillNow()?.shot === id) { cok = id; crisp.hidden = false; ratio(crisp.naturalWidth, crisp.naturalHeight); } }).catch(() => { }); }

  // ── 그림 ──
  const ratio = (w, h) => { if (w && h) film.style.setProperty('--ar', w / h); };
  function draw(b) { if (pic.width !== b.width || pic.height !== b.height) { pic.width = b.width; pic.height = b.height; } ratio(b.width, b.height); g.drawImage(b, 0, 0); df++; }
  function drawMini() { if (mon.hidden || !last || root.classList.contains('fs')) return; const w = 480, h = Math.round(480 * last.height / last.width); if (mini.width !== w || mini.height !== h) { mini.width = w; mini.height = h; } mg.imageSmoothingQuality = 'high'; mg.drawImage(last, 0, 0, w, h); }
  let line = 0;
  link.on(async e => {
    if (e.t === 'frame') {
      const b = e.bmp || await createImageBitmap(new Blob([e.buf], { type: e.type })).catch(() => null);
      if (b && e.seq > shown) { shown = e.seq; if (last && last !== b) last.close?.(); last = b; lastT = Math.max(lastT, e.at); if (mode === 'live') draw(b); drawMini(); opt.onDraw?.(e); if (!got) { got = true; paint(); } const n = link.now?.(), l = e.still || n == null ? null : n - e.at; if (l != null && l > 0 && l < 5000) { e.lag = l; lag = lag == null ? l : lag * .6 + l * .4; if (mode === 'live') paintTime(); } }
      link.send({ t: 'ack', seq: e.seq });
    } else if (e.t === 'ev') { const n = items.length; ses.apply(e.e); if (e.e.k === 'frag') fragAt = performance.now(); if (e.e.k === 'reset') { fresh(); } if (e.e.k === 'frag' || e.e.k === 'still' || e.e.k === 'stillEnd' || e.e.k === 'step') return e.e.k === 'step' ? paint() : lazy(); paint(); if (items.length !== n && mode === 'live') reveal(strip, strip.lastElementChild); }
    else if (e.t === 'dump') { ses.load(e.d); fragAt = performance.now(); if (mode === 'live') lastT = ses.end(); paint(); reveal(strip, strip.lastElementChild); }
    else if (e.t === 'clock') { live0 = e.now; wall0 = performance.now(); paintTime(); }
    else if (e.t === 'up') { up = true; shown = 0; paint(); } else if (e.t === 'down') { up = false; lag = null; paint(); }
  });
  function fresh() { if (mode !== 'live') goLive(); got = false; last = null; lastT = 0; shown = 0; marks = []; player.job++; player.have.clear(); player.epoch = 0; g.clearRect(0, 0, pic.width, pic.height); }
  let lz; const lazy = () => { lz ||= setTimeout(() => { lz = 0; paintTime(); }, 200); };

  // ── 글과 단추 ──
  const state = () => !up ? 'off' : mode !== 'live' ? shut || rolling ? 'seek' : playing ? rate < 1 ? 'slow' : 'play' : 'pause' : host() === 'cover' ? 'cover' : host() === 'on' ? 'live' : 'wait';
  function paint() {
    const s = state(), back = mode !== 'live'; root.dataset.state = s; root.dataset.back = back;
    say.textContent = t('s' + s[0].toUpperCase() + s.slice(1)); const lit = !got || s === 'off' ? '' : !back ? 'stop' : shut || rolling ? '' : playing ? 'play' : 'pause';
    for (const k in K) face(K[k], t('k_' + k), t('h_' + k)); for (const k of ['stop', 'pause', 'play']) K[k].setAttribute('aria-pressed', lit === k);
    const cant = back ? '' : 'play wf next'; for (const k in K) K[k].disabled = k === 'mon' || k === 'knob' || k === 'full' ? false : !got || cant.split(' ').includes(k);
    K.wb.setAttribute('aria-pressed', shut < 0); K.wf.setAttribute('aria-pressed', shut > 0); K.slow.setAttribute('aria-pressed', back && playing && rate < 1); K.mon.setAttribute('aria-pressed', live); K.knob.setAttribute('aria-pressed', knob.on); dial.box.setAttribute('aria-disabled', !got); dial.box.setAttribute('aria-label', t('dial')); dial.box.title = t('dialS'); showDial(); knob.label();
    note.hidden = got || back; note.replaceChildren(el('p', {}, s === 'cover' ? t('dCover') : s === 'off' ? t('dOff') : t('dWait'))); lost.hidden = s !== 'off' || !got;
    mon.hidden = !live; mon.title = t('pip'); mon.setAttribute('aria-label', t('pip')); monT.textContent = t('sLive'); panel.classList.toggle('nomon', !live); drawMini();
    hint.textContent = t('empty'); hint.hidden = !!ses.visits.length; strip.setAttribute('aria-label', t('reel')); isFs();
    reel(strip, cells(), v => { const im = el('img', { alt: '', draggable: false }), n = el('button.cell', { type: 'button' }, im, el('b', {}), el('i', {}), el('u', {}), el('em', {}), el('button.fold', { type: 'button', onpointerdown: e => e.stopPropagation(), onclick: e => { e.stopPropagation(); const k = n._v.v.id; folded.has(k) ? folded.delete(k) : folded.add(k); paint(); } })); n.onclick = e => { if (n._drag) return; if (!e.detail) return see(n._v); }; return n; }, (n, v) => {
      n._v = v; if (n._s !== v.shot) { n._s = v.shot; link.pic(v.shot, 'thumb').then(u => { if (u && n._s === v.shot) n.firstChild.src = u; }).catch(() => { }); }
      n.children[1].textContent = name(v); n.classList.toggle('seg', !!v.sub); n.classList.toggle('seg1', v.sub === 1); const fd = n.children[5]; fd.hidden = v.n === 1 || v.sub > 1; if (!fd.hidden) { const x = v.sub ? '−' : '+' + v.n; if (fd.textContent !== x) { fd.textContent = x; fd.title = t(v.sub ? 'fold' : 'unfold', { n: v.n }); } } const now = v.t1 == null && host() !== 'wait'; n.classList.toggle('now', now); n.classList.toggle('on', v === cur()); n.children[2].textContent = now ? t('now') : clock(v.t0);
      n.setAttribute('aria-label', t('page', { n: name(v) }) + ', ' + clock(v.t0) + (now ? ', ' + t('now') : ''));
      n.children[3].replaceChildren(...v.v.steps.filter(x => x >= v.t0 && (v.t1 == null || x < v.t1)).map(x => { const d = el('s', {}); d._t = x; return d; }), ...marks.filter(m => cellAt(m.t) === v).map(m => { const d = el('button.mk', { type: 'button', title: t('mark') + ' ' + clock(m.t), onclick: e => { e.stopPropagation(); openMark(m); }, onpointerdown: e => e.stopPropagation() }, icon('mark')); d._t = m.t; return d; }));
    }); paintTime();
  }
  const len = v => (v.t1 ?? Math.max(nowT(), v.t0 + 1000)) - v.t0;
  function paintTime() {
    const s = state(), back = mode !== 'live', d = nowT() - T, x = speed0(), cv = cur();
    clk.textContent = got || back ? clock(back ? T : nowT()) : '--:--'; pg.textContent = cv ? t('page', { n: name(cv) }) : ''; spd.textContent = back && x && x !== 1 && (Math.abs(x) < 1 || label(x)) ? (x < 0 ? '◀ ' : '▶ ') + (Math.abs(x) < 1 ? { .25: '¼', .5: '½' }[Math.abs(x)] : Math.abs(x)) + 'x' : '';
    sub.textContent = tip ? tip : busy ? t('loading') : s === 'live' ? (lag != null ? t('dLive', { n: Math.max(.01, lag / 1000).toFixed(2) }) : t('dLive0')) : back ? t('dBack', { n: span(d) }) : t({ cover: 'dCover', wait: 'dWait', off: 'dOff' }[s]);
    const c = cur();
    for (const n of strip.children) { const v = n._v; if (!v) continue; const L = len(v); for (const x of n.children[3].children) x.style.left = Math.min(98, (x._t - v.t0) / L * 100) + '%'; const on = v.id === c?.id; if (on !== n.classList.contains('on')) n.classList.toggle('on', on); n.style.setProperty('--p', on ? (back ? Math.max(0, Math.min(100, (T - v.t0) / L * 100)) : 100) + '%' : '0%'); if (on && back && playing) reveal(strip, n); }
  }
  setInterval(() => { if (up && root.isConnected && !root.closest('[hidden]') && ses.visits.length) paintTime(); }, 500);

  // 시간 막대 끌기
  let drag = false, dn = null; const pos = e => { const cells = [...strip.children]; for (const n of cells) { const r = n.getBoundingClientRect(); if ((e.clientY < r.bottom + 3 && e.clientX < r.right + 3) || n === cells.at(-1)) { const v = n._v; return v.t0 + Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * len(v); } } };
  strip.addEventListener('pointerdown', e => { if (!ses.visits.length || e.button) return; dn = { x: e.clientX, id: e.pointerId, touch: e.pointerType === 'touch' }; drag = false; });
  strip.addEventListener('pointermove', e => { if (!dn) return; if (!drag && Math.abs(e.clientX - dn.x) > 5) { if (dn.touch) { dn = null; return; } drag = true; strip.setPointerCapture(dn.id); } if (drag) { if (playing) { playing = false; player.stop(); } const x = pos(e); if (x != null) at(Math.min(x, nowT() - 200)); } });
  strip.addEventListener('pointerup', e => { if (!dn) return; const was = drag, n = e.target.closest?.('.cell'); dn = null; drag = false; if (was || !n) return; const v = n._v, r = n.getBoundingClientRect(), f = (e.clientX - r.left) / r.width; if (!n.classList.contains('on') && f < .5) see(v); else at(pos(e)); });
  strip.addEventListener('pointercancel', () => { dn = null; drag = false; });

  function addMark() { if (!got) return; if (mode === 'live') pauseNow(); else if (playing) pauseAt(); const m = marks.find(m => Math.abs(m.t - T) < 40); if (m) marks = marks.filter(x => x !== m); else marks.push({ t: T }); paint(); }
  async function openMark(m) { playing = false; player.stop(); await at(m.t); }

  // 휠로 세밀하게 찾기
  let wheel = 0, wheelN = 0; stage.addEventListener('wheel', e => { if (!got) return; e.preventDefault(); const n = performance.now(), d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 100 : 1); if (n - wheelN > 300 || Math.sign(d) !== Math.sign(wheel)) wheel = 0; wheelN = n; wheel += d; while (Math.abs(wheel) >= 90) { const k = Math.sign(wheel); wheel -= k * 100; if (Math.abs(wheel) < 10) wheel = 0; roll(k); if (Math.sign(wheel) !== k) wheel = 0; } }, { passive: false });
  stage.addEventListener('dblclick', () => fullKey());
  const isFs = () => { const on = document.fullscreenElement === root || root.classList.contains('isfull'); if (on && !root.classList.contains('fs')) osd.classList.remove('on'); root.classList.toggle('fs', on); }; document.addEventListener('fullscreenchange', () => { isFs(); drawMini(); });
  let idle; const wake = () => { root.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => root.classList.add('idle'), 1500); }; root.addEventListener('pointermove', wake); root.addEventListener('pointerdown', wake);
  const MAP = { ' ': pressKey, End: goStop, s: slowKey, b: addMark, ArrowUp: () => pageKey(-1), ArrowDown: () => pageKey(1), PageUp: () => pageKey(-1), PageDown: () => pageKey(1), l: () => K.mon.click(), c: () => K.knob.click(), f: fullKey, o: outKey, g: () => sets(), q: () => sets(true),
    Escape: () => root.classList.contains('fs') ? fullKey() : mode !== 'live' && goStop() }, HOLD = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'], SIDE = { ArrowLeft: -1, ArrowRight: 1 };
  // 한글 자판이어도 같은 자리의 글쇠로 읽는다
  const named = e => /^Key[A-Z]$/.test(e.code) ? e.code[3].toLowerCase() : e.code === 'Space' ? ' ' : e.key.length === 1 ? e.key.toLowerCase() : e.key;
  window.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || root.closest('[hidden]') || !root.isConnected || (opt.scope && !opt.scope()) || (!sheetOpen() && knob.key(e))) return; if (sheetOpen()) { const k = named(e); if (!e.ctrlKey && !e.altKey && !e.metaKey && !e.repeat && (k === 'q' || k === 'g')) { e.preventDefault(); k === 'q' ? sets(true) : dlg?.close(); } return; }
    if (e.key === 'Alt') e.preventDefault(); // 윈도우 메뉴로 넘어가지 않게
    if (hold && /^(Control|Alt)$/.test(e.key)) return holdGo(hold, e); if (SIDE[e.key] && !/^Numpad/.test(e.code) && !e.metaKey && !e.shiftKey) { e.preventDefault(); return holdGo(SIDE[e.key], e); } if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (/^(Numpad|Digit)\d$/.test(e.code)) { e.preventDefault(); if (!e.repeat) digit(e.code.at(-1)); return; } if (num && /Enter$/.test(e.code)) { e.preventDefault(); return goNum(); }
    const k = named(e), f = MAP[k]; if (!f) return; e.preventDefault(); if (!e.repeat || HOLD.includes(k)) f();
  });
  window.addEventListener('keyup', e => { if (e.key === 'Alt' && root.isConnected) e.preventDefault(); if (hold && /^(Control|Alt)$/.test(e.key)) holdGo(hold, { ctrlKey: e.ctrlKey, altKey: e.altKey }); else if (SIDE[e.key] === hold) holdEnd(); });
  for (const k of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(k, holdEnd);
  onLang(() => { topBar(); paint(); dlg?.paint(); }); topBar(); paint();
  return { ses, goLive, at, pauseNow, play, page, setRate, holdGo, holdEnd, roll, turn, sets, nowT, out, outKey, dial, digit, knob, player, video, get mode() { return mode; }, get T() { return T; }, get lag() { return lag; }, get state() { return state(); } };
}
