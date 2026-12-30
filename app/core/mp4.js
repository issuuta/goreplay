// 압축된 영상 조각을 MP4(fragmented)로 묶는다. 시각 단위는 밀리초.
const u8 = (...a) => new Uint8Array(a), u16 = n => u8(n >> 8 & 255, n & 255), u32 = n => u8(n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255);
const u64 = n => cat(u32(Math.floor(n / 2 ** 32)), u32(n >>> 0)), str = s => new TextEncoder().encode(s), zero = n => new Uint8Array(n);
export function cat(...a) { let n = 0; for (const x of a) n += x.length; const o = new Uint8Array(n); n = 0; for (const x of a) { o.set(x, n); n += x.length; } return o; }
const box = (t, ...a) => { const b = cat(...a); return cat(u32(b.length + 8), str(t), b); }, fbox = (t, v, f, ...a) => box(t, u32(v * 2 ** 24 + f), ...a);
const M = cat(u32(65536), zero(12), u32(65536), zero(12), u32(0x40000000));

const PRI = { bt709: 1, bt470bg: 5, smpte170m: 6, bt2020: 9, smpte432: 12 }, TRC = { bt709: 1, smpte170m: 6, linear: 8, 'iec61966-2-1': 13 }, MAT = { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6, 'bt2020-ncl': 9 };
export function initSegment({ codec, description, width, height, color }, duration = 0) {
  const cp = PRI[color?.primaries] ?? 1, tc = TRC[color?.transfer] ?? 1, mc = MAT[color?.matrix] ?? 1, fr = color?.fullRange ? 1 : 0;
  const vp9 = codec.startsWith('vp09'), p = codec.split('.');
  const conf = vp9 ? fbox('vpcC', 1, 0, u8(+p[1], +p[2], (+p[3] << 4) | (1 << 1) | fr, cp, tc, mc), u16(0)) : box('avcC', new Uint8Array(description));
  const entry = box(vp9 ? 'vp09' : 'avc1', zero(6), u16(1), zero(16), u16(width), u16(height), u32(0x480000), u32(0x480000), u32(0), u16(1), zero(32), u16(24), u16(0xffff), conf, box('colr', str('nclx'), u16(cp), u16(tc), u16(mc), u8(fr << 7)));
  const stbl = box('stbl', fbox('stsd', 0, 0, u32(1), entry), fbox('stts', 0, 0, u32(0)), fbox('stsc', 0, 0, u32(0)), fbox('stsz', 0, 0, u32(0), u32(0)), fbox('stco', 0, 0, u32(0)));
  const minf = box('minf', fbox('vmhd', 0, 1, zero(8)), box('dinf', fbox('dref', 0, 0, u32(1), fbox('url ', 0, 1))), stbl);
  const mdia = box('mdia', fbox('mdhd', 0, 0, zero(8), u32(1000), u32(0), u16(0x55c4), u16(0)), fbox('hdlr', 0, 0, u32(0), str('vide'), zero(12), str('GoReplay\0')), minf);
  const trak = box('trak', fbox('tkhd', 0, 3, zero(8), u32(1), u32(0), u32(duration), zero(8), u16(0), u16(0), u16(0), u16(0), M, u32(width * 65536), u32(height * 65536)), mdia);
  const mvhd = fbox('mvhd', 0, 0, zero(8), u32(1000), u32(duration), u32(65536), u16(256), zero(10), M, zero(24), u32(2));
  const mvex = box('mvex', ...(duration ? [fbox('mehd', 0, 0, u32(duration))] : []), fbox('trex', 0, 0, u32(1), u32(1), u32(0), u32(0), u32(0)));
  return cat(box('ftyp', str('iso5'), u32(512), str('iso5iso6mp41')), box('moov', mvhd, trak, mvex));
}
// samples: [{data, dur, key}], t0: 첫 장면의 시각
export function fragment(seq, t0, samples) {
  const run = off => fbox('trun', 0, 0x701, u32(samples.length), u32(off), ...samples.map(s => cat(u32(s.dur), u32(s.data.length), u32(s.key ? 0x02000000 : 0x01010000))));
  const moof = off => box('moof', fbox('mfhd', 0, 0, u32(seq)), box('traf', fbox('tfhd', 0, 0x20000, u32(1)), fbox('tfdt', 1, 0, u64(t0)), run(off)));
  return cat(moof(moof(0).length + 8), box('mdat', ...samples.map(s => s.data)));
}
export const mimeOf = codec => `video/mp4; codecs="${codec}"`;
