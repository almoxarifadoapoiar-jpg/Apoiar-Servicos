// Leitor de QR pela câmera. O mesmo arquivo serve ao app instalado e ao sistema (o montar.js põe uma cópia dentro do app.html).
// Usa o leitor do próprio celular quando existe (Android); nos outros (iPhone), lê com o código abaixo. Nenhuma imagem sai do aparelho.
(function (w) {
  'use strict';
  // ---------- 1. preto e branco, com a luz de cada pedaço da imagem ----------
  function pretoBranco(img) {
    var L = img.width, A = img.height, d = img.data, g = new Uint8Array(L * A), soma = new Float64Array((L + 1) * (A + 1)), r = Math.max(8, Math.round(Math.max(L, A) / 14)), b = new Uint8Array(L * A), x, y, i;
    for (i = 0; i < g.length; i++) g[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8;
    for (y = 0; y < A; y++) { var li = 0; for (x = 0; x < L; x++) { li += g[y * L + x]; soma[(y + 1) * (L + 1) + x + 1] = soma[y * (L + 1) + x + 1] + li; } }
    for (y = 0; y < A; y++) { var y0 = Math.max(0, y - r), y1 = Math.min(A, y + r + 1); for (x = 0; x < L; x++) { var x0 = Math.max(0, x - r), x1 = Math.min(L, x + r + 1), m = (soma[y1 * (L + 1) + x1] - soma[y0 * (L + 1) + x1] - soma[y1 * (L + 1) + x0] + soma[y0 * (L + 1) + x0]) / ((x1 - x0) * (y1 - y0)); b[y * L + x] = g[y * L + x] < m - 7 ? 1 : 0; } }
    return { b: b, l: L, a: A };
  }
  function cor(m, x, y) { x |= 0; y |= 0; return x < 0 || y < 0 || x >= m.l || y >= m.a ? 0 : m.b[y * m.l + x]; }

  // ---------- 2. os três quadrados dos cantos ----------
  function razao(c) { var t = c[0] + c[1] + c[2] + c[3] + c[4], u = t / 7, f = u * 0.6; return t >= 7 && Math.abs(c[0] - u) < f && Math.abs(c[1] - u) < f && Math.abs(c[2] - 3 * u) < 3 * f && Math.abs(c[3] - u) < f && Math.abs(c[4] - u) < f; }
  // A partir do meio de um possível quadrado, mede para os dois lados. Devolve [centro, tamanho] ou null.
  function cruza(m, cx, cy, dx, dy, lim) {
    var c = [0, 0, 0, 0, 0], p, i = 0, x = cx, y = cy; if (!cor(m, x, y)) return null;
    while (cor(m, x, y) && c[2] < lim) { c[2]++; x -= dx; y -= dy; } while (!cor(m, x, y) && c[1] < lim) { c[1]++; x -= dx; y -= dy; } while (cor(m, x, y) && c[0] < lim) { c[0]++; x -= dx; y -= dy; }
    x = cx + dx; y = cy + dy; while (cor(m, x, y) && c[2] < lim * 2) { c[2]++; i++; x += dx; y += dy; } while (!cor(m, x, y) && c[3] < lim) { c[3]++; x += dx; y += dy; } while (cor(m, x, y) && c[4] < lim) { c[4]++; x += dx; y += dy; }
    if (!razao(c)) return null; p = i - c[2] / 2 + 0.5; return [p, c[0] + c[1] + c[2] + c[3] + c[4]];
  }
  function cantos(m) {
    var l = [], y, x, passo = Math.max(1, Math.floor(m.a / 400));
    for (y = 0; y < m.a; y += passo) {
      var c = [0, 0, 0, 0, 0], e = 0, ult = 0;
      for (x = 0; x <= m.l; x++) {
        var v = x < m.l ? m.b[y * m.l + x] : ult ^ 1;
        if (v === ult) { c[4]++; continue; }
        if (ult && razao(c)) { // terminou um preto: 1 1 3 1 1 ?
          var t = c[0] + c[1] + c[2] + c[3] + c[4], mx = x - c[4] - c[3] - c[2] / 2, ve = cruza(m, Math.floor(mx), y, 0, 1, t); 
          if (ve) { var my = y + ve[0], ho = cruza(m, Math.floor(mx), Math.floor(my), 1, 0, t); if (ho) { var fx = Math.floor(mx) + ho[0], tam = (ho[1] + ve[1]) / 14, ac = null; for (var k = 0; k < l.length; k++) if (Math.abs(l[k].x - fx) < tam * 3 && Math.abs(l[k].y - my) < tam * 3) { ac = l[k]; break; } if (ac) { ac.x = (ac.x * ac.n + fx) / (ac.n + 1); ac.y = (ac.y * ac.n + my) / (ac.n + 1); ac.t = (ac.t * ac.n + tam) / (ac.n + 1); ac.n++; } else l.push({ x: fx, y: my, t: tam, n: 1 }); } }
        }
        c = [c[1], c[2], c[3], c[4], 1]; ult = v; e++;
      }
    }
    return l.sort(function (a, b) { return b.n - a.n; }).slice(0, 12);
  }
  function dist(a, b) { return Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)); }
  // Combinações de três que formam um canto reto, da melhor para a pior: [topo esquerdo, topo direito, baixo esquerdo]
  function trincas(l) {
    var r = [];
    for (var i = 0; i < l.length; i++) for (var j = i + 1; j < l.length; j++) for (var k = j + 1; k < l.length; k++) {
      var p = [l[i], l[j], l[k]], tm = (p[0].t + p[1].t + p[2].t) / 3; if (p.some(function (q) { return Math.abs(q.t - tm) > tm * 0.5; })) continue;
      var d = [dist(p[1], p[2]), dist(p[0], p[2]), dist(p[0], p[1])], h = d.indexOf(Math.max.apply(null, d)), a = p[h], b = p[(h + 1) % 3], c = p[(h + 2) % 3], ab = dist(a, b), ac = dist(a, c); if (Math.min(ab, ac) < tm * 10) continue;
      var erro = Math.abs(ab - ac) / Math.max(ab, ac) + Math.abs(d[h] - Math.sqrt(ab * ab + ac * ac)) / d[h]; if (erro > 0.6) continue;
      if ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) < 0) { var z = b; b = c; c = z; }
      r.push({ e: erro - Math.min(9, a.n + b.n + c.n) * 0.01, p: [a, b, c], t: tm });
    }
    return r.sort(function (a, b) { return a.e - b.e; }).slice(0, 6);
  }

  // ---------- 3. desentortar ----------
  function quadro(p) { // quadrado de lado 1 → os quatro pontos p (0,0)(1,0)(1,1)(0,1)
    var dx3 = p[0].x - p[1].x + p[2].x - p[3].x, dy3 = p[0].y - p[1].y + p[2].y - p[3].y;
    var dx1 = p[1].x - p[2].x, dx2 = p[3].x - p[2].x, dy1 = p[1].y - p[2].y, dy2 = p[3].y - p[2].y, den = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / den, h = (dx1 * dy3 - dx3 * dy1) / den;
    return [p[1].x - p[0].x + g * p[1].x, p[3].x - p[0].x + h * p[3].x, p[0].x, p[1].y - p[0].y + g * p[1].y, p[3].y - p[0].y + h * p[3].y, p[0].y, g, h];
  }
  function onde(q, u, v) { var z = q[6] * u + q[7] * v + 1; return { x: (q[0] * u + q[1] * v + q[2]) / z, y: (q[3] * u + q[4] * v + q[5]) / z }; }
  // O quadradinho de ajuste (versão 2 em diante): preto no meio, branco em volta, preto por fora.
  function ajuste(m, px, py, t) {
    var r = t * 6, melhor = null, nota = 0;
    for (var y = py - r; y <= py + r; y += Math.max(1, t / 4)) for (var x = px - r; x <= px + r; x += Math.max(1, t / 4)) {
      if (!cor(m, x, y)) continue; var n = 0;
      for (var a = 0; a < 16; a++) { var s = Math.sin(a * Math.PI / 8), c = Math.cos(a * Math.PI / 8), k = Math.max(Math.abs(s), Math.abs(c)); n += cor(m, x + c / k * t, y + s / k * t) ? -1 : 1; n += cor(m, x + c / k * 2 * t, y + s / k * 2 * t) ? 1 : -1; }
      n -= (Math.abs(x - px) + Math.abs(y - py)) / t * 0.3; if (n > nota) { nota = n; melhor = { x: x, y: y, n: 1 }; } else if (melhor && nota - n < 1.2 && Math.abs(melhor.x - x) < t && Math.abs(melhor.y - y) < t) { melhor.x = (melhor.x * melhor.n + x) / (melhor.n + 1); melhor.y = (melhor.y * melhor.n + y) / (melhor.n + 1); melhor.n++; }
    }
    return nota > 17 ? melhor : null;
  }
  // modo 0: com o quadradinho de ajuste; 1: folha plana; 2: inclinação medida pelo tamanho dos três cantos
  function amostra(m, tr, dim, modo) {
    var a = tr.p[0], b = tr.p[1], c = tr.p[2], k = dim - 7, plano = { x: b.x + c.x - a.x, y: b.y + c.y - a.y }, dd = plano, q, i0 = 3.5, i1 = dim - 3.5;
    var wb = Math.pow(a.t / b.t, 2 / 3), wc = Math.pow(a.t / c.t, 2 / 3), wd = wb + wc - 1, inc = wd > 0.3 ? { x: (b.x * wb + c.x * wc - a.x) / wd, y: (b.y * wb + c.y * wc - a.y) / wd } : plano; if (modo === 2) dd = inc;
    if (modo === 0 && dim > 21) { var f = (k - 3) / k, p0 = onde(quadro([a, b, inc, c]), f, f), p1 = { x: a.x + (plano.x - a.x) * f, y: a.y + (plano.y - a.y) * f }, aj = ajuste(m, p0.x, p0.y, tr.t) || ajuste(m, p1.x, p1.y, tr.t); if (!aj) return null; dd = inc;
      // quarto ponto: onde o canto cairia, seguindo o quadradinho de ajuste
      var q0 = null, alvo = aj, est = dd; for (var v = 0; v < 25; v++) { q0 = quadro([a, b, est, c]); var o = onde(q0, f, f); est = { x: est.x + (alvo.x - o.x) * 1.1, y: est.y + (alvo.y - o.y) * 1.1 }; } dd = est; }
    q = quadro([a, b, dd, c]); var g = [];
    for (var y = 0; y < dim; y++) { var l = new Uint8Array(dim); for (var x = 0; x < dim; x++) { var s = 0; [[0.5, 0.5], [0.3, 0.5], [0.7, 0.5], [0.5, 0.3], [0.5, 0.7]].forEach(function (z, i) { var p = onde(q, (x + z[0] - i0) / (i1 - i0), (y + z[1] - i0) / (i1 - i0)); s += cor(m, p.x, p.y) * (i ? 1 : 2); }); l[x] = s >= 3 ? 1 : 0; } g.push(l); }
    return g;
  }

  // ---------- 4. o texto ----------
  var EXP = [], LOG = [], PORB = ['', [7, 10, 15, 20, 26, 18, 20, 24, 30, 18], [10, 16, 26, 18, 24, 16, 18, 22, 22, 26], [13, 22, 18, 26, 18, 24, 18, 22, 20, 24], [17, 28, 22, 16, 22, 28, 26, 26, 24, 28]],
    NBL = ['', [1, 1, 1, 1, 1, 2, 2, 2, 2, 4], [1, 1, 1, 2, 2, 4, 4, 4, 5, 5], [1, 1, 2, 2, 4, 4, 6, 6, 8, 8], [1, 1, 2, 4, 4, 4, 5, 6, 8, 8]], ALI = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  (function () { var x = 1; for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 285; } for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
  function vezes(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }
  // Corrige um bloco (Reed-Solomon). false quando há erro demais.
  function corrige(b, ec) {
    var n = b.length, S = [], ruim = false, i, j; for (i = 0; i < ec; i++) { var s = 0; for (j = 0; j < n; j++) s = vezes(s, EXP[i]) ^ b[j]; S.push(s); if (s) ruim = true; } if (!ruim) return true;
    var C = [1], B = [1], L = 0, m = 1, bb = 1; // Berlekamp-Massey
    for (i = 0; i < ec; i++) {
      var d = S[i]; for (j = 1; j <= L; j++) d ^= vezes(C[j] || 0, S[i - j]); if (!d) { m++; continue; }
      var T = C.slice(), k = EXP[(LOG[d] + 255 - LOG[bb]) % 255]; for (j = 0; j < B.length; j++) C[j + m] = (C[j + m] || 0) ^ vezes(k, B[j]); for (j = 0; j < C.length; j++) C[j] = C[j] || 0;
      if (2 * L <= i) { L = i + 1 - L; B = T; bb = d; m = 1; } else m++;
    }
    if (L * 2 > ec) return false; var O = [], achou = 0; for (i = 0; i < ec; i++) { var o = 0; for (j = 0; j <= L && j <= i; j++) o ^= vezes(C[j] || 0, S[i - j]); O.push(o); }
    for (i = 0; i < n; i++) {
      var inv = (255 - i % 255) % 255, v = 0; for (j = 0; j <= L; j++) v ^= vezes(C[j] || 0, EXP[inv * j % 255]); if (v) continue; achou++;
      var num = 0, den = 0; for (j = 0; j < ec; j++) num ^= vezes(O[j], EXP[inv * j % 255]); for (j = 1; j <= L; j += 2) den ^= vezes(C[j] || 0, EXP[inv * (j - 1) % 255]); if (!den) return false;
      b[n - 1 - i] ^= vezes(vezes(num, EXP[(255 - LOG[den]) % 255]), EXP[i % 255]);
    }
    return achou === L;
  }
  function formato(g) {
    var n = g.length, a = 0, b = 0, i, m = null, menos = 4; function p(v, x, y) { return v << 1 | g[y][x]; }
    for (i = 0; i < 6; i++) a = p(a, i, 8); a = p(a, 7, 8); a = p(a, 8, 8); a = p(a, 8, 7); for (i = 5; i >= 0; i--) a = p(a, 8, i);
    for (i = n - 1; i >= n - 7; i--) b = p(b, 8, i); for (i = n - 8; i < n; i++) b = p(b, i, 8);
    for (var d = 0; d < 32; d++) { var r = d; for (i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 0x537; var c = (d << 10 | r) ^ 0x5412; [a, b].forEach(function (x) { var z = x ^ c, q = 0; while (z) { q += z & 1; z >>= 1; } if (q < menos) { menos = q; m = { nivel: [2, 1, 4, 3][d >> 3], mascara: d & 7 }; } }); }
    return m;
  }
  function mascara(m, x, y) { return [(x + y) % 2, y % 2, x % 3, (x + y) % 3, ((y >> 1) + (x / 3 | 0)) % 2, x * y % 2 + x * y % 3, (x * y % 2 + x * y % 3) % 2, ((x + y) % 2 + x * y % 3) % 2][m] === 0; }
  function funcao(x, y, n, v) {
    if ((x < 9 && y < 9) || (x >= n - 8 && y < 9) || (x < 9 && y >= n - 8) || x === 6 || y === 6) return true; if (v >= 7 && ((x >= n - 11 && y < 6) || (y >= n - 11 && x < 6))) return true;
    var a = ALI[v]; for (var i = 0; i < a.length; i++) for (var j = 0; j < a.length; j++) { if ((!i && !j) || (!i && j === a.length - 1) || (!j && i === a.length - 1)) continue; if (Math.abs(x - a[i]) < 3 && Math.abs(y - a[j]) < 3) return true; } return false;
  }
  function texto(g) {
    var n = g.length, v = (n - 17) / 4, f = formato(g), cw = [], ac = 0, nb = 0, sobe = true, x, y, i, j; if (!f) return null;
    for (x = n - 1; x > 0; x -= 2) { if (x === 6) x--; for (i = 0; i < n; i++) { y = sobe ? n - 1 - i : i; for (j = 0; j < 2; j++) { if (funcao(x - j, y, n, v)) continue; ac = ac << 1 | (g[y][x - j] ^ (mascara(f.mascara, x - j, y) ? 1 : 0)); if (++nb === 8) { cw.push(ac); ac = nb = 0; } } } sobe = !sobe; }
    var ec = PORB[f.nivel][v - 1], bl = NBL[f.nivel][v - 1], tot = cw.length, curtos = bl - tot % bl, tam = Math.floor(tot / bl), bs = [], k = 0; for (i = 0; i < bl; i++) bs.push([]);
    for (i = 0; i <= tam - ec; i++) for (j = 0; j < bl; j++) if (i < tam - ec || j >= curtos) bs[j].push(cw[k++]); for (i = 0; i < ec; i++) for (j = 0; j < bl; j++) bs[j].push(cw[k++]);
    var dados = []; for (j = 0; j < bl; j++) { if (!corrige(bs[j], ec)) return null; dados = dados.concat(bs[j].slice(0, bs[j].length - ec)); }
    var pos = 0; function bits(q) { var r = 0; while (q--) { r = r << 1 | (dados[pos >> 3] >> (7 - (pos & 7)) & 1); pos++; } return r; }
    var by = [], ALFA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
    while (pos + 4 <= dados.length * 8) {
      var modo = bits(4), q; if (!modo) break;
      if (modo === 4) { q = bits(v < 10 ? 8 : 16); if (pos + q * 8 > dados.length * 8) return null; while (q--) by.push(bits(8)); }
      else if (modo === 2) { q = bits(v < 10 ? 9 : 11); for (; q > 1; q -= 2) { var z = bits(11); by.push(ALFA.charCodeAt(z / 45 | 0), ALFA.charCodeAt(z % 45)); } if (q) by.push(ALFA.charCodeAt(bits(6))); }
      else if (modo === 1) { q = bits(v < 10 ? 10 : 12); while (q > 0) { var t = Math.min(3, q), s = String(bits([0, 4, 7, 10][t])); while (s.length < t) s = '0' + s; for (i = 0; i < t; i++) by.push(s.charCodeAt(i)); q -= t; } }
      else if (modo === 7) bits(8); else return null;
    }
    try { return decodeURIComponent(by.map(function (c) { return '%' + ('0' + c.toString(16)).slice(-2); }).join('')); } catch (_) { return String.fromCharCode.apply(null, by); }
  }
  // imagem { data, width, height } → texto do QR, ou null
  function qr(img) {
    var m = pretoBranco(img), tr = trincas(cantos(m));
    for (var i = 0; i < tr.length; i++) {
      var p = tr[i].p, mod = (dist(p[0], p[1]) + dist(p[0], p[2])) / 2 / tr[i].t + 7, v0 = Math.round((mod - 17) / 4);
      for (var k = 0; k < 5; k++) { var v = v0 + [0, 1, -1, 2, -2][k]; if (v < 1 || v > 10) continue; for (var a = 0; a < 3; a++) { var g = amostra(m, tr[i], 17 + 4 * v, a), t = g && texto(g); if (t) return t; } }
    }
    return null;
  }

  // ---------- 5. a câmera ----------
  var DET = null, ABERTO = null;
  function nativo(formatos) { try { return w.BarcodeDetector ? new w.BarcodeDetector({ formats: formatos || ['qr_code'] }) : null; } catch (_) { return null; } }
  function doCanvas(cv, formatos) {
    var d = nativo(formatos), meu = function () { return qr(cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, cv.width, cv.height)); };
    return (d ? d.detect(cv).then(function (l) { return l.map(function (x) { return x.rawValue; }).filter(Boolean); }).catch(function () { return []; }) : Promise.resolve([])).then(function (l) { if (l.length || (formatos && formatos.indexOf('qr_code') < 0)) return l; var t = meu(); return t ? [t] : []; });
  }
  // Foto → lista de códigos lidos. Tenta em dois tamanhos.
  function foto(arq, formatos) {
    return new Promise(function (ok, falha) { var u = URL.createObjectURL(arq), i = new Image(); i.onload = function () { URL.revokeObjectURL(u); ok(i); }; i.onerror = function () { URL.revokeObjectURL(u); falha(new Error('Não consegui abrir a foto.')); }; i.src = u; }).then(function (i) {
      function tenta(lado) { var k = Math.min(1, lado / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); c.getContext('2d', { willReadFrequently: true }).drawImage(i, 0, 0, c.width, c.height); return doCanvas(c, formatos); }
      return tenta(900).then(function (l) { return l.length ? l : tenta(1800); });
    });
  }
  /**
   * Abre a câmera em tela cheia. op: { titulo, dica, botao, aoLer(texto) → '' | { msg, ok, fim }, aoFechar(motivo) }
   * Devolve uma promessa que falha se a câmera não abrir (sem permissão, sem câmera).
   */
  function abrir(op) {
    fechar(); if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('sem camera'));
    return navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } }).then(function (fluxo) {
      var cx = document.createElement('div'), video, aviso, cv = document.createElement('canvas'), ult = '', quando = 0, vivo = true, ocupado = false, faixa = fluxo.getVideoTracks()[0], luz = false;
      cx.id = 'apoiar-leitor'; cx.setAttribute('role', 'dialog'); cx.setAttribute('aria-label', op.titulo || 'Ler etiqueta');
      cx.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#0b0d12;color:#fff;font:15px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;display:flex;flex-direction:column';
      cx.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:calc(12px + env(safe-area-inset-top,0px)) 16px 12px"><b style="font-size:17px" id="al-t"></b><button type="button" id="al-x" style="border:1px solid rgba(255,255,255,.35);background:none;color:#fff;border-radius:12px;padding:10px 16px;font:600 15px inherit"></button></div>' +
        '<div style="position:relative;flex:1;overflow:hidden"><video playsinline muted autoplay style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"></video><div style="position:absolute;left:50%;top:50%;width:min(64vw,46vh);height:min(64vw,46vh);transform:translate(-50%,-50%);border-radius:22px;box-shadow:0 0 0 200vmax rgba(8,10,15,.45);outline:3px solid #fff;outline-offset:-3px" id="al-q"></div></div>' +
        '<div style="padding:14px 16px calc(16px + env(safe-area-inset-bottom,0px));min-height:64px;text-align:center"><div id="al-m" aria-live="polite" style="font-weight:600"></div><button type="button" id="al-l" hidden style="margin-top:10px;border:0;background:rgba(255,255,255,.16);color:#fff;border-radius:12px;padding:10px 18px;font:600 14px inherit">Ligar a luz</button></div>';
      document.body.appendChild(cx); video = cx.querySelector('video'); aviso = cx.querySelector('#al-m'); cx.querySelector('#al-t').textContent = op.titulo || 'Ler etiqueta'; cx.querySelector('#al-x').textContent = op.botao || 'Fechar'; aviso.textContent = op.dica || 'Aponte para o código da etiqueta.';
      ABERTO = { diz: function (r) { if (!r) return; aviso.textContent = r.msg || ''; aviso.style.color = r.ok === false ? '#FFB4A6' : '#9BE7B4'; cx.querySelector('#al-q').style.outlineColor = r.ok === false ? '#FF8A72' : '#4CD07D'; setTimeout(function () { cx.querySelector('#al-q').style.outlineColor = '#fff'; }, 700); try { if (navigator.vibrate) navigator.vibrate(r.ok === false ? [60, 60, 60] : 40); } catch (_) {} if (r.fim) fechar('lido'); },
        fim: function (q) { if (!vivo) return; vivo = false; ABERTO = null; fluxo.getTracks().forEach(function (t) { t.stop(); }); cx.remove(); document.removeEventListener('visibilitychange', some); if (op.aoFechar) op.aoFechar(q || ''); } };
      function some() { if (document.hidden) fechar('saiu'); } document.addEventListener('visibilitychange', some);
      cx.querySelector('#al-x').onclick = function () { fechar('fechou'); };
      try { if (faixa.getCapabilities && faixa.getCapabilities().torch) { var bl = cx.querySelector('#al-l'); bl.hidden = false; bl.onclick = function () { luz = !luz; faixa.applyConstraints({ advanced: [{ torch: luz }] }).catch(function () {}); bl.textContent = luz ? 'Apagar a luz' : 'Ligar a luz'; }; } } catch (_) {}
      video.srcObject = fluxo; var toca = video.play(); if (toca && toca.catch) toca.catch(function () {});
      DET = nativo();
      (function volta() {
        if (!vivo) return; setTimeout(volta, 160); if (ocupado || !video.videoWidth) return; ocupado = true;
        var a = video.videoWidth, b = video.videoHeight, lado = Math.min(a, b), k = Math.min(1, 640 / lado); cv.width = cv.height = Math.round(lado * k); cv.getContext('2d', { willReadFrequently: true }).drawImage(video, (a - lado) / 2, (b - lado) / 2, lado, lado, 0, 0, cv.width, cv.height);
        doCanvas(cv).then(function (l) {
          ocupado = false; if (!vivo || !l.length) return; var t = l[0], ag = Date.now(); if (t === ult && ag - quando < 2200) { quando = ag; return; } ult = t; quando = ag; // a mesma etiqueta parada na frente conta uma vez só
          var r = op.aoLer(t); if (r && ABERTO) ABERTO.diz(r);
        }, function () { ocupado = false; });
      })();
    });
  }
  function fechar(q) { if (ABERTO) ABERTO.fim(q); }
  w.ApoiarLeitor = { qr: qr, foto: foto, abrir: abrir, fechar: fechar, diz: function (r) { if (ABERTO) ABERTO.diz(r); }, aberto: function () { return !!ABERTO; } };
})(typeof window !== 'undefined' ? window : globalThis);
