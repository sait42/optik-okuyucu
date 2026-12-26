// Optik okuma motoru — saf JavaScript, bağımlılık yok. Tarayıcıda ve Node'da çalışır.
// readForm(img, template, opts) : img = {width,height,data(RGBA Uint8)}
(function (root) {
  const DEF = { sikSayisi: 5, markMin: 0.30, softMin: 0.14, detMax: 1800, pxmm: 5, minKeskinlik: 0.0 };

  function gray(img) {
    const n = img.width * img.height, g = new Uint8Array(n), d = img.data;
    for (let i = 0, j = 0; i < n; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
    return g;
  }
  function downscale(g, w, h, s) {
    if (s >= 1) return { g, w, h };
    const nw = Math.round(w * s), nh = Math.round(h * s), o = new Uint8Array(nw * nh), f = 1 / s;
    for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
      const x0 = Math.floor(x * f), x1 = Math.min(w, Math.floor((x + 1) * f)), y0 = Math.floor(y * f), y1 = Math.min(h, Math.floor((y + 1) * f));
      let sum = 0, c = 0;
      for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) { sum += g[yy * w + xx]; c++; }
      o[y * nw + x] = c ? sum / c : 255;
    }
    return { g: o, w: nw, h: nh };
  }

  // Yerel eşikleme + bağlantılı bileşenler -> kare benzeri koyu bileşenler
  function findSquares(g, w, h) {
    const I = new Float64Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) { let r = 0; for (let x = 0; x < w; x++) { r += g[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + r; } }
    const k = Math.round(0.06 * Math.max(w, h)), bin = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - k), y1 = Math.min(h, y + k + 1);
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - k), x1 = Math.min(w, x + k + 1);
        const s = I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0];
        const m = s / ((x1 - x0) * (y1 - y0));
        bin[y * w + x] = g[y * w + x] < m * 0.62 ? 1 : 0;
      }
    }
    const lab = new Int32Array(w * h), out = [], st = [];
    for (let i = 0; i < w * h; i++) {
      if (!bin[i] || lab[i]) continue;
      const id = out.length + 1; lab[i] = id; st.length = 0; st.push(i);
      const px = [];
      while (st.length) {
        const p = st.pop(); px.push(p);
        const x = p % w, y = (p / w) | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const q = ny * w + nx; if (bin[q] && !lab[q]) { lab[q] = id; st.push(q); }
        }
      }
      out.push(px);
    }
    const res = [];
    for (const px of out) {
      const A = px.length; if (A < 20 || A > 30000) continue;
      let sx = 0, sy = 0; const xs = new Float64Array(A), ys = new Float64Array(A);
      for (let i = 0; i < A; i++) { xs[i] = px[i] % w; ys[i] = (px[i] / w) | 0; sx += xs[i]; sy += ys[i]; }
      const cx = sx / A, cy = sy / A; let best = 1e18, bw = 0, bh = 0;
      for (let a = 0; a < 90; a += 5) {
        const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180);
        let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
        for (let i = 0; i < A; i++) { const u = (xs[i] - cx) * c + (ys[i] - cy) * s, v = -(xs[i] - cx) * s + (ys[i] - cy) * c; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
        const ar = (u1 - u0 + 1) * (v1 - v0 + 1); if (ar < best) { best = ar; bw = u1 - u0 + 1; bh = v1 - v0 + 1; }
      }
      let md = 0; for (let i = 0; i < A; i++) { const d2 = (xs[i] - cx) ** 2 + (ys[i] - cy) ** 2; if (d2 > md) md = d2; }
      const fill = A / best, asp = bw / bh, rr = (Math.sqrt(md) + 0.5) / Math.sqrt(A);
      if ((fill >= 0.84 || (fill >= 0.78 && rr >= 0.70)) && asp > 0.7 && asp < 1.43) res.push({ cx, cy, area: A, size: Math.sqrt(A) });
    }
    return res;
  }

  // Köşe gruplarını geometriye göre bul: olası çözümleri (en geniş dörtgenden başlayarak) döndürür
  function locateMarkers(sq, tpl) {
    const N = sq.length; if (N < (tpl.ref ? 4 : 9)) return { err: 'isaret_az' };
    const used = new Array(N).fill(false), groups = [];
    for (let i = 0; i < N; i++) {
      if (used[i]) continue; const g = [sq[i]]; used[i] = true;
      for (let q = 0; q < g.length; q++) for (let j = 0; j < N; j++) {
        if (used[j]) continue; const a = g[q], b = sq[j], r = a.size / b.size;
        if (r > 0.75 && r < 1.34 && Math.hypot(a.cx - b.cx, a.cy - b.cy) < 2.4 * Math.max(a.size, b.size)) { used[j] = true; g.push(b); }
      }
      groups.push(g);
    }
    let cand = groups.filter(g => g.length <= 3);
    if (cand.length > 16) cand = cand.sort((x, y) => y.length - x.length).slice(0, 16);
    const want = Object.values(tpl.markers.counts).sort().join(), cen = g => [g.reduce((a, o) => a + o.cx, 0) / g.length, g.reduce((a, o) => a + o.cy, 0) / g.length];
    const combos = [], m = cand.length;
    for (let a = 0; a < m; a++) for (let b = a + 1; b < m; b++) for (let c = b + 1; c < m; c++) for (let d = c + 1; d < m; d++) {
      const q = [cand[a], cand[b], cand[c], cand[d]]; if (q.map(g => g.length).sort().join() !== want) continue;
      const P = q.map(cen), cx = P.reduce((t, p) => t + p[0], 0) / 4, cy = P.reduce((t, p) => t + p[1], 0) / 4;
      const idx = [0, 1, 2, 3].sort((u, v) => Math.atan2(P[u][1] - cy, P[u][0] - cx) - Math.atan2(P[v][1] - cy, P[v][0] - cx));
      let ar = 0; for (let i = 0; i < 4; i++) { const p = P[idx[i]], r = P[idx[(i + 1) % 4]]; ar += p[0] * r[1] - r[0] * p[1]; }
      combos.push({ q: idx.map(i => q[i]), G: { x: cx, y: cy }, area: Math.abs(ar) });
    }
    if (!combos.length) return { err: 'grup_bulunamadi' };
    combos.sort((x, y) => y.area - x.area);
    const order = ['TL', 'TR', 'BR', 'BL'], exp = order.map(k => tpl.markers.counts[k]), sols = [];
    for (const cb of combos.slice(0, tpl.ref ? 1 : 8)) {
      const grp = cb.q; const shs = [];
      for (let s2 = 0; s2 < 4; s2++) { let ok = true; for (let i = 0; i < 4; i++) if (grp[(i + s2) % 4].length !== exp[i]) { ok = false; break; } if (ok) { shs.push(s2); if (!tpl.ref) break; } }
      for (const shift of shs) {
      const named = {}; order.forEach((k, i) => named[k] = grp[(i + shift) % 4]);
      const pairs = []; let ss = 0, sn = 0;
      for (const k of order) {
        const mm = named[k].slice().sort((a, b) => Math.hypot(b.cx - cb.G.x, b.cy - cb.G.y) - Math.hypot(a.cx - cb.G.x, a.cy - cb.G.y));
        const tm = tpl.markers.all.filter(o => o.g === k).sort((a, b) => Math.hypot(b.c[0] - tpl.page.w / 2, b.c[1] - tpl.page.h / 2) - Math.hypot(a.c[0] - tpl.page.w / 2, a.c[1] - tpl.page.h / 2));
        for (let i = 0; i < mm.length; i++) { pairs.push({ mm: tm[i].c, px: [mm[i].cx, mm[i].cy] }); ss += mm[i].size; sn++; }
      }
      sols.push({ pairs, pxmm: ss / sn / tpl.markers.size, rot: [0, 90, 180, 270][shift] }); }
    }
    return sols.length ? { sols } : { err: 'yon_bulunamadi' };
  }

  // En küçük kareler: mm -> piksel homografisi
  function solveH(pairs) {
    const sm = 0.01, A = [], b = [];
    for (const p of pairs) {
      const X = p.mm[0] * sm, Y = p.mm[1] * sm, u = p.px[0] * 0.001, v = p.px[1] * 0.001;
      A.push([X, Y, 1, 0, 0, 0, -u * X, -u * Y]); b.push(u);
      A.push([0, 0, 0, X, Y, 1, -v * X, -v * Y]); b.push(v);
    }
    const N = 8, M = Array.from({ length: N }, () => new Float64Array(N + 1));
    for (let r = 0; r < A.length; r++) for (let i = 0; i < N; i++) { for (let j = 0; j < N; j++) M[i][j] += A[r][i] * A[r][j]; M[i][N] += A[r][i] * b[r]; }
    for (let i = 0; i < N; i++) {
      let p = i; for (let r = i + 1; r < N; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
      [M[i], M[p]] = [M[p], M[i]];
      for (let r = i + 1; r < N; r++) { const f = M[r][i] / M[i][i]; for (let c = i; c <= N; c++) M[r][c] -= f * M[i][c]; }
    }
    const h = new Float64Array(N);
    for (let i = N - 1; i >= 0; i--) { let s = M[i][N]; for (let j = i + 1; j < N; j++) s -= M[i][j] * h[j]; h[i] = s / M[i][i]; }
    return (x, y) => { const X = x * sm, Y = y * sm, w = h[6] * X + h[7] * Y + 1; return [(h[0] * X + h[1] * Y + h[2]) / w * 1000, (h[3] * X + h[4] * Y + h[5]) / w * 1000]; };
  }

  function rectify(g, w, h, map, tpl, ppm) {
    const RW = Math.round(tpl.page.w * ppm), RH = Math.round(tpl.page.h * ppm), out = new Float32Array(RW * RH);
    for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) {
      const [u, v] = map((x + 0.5) / ppm, (y + 0.5) / ppm);
      const x0 = Math.floor(u - 0.5), y0 = Math.floor(v - 0.5), fx = u - 0.5 - x0, fy = v - 0.5 - y0;
      if (x0 < 0 || y0 < 0 || x0 + 1 >= w || y0 + 1 >= h) { out[y * RW + x] = 255; continue; }
      const i = y0 * w + x0;
      out[y * RW + x] = (g[i] * (1 - fx) + g[i + 1] * fx) * (1 - fy) + (g[i + w] * (1 - fx) + g[i + w + 1] * fx) * fy;
    }
    return { d: out, w: RW, h: RH };
  }

  function bubbleDark(R, cx, cy, tpl, ppm) {
    const ri = tpl.bubble.innerR * ppm, a0 = tpl.bubble.annulus[0] * ppm, a1 = tpl.bubble.annulus[1] * ppm;
    const X = cx * ppm, Y = cy * ppm; let s = 0, n = 0; const ann = [];
    for (let y = Math.floor(Y - a1); y <= Math.ceil(Y + a1); y++) for (let x = Math.floor(X - a1); x <= Math.ceil(X + a1); x++) {
      if (x < 0 || y < 0 || x >= R.w || y >= R.h) continue;
      const d = Math.hypot(x + 0.5 - X, y + 0.5 - Y), v = R.d[y * R.w + x];
      if (d <= ri) { s += v; n++; } else if (d >= a0 && d <= a1) ann.push(v);
    }
    ann.sort((a, b) => a - b); const paper = ann.length ? ann[ann.length >> 1] : 255;
    return Math.max(0, 1 - (s / Math.max(1, n)) / Math.max(1, paper));
  }

  function sharpness(R) {
    const g = [], w = R.w, h = R.h;
    for (let y = 2; y < h - 2; y += 2) for (let x = 2; x < w - 2; x += 2) {
      const i = y * w + x; g.push(Math.abs(R.d[i + 1] - R.d[i - 1]) + Math.abs(R.d[i + w] - R.d[i - w]));
    }
    g.sort((a, b) => a - b); return g[Math.floor(g.length * 0.995)] / 255;
  }

  function decide(s, n, o) {
    const mk = [], sf = [];
    for (let j = 0; j < n; j++) { if (s[j] >= o.markMin) mk.push(j); else if (s[j] >= o.softMin) sf.push(j); }
    const top = Math.max(...s.slice(0, n));
    if (mk.length === 1) { const second = sf.filter(j => j !== mk[0]); if (second.some(j => s[j] >= 0.4 * s[mk[0]])) return { idx: null, durum: 'coklu' }; return { idx: mk[0], durum: second.length ? 'silik' : 'ok' }; }
    if (mk.length > 1) { const o2 = mk.slice().sort((a, b) => s[b] - s[a]); if (s[o2[1]] < 0.58 * s[o2[0]]) return { idx: o2[0], durum: 'ok' }; return { idx: null, durum: 'coklu' }; }
    if (sf.length) return { idx: null, durum: 'belirsiz' };
    return { idx: null, durum: 'bos' };
  }

  function readForm(img, tpl, o) {
    o = Object.assign({}, DEF, o || {}); const t0 = Date.now();
    const g = gray(img), s = Math.min(1, o.detMax / Math.max(img.width, img.height));
    const D = downscale(g, img.width, img.height, s);
    const sq = findSquares(D.g, D.w, D.h);
    const loc = locateMarkers(sq, tpl);
    if (loc.err) return { ok: false, neden: loc.err };
    let map = null, err = 1e9, sel = null, bestC = -2;
    for (const sol of loc.sols) {
      const pairs = sol.pairs.map(p => ({ mm: p.mm, px: [p.px[0] / s, p.px[1] / s] })), mp = solveH(pairs);
      let e = 0; for (const p of pairs) { const q = mp(p.mm[0], p.mm[1]); e += Math.hypot(q[0] - p.px[0], q[1] - p.px[1]) ** 2; }
      e = Math.sqrt(e / pairs.length) / (sol.pxmm / s);
      if (tpl.ref) { if (e <= 1.2) { const c = nccRef(g, img.width, img.height, mp, tpl); if (c > bestC) { bestC = c; err = e; map = mp; sel = sol; } } continue; }
      if (e < err) { err = e; map = mp; sel = sol; }
      if (e <= 0.6) break;
    }
    if (tpl.ref && bestC < 0.3) return { ok: false, neden: 'sablon_uyumsuz' };
    if (err > 1.2) return { ok: false, neden: 'perspektif_hata_' + err.toFixed(2) };
    const loc2 = sel;
    const ppm = o.pxmm, R = rectify(g, img.width, img.height, map, tpl, ppm);
    const F = tpl.fields, all = [];
    const dk = pt => bubbleDark(R, pt[0], pt[1], tpl, ppm);
    const dOg = F.ogrno.cols.map(c => c.map(dk)), dKt = F.kitapcik ? F.kitapcik.bubbles.map(dk) : [], dCv = F.cevap.rows.map(r => r.map(dk));
    [].concat(...dOg, dKt, ...dCv).forEach(v => all.push(v)); all.sort((a, b) => a - b);
    const base = all[all.length >> 1], norm = a => a.map(v => Math.max(0, v - base));
    const kontrol = [];
    // Eşik, bu kâğıttaki gerçek kalem koyuluğuna göre ayarlanır (açık kalem de, koyu kalem de okunur)
    const tops = []; dCv.forEach(r => tops.push(Math.max(...norm(r).slice(0, o.sikSayisi)))); dOg.forEach(c => tops.push(Math.max(...norm(c))));
    const lv = tops.filter(v => v > 0.10).sort((a, b) => a - b); let oo = o;
    if (lv.length >= 5) { const mm = Math.min(0.25, Math.max(0.10, 0.5 * lv[lv.length >> 1])); oo = Object.assign({}, o, { markMin: mm, softMin: Math.max(0.035, mm * 0.35) }); }
    let no = '', noOk = true;
    dOg.forEach((c, i) => { const r = decide(norm(c), 10, oo); if (r.durum === 'ok' || r.durum === 'silik') no += r.idx; else { no += '?'; noOk = false; kontrol.push('Öğrenci no ' + (i + 1) + '. hane: ' + r.durum); } });
    let kitapcik = 'A';
    if (F.kitapcik) { const kt = decide(norm(dKt), F.kitapcik.options.length, oo); kitapcik = kt.idx !== null ? F.kitapcik.options[kt.idx] : null; if (kitapcik === null) kontrol.push('Kitapçık: ' + kt.durum); }
    const n = o.sikSayisi, cev = [];
    dCv.forEach((r, i) => {
      const sc = norm(r), d = decide(sc, n, oo); let durum = d.durum;
      if (sc.slice(n).some(v => v >= o.markMin)) durum = 'gecersiz';
      const best = sc.slice(0, n).indexOf(Math.max(...sc.slice(0, n)));
      cev.push({ soru: i + 1, deger: d.idx !== null ? F.cevap.options[d.idx] : null, durum, aday: sc.slice(0, n).map((v, j) => [v, j]).filter(a => a[0] >= oo.softMin).sort((a, b) => b[0] - a[0]).map(a => F.cevap.options[a[1]]), skor: sc.map(v => +v.toFixed(2)) });
      if (durum !== 'ok' && durum !== 'bos' && durum !== 'silik') kontrol.push('Soru ' + (i + 1) + ': ' + durum);
    });
    return { ok: true, skor: { ogr: dOg.map(c => norm(c).map(v => +v.toFixed(2))), kt: norm(dKt).map(v => +v.toFixed(2)) }, ogrenciNo: no, ogrenciNoGuvenli: noOk, kitapcik, cevaplar: cev, kontrol,
      kalite: { keskinlik: +sharpness(R).toFixed(3), hataMm: +err.toFixed(2), taban: +base.toFixed(3), esik: +oo.markMin.toFixed(2), donme: loc2.rot, sureMs: Date.now() - t0 } };
  }

  function nccRef(g, w, h, mp, tpl) {
    const ref = tpl._rd || (tpl._rd = Uint8Array.from(atob(tpl.ref.d), c => c.charCodeAt(0)));
    const R = rectify(g, w, h, mp, tpl, tpl.ref.w / tpl.page.w); if (R.w !== tpl.ref.w || R.h !== tpl.ref.h) return -1;
    const n = ref.length; let sa = 0, sb = 0; for (let i = 0; i < n; i++) { sa += R.d[i]; sb += ref[i]; }
    const ma = sa / n, mb = sb / n; let c = 0, va = 0, vb = 0;
    for (let i = 0; i < n; i++) { const x = R.d[i] - ma, y = ref[i] - mb; c += x * y; va += x * x; vb += y * y; }
    return c / Math.sqrt(va * vb + 1e-9);
  }
  function squaresOf(img) {
    const g = gray(img), s = Math.min(1, DEF.detMax / Math.max(img.width, img.height)), D = downscale(g, img.width, img.height, s);
    return findSquares(D.g, D.w, D.h).map(q => ({ cx: q.cx / s, cy: q.cy / s, size: q.size / s }));
  }
  // Boş optik fotoğrafı + dokunulan noktalardan şablon üretir. tp: köşe kare merkezleri (SÜ, SAĞÜ, SAĞA, SOLA), piksel
  function buildTemplate(img, tp, cfg) {
    const g = gray(img), d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), r2 = v => +v.toFixed(2);
    const wpx = (d(tp[0], tp[1]) + d(tp[3], tp[2])) / 2, hpx = (d(tp[0], tp[3]) + d(tp[1], tp[2])) / 2;
    const W = 297, Hh = r2(W * hpx / wpx), f = W / wpx, C = [[0, 0], [W, 0], [W, Hh], [0, Hh]];
    const fwd = solveH(C.map((m, i) => ({ mm: m, px: tp[i] }))), inv = solveH(C.map((m, i) => ({ mm: tp[i], px: m })));
    const P = p => inv(p[0], p[1]), rows = [];
    for (const b of cfg.blocks) {
      const a = P(b.p0), o = P(b.pOpt), r = P(b.pRow);
      for (let i = 0; i < b.rows; i++) { const row = []; for (let j = 0; j < b.opts; j++) {
        const t = b.opts > 1 ? j / (b.opts - 1) : 0, u = b.rows > 1 ? i / (b.rows - 1) : 0;
        row.push([r2(a[0] + (o[0] - a[0]) * t + (r[0] - a[0]) * u), r2(a[1] + (o[1] - a[1]) * t + (r[1] - a[1]) * u)]); } rows.push(row); }
    }
    const og = cfg.ogr, a = P(og.p0), dn = P(og.pDown), rt = P(og.pRight), cols = [];
    for (let c = 0; c < og.cols; c++) { const t = og.cols > 1 ? c / (og.cols - 1) : 0, col = [];
      for (let k = 0; k < 10; k++) col.push([r2(a[0] + (dn[0] - a[0]) * k / 9 + (rt[0] - a[0]) * t), r2(a[1] + (dn[1] - a[1]) * k / 9 + (rt[1] - a[1]) * t)]); cols.push(col); }
    const r = Math.max(0.8, cfg.rad * f), w0 = Math.round(W * 0.25), ppm0 = w0 / W, R = rectify(g, img.width, img.height, fwd, { page: { w: W, h: Hh } }, ppm0);
    let s = ''; for (let i = 0; i < R.d.length; i++) s += String.fromCharCode(Math.max(0, Math.min(255, Math.round(R.d[i]))));
    const names = ['TL', 'TR', 'BR', 'BL'];
    return { version: 1, custom: true, name: cfg.name, page: { w: W, h: Hh },
      markers: { size: r2(cfg.msize * f), counts: { TL: 1, TR: 1, BR: 1, BL: 1 }, all: names.map((n, i) => ({ g: n, c: C[i] })) },
      bubble: { r: r2(r), innerR: r2(r * 0.7), annulus: [r2(r * 1.3), r2(r * 1.7)] },
      fields: Object.assign({ ogrno: { cols }, cevap: { options: 'ABCDE'.slice(0, cfg.blocks[0].opts), rows } }, cfg.kt ? { kitapcik: { options: ['A', 'B'], bubbles: cfg.kt.map(p => P(p).map(r2)) } } : {}), ref: { w: R.w, h: R.h, d: btoa(s) } };
  }

  const api = { readForm, DEF, squares: squaresOf, buildTemplate };
  if (typeof module !== 'undefined') module.exports = api; else root.OMR = api;
})(typeof window !== 'undefined' ? window : this);
