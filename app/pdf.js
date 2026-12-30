// 페이지 그림을 PDF 한 부로 묶는다.
exports.pdf = pages => {
  const out = [], off = []; let n = 0; const w = b => { b = Buffer.isBuffer(b) ? b : Buffer.from(b, 'latin1'); out.push(b); n += b.length; }, obj = (i, ...b) => { off[i] = n; w(`${i} 0 obj\n`); b.forEach(w); w('\nendobj\n'); };
  w('%PDF-1.5\n%\xE2\xE3\xCF\xD3\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => 3 + i * 3 + ' 0 R').join(' ')}]>>`);
  pages.forEach((p, i) => { const a = 3 + i * 3, W = 960, H = Math.round(960 * p.h / p.w * 100) / 100, c = `q ${W} 0 0 ${H} 0 0 cm /I Do Q`; obj(a, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I ${a + 2} 0 R>>>>/Contents ${a + 1} 0 R>>`); obj(a + 1, `<</Length ${c.length}>>stream\n${c}\nendstream`); obj(a + 2, `<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.jpg.length}>>stream\n`, p.jpg, '\nendstream'); });
  const x = n, t = off.length; w(`xref\n0 ${t}\n0000000000 65535 f \n` + off.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer<</Size ${t}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`); return Buffer.concat(out);
};
