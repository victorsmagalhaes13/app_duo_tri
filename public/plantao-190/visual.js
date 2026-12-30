/* Plantão 190 — visual: texturas geradas, materiais, céu, luz do dia e da noite, sombras, brilho e níveis de gráficos.
   Nada aqui muda regra do jogo. As cores entram em sRGB e viram lineares; a imagem final passa por ACES. */
function criaVisual(T, leve){
  'use strict';
  const PI = Math.PI, TAU = PI * 2, lim = (v, a, b) => v < a ? a : v > b ? b : v, mist = (a, b, k) => a + (b - a) * k;
  const suave = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  let sm = 7; const R = () => { sm = sm + 0x6D2B79F5 | 0; let t = Math.imul(sm ^ sm >>> 15, 1 | sm); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pega = a => a[Math.floor(R() * a.length)];
  const lin = c => new T.Color(c).convertSRGBToLinear();
  const U = {noite: {value: 0}, tempo: {value: 0}, ruido: {value: null}};

  /* ---------- ruído que se repete sem emenda ---------- */
  const N = leve ? 256 : 512;
  function campo(per, oit){
    const f = new Float32Array(N * N); let amp = .5, soma = 0;
    for (let o = 0; o < oit && per <= N; o++, per *= 2, amp *= .5){
      const g = new Float32Array(per * per); for (let i = 0; i < g.length; i++) g[i] = R(); soma += amp;
      const ix = new Int32Array(N), fx = new Float32Array(N); for (let x = 0; x < N; x++){ const q = x / N * per; ix[x] = q | 0; const t = q - ix[x]; fx[x] = t * t * (3 - 2 * t); }
      for (let y = 0; y < N; y++){
        const a = ix[y] * per, b = (ix[y] + 1) % per * per, ty = fx[y];
        for (let x = 0; x < N; x++){ const x0 = ix[x], x1 = (x0 + 1) % per, tx = fx[x], s = g[a + x0] + (g[a + x1] - g[a + x0]) * tx, u = g[b + x0] + (g[b + x1] - g[b + x0]) * tx; f[y * N + x] += (s + (u - s) * ty) * amp; }
      }
    }
    for (let i = 0; i < f.length; i++) f[i] /= soma; return f;
  }
  const GR = campo(4, 5), MD = campo(12, 4), FI = campo(N / 2, 1), VEIO = campo(5, 4);

  /* ---------- texturas ---------- */
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function textura(c, srgb, solta){
    const t = new T.CanvasTexture(c); if (srgb) t.encoding = T.sRGBEncoding; if (!solta) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = leve ? 2 : 8; return t;
  }
  function relevo(h, w, a, forca){
    const c = tela(w, a), g = c.getContext('2d'), im = g.createImageData(w, a), d = im.data;
    for (let y = 0; y < a; y++){ const yb = (y + 1) % a * w, ya = (y + a - 1) % a * w, yo = y * w;
      for (let x = 0; x < w; x++){ const dx = (h[yo + (x + w - 1) % w] - h[yo + (x + 1) % w]) * forca, dy = (h[yb + x] - h[ya + x]) * forca, k = 127 / Math.sqrt(dx * dx + dy * dy + 1), i = (yo + x) * 4; d[i] = 128 + dx * k; d[i + 1] = 128 + dy * k; d[i + 2] = 128 + k; d[i + 3] = 255; } }
    g.putImageData(im, 0, 0); return textura(c);
  }
  /* fn(u, v, i, s): escreve a cor em s[0..2] (0–255) e a altura em s[3] (0–1) */
  function pinta(fn, forca, metros){
    const c = tela(N, N), g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data, h = new Float32Array(N * N), s = [0, 0, 0, 0];
    for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++){ fn(x / N, y / N, i, s); d[i * 4] = s[0]; d[i * 4 + 1] = s[1]; d[i * 4 + 2] = s[2]; d[i * 4 + 3] = 255; h[i] = s[3]; }
    g.putImageData(im, 0, 0); const map = textura(c, true); map.repeat.set(1 / metros, 1 / metros);
    return {map, normalMap: relevo(h, N, N, forca)};
  }
  { const c = tela(N, N), g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data; for (let i = 0; i < N * N; i++){ d[i * 4] = GR[i] * 255; d[i * 4 + 1] = MD[i] * 255; d[i * 4 + 2] = VEIO[i] * 255; d[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); U.ruido.value = textura(c); }
  const cinza = (s, v, h, r = 1, g = 1, b = 1) => { s[0] = v * r; s[1] = v * g; s[2] = v * b; s[3] = h; };
  const passo = (v, n) => { const q = v * n; return q - Math.floor(q); };
  const alea = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); };
  const TX = {
    asfalto: pinta((u, v, i, s) => { const tr = Math.abs(VEIO[i] - .5) < .004 && MD[i] > .56 ? 1 : 0; cinza(s, 74 + (FI[i] - .5) * 44 + (MD[i] - .5) * 16 - tr * 26, FI[i] * .8 - tr * .6, 1.01, 1, 1); }, .8, 5),
    calcada: pinta((u, v, i, s) => { const a = passo(u, 4), b = passo(v, 4), j = Math.min(a, b, 1 - a, 1 - b) < .018 ? 1 : 0, t = alea(Math.floor(u * 4), Math.floor(v * 4)); cinza(s, 150 + t * 22 + (MD[i] - .5) * 60 + (FI[i] - .5) * 26 - j * 62, (1 - j) * .8 + FI[i] * .16 + t * .06, 1.02, 1, .95); }, 2.4, 5),
    portuguesa: pinta((u, v, i, s) => { const q = v * 32, l = Math.floor(q), p = u * 32 + (l % 2) * .5, k = Math.floor(p), a = p - k, b = q - l, j = Math.min(a, b, 1 - a, 1 - b) < .1 ? 1 : 0, t = alea(k % 32, l), onda = Math.sin((k + .5) / 32 * TAU) * .13, y = passo((l + .5) / 32 + onda, 2); cinza(s, (y < .42 ? 58 : 188) + (t - .5) * 34 + (MD[i] - .5) * 40 - j * 30, j ? .1 : .6 + t * .4, 1.01, 1, .96); }, 1.8, 3.2),
    concreto: pinta((u, v, i, s) => cinza(s, 176 + (GR[i] - .5) * 74 + (FI[i] - .5) * 24, FI[i] * .4 + MD[i] * .3, 1.01, 1, .97), .4, 5),
    grama: pinta((u, v, i, s) => { const f = FI[i], m = MD[i], k = .62 + f * .62 + (m - .5) * .5; s[0] = 88 * k + (GR[i] > .6 ? 16 : 0); s[1] = 112 * k; s[2] = 52 * k; s[3] = f; }, 2.4, 5),
    reboco: pinta((u, v, i, s) => { const m = VEIO[(Math.floor(v * N / 6) % N) * N + Math.floor(u * N)]; cinza(s, 226 + (m - .5) * 44 + (GR[i] - .5) * 30 + (FI[i] - .5) * 12, FI[i] * .5, 1, .995, .98); }, .3, 5),
    telha: pinta((u, v, i, s) => { const a = passo(u, 10), b = passo(v, 6), on = Math.abs(Math.sin(a * PI)), t = alea(Math.floor(u * 10), Math.floor(v * 6)); cinza(s, 150 + t * 46 + on * 40 - (b < .1 ? 60 : 0) + (MD[i] - .5) * 56, on * .9 + b * .35); }, 3.2, 2.4),
    zinco: pinta((u, v, i, s) => { const on = .5 + .5 * Math.sin(u * TAU * 12), fer = Math.max(0, VEIO[(Math.floor(v * N / 9) % N) * N + Math.floor(u * N)] - .6) * 1.6; cinza(s, 190 + on * 30 + (GR[i] - .5) * 36 - fer * 70, on, 1, 1 - fer * .22, 1 - fer * .4); }, 2.6, 3),
    tijolo: pinta((u, v, i, s) => { const q = v * 12, l = Math.floor(q), p = u * 6 + (l % 2) * .5, k = Math.floor(p), a = (p - k), b = q - l, j = Math.min(a * 2, b, 2 - a * 2, 1 - b) < .07, t = alea(k % 6, l); if (j) cinza(s, 150 + (FI[i] - .5) * 40, .15); else { const w = .8 + t * .28 + (FI[i] - .5) * .3; s[0] = 164 * w; s[1] = 100 * w; s[2] = 74 * w; s[3] = .8 + FI[i] * .2; } }, 2, 2),
    agua: pinta((u, v, i, s) => cinza(s, 255, GR[i] * 2 + MD[i]), 5, 26),
  };

  /* ---------- fachadas: cor, vidro (azul do mapa de aspereza), relevo e janelas acesas ---------- */
  function fachada(w, h, fn, forca){
    const e = leve ? .5 : 1, cs = [0, 1, 2, 3].map(() => { const c = tela(w * e, h * e), g = c.getContext('2d'); g.scale(e, e); return [c, g]; });
    const [gc, gr, gh, ge] = cs.map(q => q[1]); ge.fillStyle = '#000'; ge.fillRect(0, 0, w, h);
    const ret = (x, y, a, b, c, rug, vid, alt, luz) => {
      gc.fillStyle = c; gc.fillRect(x, y, a, b); gr.fillStyle = `rgb(0,${Math.round(rug * 255)},${Math.round(vid * 255)})`; gr.fillRect(x, y, a, b);
      if (alt != null){ gh.fillStyle = `rgb(${alt},${alt},${alt})`; gh.fillRect(x, y, a, b); } if (luz){ ge.fillStyle = luz; ge.fillRect(x, y, a, b); }
    };
    fn(ret, gc, ge, gh);
    const W2 = cs[0][0].width, H2 = cs[0][0].height, hd = gh.getImageData(0, 0, W2, H2).data, hh = new Float32Array(W2 * H2); for (let i = 0; i < hh.length; i++) hh[i] = hd[i * 4] / 255;
    const ro = textura(cs[1][0]); return {map: textura(cs[0][0], true), roughnessMap: ro, metalnessMap: ro, normalMap: relevo(hh, W2, H2, forca || 3), emissiveMap: textura(cs[3][0], true)};
  }
  const LUZES = ['#ffcf8a', '#ffe2b4', '#ffd9a0', '#dfe9ff', '#ffc478'];
  const escorre = (g, x, y, w, h, a) => { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, `rgba(40,36,30,${a})`); q.addColorStop(1, 'rgba(40,36,30,0)'); g.fillStyle = q; g.fillRect(x, y, w, h); };
  const suja = (g, w, h) => { for (let i = 0; i < 90; i++) escorre(g, R() * w, R() * h, 4 + R() * 16, 30 + R() * 90, .03 + R() * .06); };
  function vidraca(ret, gc, x, y, w, h, o = {}){
    const luz = R() < (o.p || .34) ? pega(LUZES) : null, t = Math.floor(R() * 26), cor = o.cor || `rgb(${34 + t},${50 + t},${62 + t})`;
    ret(x, y, w, h, cor, .07, 1, 50, luz);
    if (R() < .55){ const c = h * (.2 + R() * .55); ret(x, y, w, c, pega(['#9aa09e', '#b8b2a4', '#7e8a90', '#c8c4b8']), .5, .55, 50, luz ? pega(['#8a6a3c', '#a88654']) : null); }
    const q = gc.createLinearGradient(x, y, x + w, y + h); q.addColorStop(0, 'rgba(255,255,255,.12)'); q.addColorStop(.5, 'rgba(255,255,255,0)'); gc.fillStyle = q; gc.fillRect(x, y, w, h);
  }
  const FA = [
    fachada(1024, 1024, (ret, gc) => { // escritórios: janelas em faixa com pilares
      ret(0, 0, 1024, 1024, '#dedcd6', .86, 0, 170); suja(gc, 1024, 1024);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++){ const x = i * 128, y = j * 128; ret(x + 8, y + 24, 112, 80, '#4c5258', .4, .6, 90); vidraca(ret, gc, x + 13, y + 29, 49, 70); vidraca(ret, gc, x + 66, y + 29, 49, 70); ret(x + 4, y + 104, 120, 7, '#f0eee8', .8, 0, 230); escorre(gc, x + 8, y + 111, 112, 17, .16); ret(x, y, 4, 128, '#c8c6c0', .85, 0, 215); }
    }),
    fachada(1024, 1024, (ret, gc) => { // cortina de vidro
      for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++){ const x = i * 64, y = j * 128, t = Math.floor(R() * 16); vidraca(ret, gc, x, y, 64, 98, {cor: `rgb(${38 + t},${66 + t},${82 + t})`, p: .26}); ret(x, y + 98, 64, 30, `rgb(${26 + t},${44 + t},${56 + t})`, .16, .9, 60); ret(x, y, 4, 128, '#8d979d', .35, .5, 200); }
      for (let j = 0; j < 8; j++){ ret(0, j * 128 + 96, 1024, 4, '#8d979d', .35, .5, 190); ret(0, j * 128, 1024, 3, '#7b858b', .35, .5, 190); }
    }, 2),
    fachada(1024, 1024, (ret, gc) => { // residencial
      ret(0, 0, 1024, 1024, '#eeebe4', .9, 0, 170); suja(gc, 1024, 1024);
      for (let j = 0; j < 8; j++) ret(0, j * 128 + 118, 1024, 10, '#d2cec4', .88, 0, 205);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++){ const x = i * 128, y = j * 128;
        if (i % 4 === 1 || i % 4 === 2){ ret(x + 14, y + 20, 100, 98, '#f6f4ee', .6, 0, 120); vidraca(ret, gc, x + 19, y + 25, 43, 90, {p: .42}); vidraca(ret, gc, x + 66, y + 25, 43, 90, {p: .42}); }
        else { ret(x + 30, y + 32, 68, 58, '#f6f4ee', .6, 0, 120); vidraca(ret, gc, x + 34, y + 36, 28, 50, {p: .3}); vidraca(ret, gc, x + 66, y + 36, 28, 50, {p: .3}); ret(x + 26, y + 90, 76, 5, '#d8d4ca', .8, 0, 230); escorre(gc, x + 30, y + 95, 68, 26, .2); } }
    }),
    fachada(1024, 1024, (ret, gc) => { // prédio antigo de pastilhas com persianas
      for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++){ const t = 196 + Math.floor(R() * 44); gc.fillStyle = `rgb(${t},${t},${t - 6})`; gc.fillRect(x * 8, y * 8, 7, 7); }
      { const im = [0, 0, 1024, 1024]; ret(...im, 'rgba(120,116,108,.22)', .55, 0, 170); } suja(gc, 1024, 1024);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++){ const x = i * 128, y = j * 128; ret(x + 18, y + 26, 92, 76, '#5a4a3c', .7, 0, 110); const luz = R() < .3 ? pega(LUZES) : null, fe = R();
        for (let q = 0; q < 3; q++) vidraca(ret, gc, x + 23 + q * 28, y + 31, 26, 66, {p: luz ? .9 : .05}); if (fe < .6) for (let q = 0; q < 66 * fe * 1.4; q += 5) ret(x + 23, y + 31 + q, 82, 4, '#a89a84', .75, 0, 150, '#000'); ret(x + 12, y + 102, 104, 7, '#e8e4da', .8, 0, 235); if (R() < .22){ ret(x + 40, y + 78, 44, 26, '#e4e4de', .6, 0, 250); ret(x + 46, y + 83, 24, 16, '#8a8c8a', .6, 0, 220); } }
    }),
  ];
  for (const f of FA) for (const k in f) f[k].repeat.set(1, 1);
  /* térreo do comércio: vitrine, porta de aço, loja cheia e portaria */
  const LOJA = fachada(2048, 512, (ret, gc, ge) => {
    ret(0, 0, 2048, 512, '#b9b5ac', .8, 0, 170);
    for (let b = 0; b < 4; b++){ const x = b * 512; ret(x, 0, 24, 512, '#8f8c86', .75, 0, 220); ret(x + 24, 0, 488, 100, '#6d6a66', .7, 0, 200);
      if (b === 0 || b === 2){
        ret(x + 24, 100, 488, 370, '#3a3f44', .4, .6, 90); for (let q = 0; q < 3; q++) ret(x + 32 + q * 160, 108, 152, 354, q === 1 ? '#263642' : '#2c3e4a', .06, 1, 50, '#7e6238');
        for (let l = 0; l < 4; l++) for (let q = 0; q < 26; q++){ if (R() < .25) continue; const px = x + 38 + q * 18, hh = 14 + R() * 34, c = pega(b ? ['#8a3a30', '#c89a3a', '#3a6a8a', '#e0d8c8', '#4a7a4a'] : ['#8a8478', '#5a4a3e', '#b89a78', '#3a3a44', '#a0504a']); if (q % 9 > 7) continue; gc.fillStyle = c; gc.globalAlpha = .62; gc.fillRect(px, 200 + l * 76 - hh, 13, hh); gc.globalAlpha = 1; ge.fillStyle = c; ge.globalAlpha = .7; ge.fillRect(px, 200 + l * 76 - hh, 13, hh); }
        const q = gc.createLinearGradient(x, 100, x + 400, 470); q.addColorStop(0, 'rgba(210,230,245,.26)'); q.addColorStop(.45, 'rgba(210,230,245,.03)'); q.addColorStop(1, 'rgba(210,230,245,.14)'); gc.fillStyle = q; gc.fillRect(x + 32, 108, 472, 354);
      } else if (b === 1){
        for (let y = 100; y < 480; y += 12){ ret(x + 30, y, 474, 8, '#a8acae', .45, .35, 210); ret(x + 30, y + 8, 474, 4, '#6a6e72', .6, .2, 120); }
        gc.lineWidth = 9; gc.lineCap = 'round'; for (let k = 0; k < 7; k++){ gc.strokeStyle = pega(['#2a4a9a', '#b03a4a', '#20242a', '#3a8a5a']); gc.globalAlpha = .7; gc.beginPath(); let px = x + 70 + k * 56, py = 380; gc.moveTo(px, py); for (let j = 0; j < 4; j++) gc.quadraticCurveTo(px + R() * 60 - 20, py - 70 * R(), px += R() * 24, py += R() * 60 - 34); gc.stroke(); } gc.globalAlpha = 1;
      } else {
        ret(x + 24, 100, 488, 412, '#4a4644', .25, .15, 150); for (let k = 0; k < 260; k++){ gc.fillStyle = `rgba(${R() < .5 ? '210,200,190' : '20,18,18'},.25)`; gc.fillRect(x + 24 + R() * 486, 100 + R() * 410, 3, 3); }
        ret(x + 150, 130, 220, 350, '#1c242a', .08, 1, 40, '#c8a468'); for (let k = 0; k < 12; k++) ret(x + 152 + k * 19, 130, 5, 350, '#22262a', .4, .5, 210, '#000');
      }
      ret(x, 480, 512, 32, '#55514d', .6, 0, 200); }
  }, 2.4);

  /* folhas (metade esquerda), palma (direita) e o halo macio */
  const texFolha = (() => {
    const c = tela(512, 256), g = c.getContext('2d');
    for (let i = 0; i < 520; i++){ const a = R() * TAU, r = Math.sqrt(R()) * 104, t = Math.floor(120 + R() * 118); g.save(); g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.rotate(R() * TAU); g.fillStyle = `rgb(${t},${t},${Math.floor(t * .86)})`; g.beginPath(); g.ellipse(0, 0, 11 + R() * 5, 4.6 + R() * 2, 0, 0, TAU); g.fill(); g.restore(); }
    g.strokeStyle = '#a8a080'; g.lineWidth = 5; g.beginPath(); g.moveTo(262, 128); g.lineTo(506, 128); g.stroke();
    for (let i = 0; i < 58; i++){ const x = 268 + i * 4.1, k = Math.sin(Math.min(1, (i + 5) / 62) * PI) * 104 + 8; for (const s of [-1, 1]){ const t = Math.floor(140 + R() * 100); g.strokeStyle = `rgb(${t},${t},${Math.floor(t * .8)})`; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + 16, 128 + s * k * .5, x + 30, 128 + s * k); g.stroke(); } }
    return textura(c, true, true);
  })();
  const halo = (w, h, fn) => { const c = tela(w, h), g = c.getContext('2d'); fn(g); return textura(c, false, true); };
  const texSombra = halo(128, 128, g => { const im = g.createImageData(128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++){ const a = Math.max(0, Math.abs(x - 63.5) / 64 - .5) * 2, b = Math.max(0, Math.abs(y - 63.5) / 64 - .55) / .45; im.data[(y * 128 + x) * 4 + 3] = 215 * Math.pow(Math.max(0, 1 - Math.hypot(a, b)), 1.4); } g.putImageData(im, 0, 0); });
  const texAo = halo(4, 64, g => { const q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.6, 'rgba(0,0,0,.18)'); q.addColorStop(1, 'rgba(0,0,0,.62)'); g.fillStyle = q; g.fillRect(0, 0, 4, 64); });
  const texFeixe = halo(128, 256, g => { const im = g.createImageData(128, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++){ const t = 1 - y / 255, lg = .22 + t * .75, k = Math.max(0, 1 - Math.abs(x / 63.5 - 1) / lg), v = k * k * Math.pow(1 - t, 1.3) * Math.min(1, t * 9), i = (y * 128 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); });
  const texTinta = halo(256, 256, g => { const im = g.createImageData(256, 256); for (let i = 0; i < 65536; i++){ const k = (i >> 8) % N * N + (i & 255) % N, v = FI[k] * .7 + MD[k] * .6; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255; im.data[i * 4 + 3] = v > .82 ? 90 : v > .74 ? 170 : 235; } g.putImageData(im, 0, 0); }); texTinta.wrapS = texTinta.wrapT = T.RepeatWrapping; texTinta.repeat.set(.5, .5);

  /* ---------- materiais: um só programa com a luz dos postes calculada por pixel ----------
     Os postes ficam sempre nos mesmos pontos de cada quarteirão; dobrando a cidade num quadrante bastam 4 lâmpadas. */
  const POSTES = `
uniform float uNoite; varying vec3 vPw;
float lampada(vec2 L, vec3 q, vec3 n){ vec3 d = vec3(L.x - q.x, 6.35 - q.y, L.y - q.z); float r2 = dot(d, d), iv = inversesqrt(r2); return max(0., dot(n, d) * iv * .85 + .15) * smoothstep(.08, .62, d.y * iv) * 125. / (r2 + 11.) * smoothstep(620., 120., r2); }
vec3 postes(vec3 n){
  if (uNoite < .01 || vPw.y > 6.3 || max(abs(vPw.x), abs(vPw.z)) > 333.) return vec3(0.);
  vec2 b = mod(vPw.xz + 320., 80.) - 40., s = vec2(b.x < 0. ? -1. : 1., b.y < 0. ? -1. : 1.); vec3 q = vec3(abs(b.x), vPw.y, abs(b.y)); n.xz *= s;
  return vec3(1., .74, .44) * uNoite * (lampada(vec2(33.9, 20.), q, n) + lampada(vec2(20., 33.9), q, n) + lampada(vec2(46.1, 20.), q, n) + lampada(vec2(20., 46.1), q, n));
}`;
  function remenda(m, o = {}){
    m.onBeforeCompile = s => {
      s.uniforms.uNoite = U.noite; s.uniforms.uTempo = U.tempo; s.uniforms.uRuido = U.ruido;
      let v = s.vertexShader, f = s.fragmentShader;
      v = v.replace('#include <common>', '#include <common>\nvarying vec3 vPw; uniform float uTempo;' + (o.vm ? '\nattribute vec3 aM; varying vec3 vM;' : ''));
      if (o.vento) v = v.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float q = max(0., transformed.y - 2.) * .02; transformed.x += sin(uTempo * 1.3 + transformed.x * .35 + transformed.z * .2) * q; transformed.z += cos(uTempo * 1.1 + transformed.z * .4) * q; }');
      v = v.replace('#include <project_vertex>', '#include <project_vertex>\nvPw = (modelMatrix * vec4(transformed, 1.)).xyz;' + (o.vm ? ' vM = aM;' : ''));
      f = f.replace('#include <common>', '#include <common>' + POSTES + (o.vm ? '\nvarying vec3 vM;' : '') + (o.macro ? '\nuniform sampler2D uRuido;' : '') + (o.agua ? '\nuniform float uTempo;' : ''));
      if (o.vm) f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vM.y;')
        .replace('#include <emissivemap_fragment>', 'if (vM.z > .5) totalEmissiveRadiance += vColor * (vM.z - .5) * 6. * uNoite; else totalEmissiveRadiance += vec3(1., .66, .32) * vM.z * 1.7 * uNoite;');
      if (o.vidro) f = f.replace('#include <color_fragment>', 'float vid = texture2D(roughnessMap, vUv).b; diffuseColor.rgb *= mix(vColor, vec3(1.), vid);');
      if (o.macro) f = f.replace('#include <color_fragment>', '#include <color_fragment>\n{ vec2 pr = vPw.xz + vPw.y * vec2(.8, .6); vec3 rr = texture2D(uRuido, pr * .0137).rgb; diffuseColor.rgb *= mix(.74, 1.26, rr.r) * mix(.86, 1.14, texture2D(uRuido, pr * .061).g); }');
      if (o.folha) f = f.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
      if (o.agua) f = f.replace('#include <normal_fragment_maps>', '{ vec3 a = texture2D(normalMap, vPw.xz * .035 + uTempo * vec2(.012, .008)).xyz * 2. - 1., b = texture2D(normalMap, vPw.zx * .09 - uTempo * vec2(.02, .013)).xyz * 2. - 1.; vec3 w = normalize(vec3((a.x + b.x) * .22, 1., (a.y + b.y) * .22)); normal = normalize((viewMatrix * vec4(w, 0.)).xyz); }');
      f = f.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse += material.diffuseColor * postes(inverseTransformDirection(normal, viewMatrix));');
      s.vertexShader = v; s.fragmentShader = f;
    };
    const k = 'p190' + JSON.stringify(o); m.customProgramCacheKey = () => k; return m;
  }
  const std = (p, o) => remenda(new T.MeshStandardMaterial(Object.assign({vertexColors: true}, p)), o);
  const n2 = v => new T.Vector2(v, v), deTx = (k, r, metal = 0) => std(Object.assign({roughness: r, metalness: metal, side: T.DoubleSide}, TX[k], {normalScale: n2(1)}), {macro: 1});
  const mats = {
    cor: std({}, {vm: 1}), gente: std({skinning: true, side: T.DoubleSide}, {vm: 1}),
    queimado: std({color: '#0b0a09'}, {vm: 1}),
    asfalto: deTx('asfalto', .88), calcada: deTx('calcada', .86), portuguesa: deTx('portuguesa', .7), concreto: deTx('concreto', .88), grama: deTx('grama', .96),
    reboco: deTx('reboco', .92), telha: deTx('telha', .84), zinco: deTx('zinco', .62, .12), tijolo: deTx('tijolo', .92),
    loja: std(Object.assign({roughness: 1, metalness: .75, emissive: new T.Color('#ffffff')}, LOJA), {vidro: 1}),
    folha: std({map: texFolha, alphaTest: .42, side: T.DoubleSide, roughness: .8, metalness: 0}, {folha: 1, vento: 1}),
    agua: std({color: '#ffffff', roughness: .13, metalness: .1, normalMap: TX.agua.normalMap}, {agua: 1}),
    tinta: std({map: texTinta, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: .7, metalness: 0}, {}),
    ao: new T.MeshBasicMaterial({map: texAo, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1}),
    sombra: new T.MeshBasicMaterial({map: texSombra, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3}),
    feixe: new T.MeshBasicMaterial({map: texFeixe, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: '#000000', polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false}),
    freio: new T.MeshBasicMaterial({color: new T.Color(2.1, .02, .012)}),
    fio: new T.LineBasicMaterial({color: lin('#15171a')}),
  };
  FA.forEach((f, i) => { mats['fach' + i] = std(Object.assign({roughness: 1, metalness: .72, emissive: new T.Color('#ffffff')}, f), {vidro: 1}); });
  const comLuz = [mats.loja, mats.fach0, mats.fach1, mats.fach2, mats.fach3], ligaLuz = m => comLuz.push(m);
  const sombraFolha = new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking, map: texFolha, alphaTest: .42});
  const SEM_SOMBRA = {asfalto: 1, calcada: 1, portuguesa: 1, concreto: 1, grama: 1, agua: 1, tinta: 1, ao: 1};
  mats.agua.fog = true;

  /* ---------- malha: junta peças numa geometria só (posição, normal, cor, uv em metros, aspereza/metal/luz) ---------- */
  const cores = new Map();
  const corLin = c => { let q = cores.get(c); if (!q){ const k = lin(c); cores.set(c, q = [k.r, k.g, k.b]); } return q; };
  const FACES = [[1, 0, 0, [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]], [-1, 0, 0, [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]], [0, 1, 0, [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]], [0, -1, 0, [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]], [0, 0, 1, [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [0, 0, -1, [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]]];
  const M4 = new T.Matrix4(), Q4 = new T.Quaternion(), E4 = new T.Euler(), V1 = new T.Vector3(), V2 = new T.Vector3(), N3 = new T.Matrix3();
  class Malha {
    constructor(){ this.p = []; this.n = []; this.c = []; this.u = []; this.m = []; this.rug = .82; this.ossos = null; }
    v(x, y, z, a, b, c, k, u, v, o){
      this.p.push(x, y, z); this.n.push(a, b, c); this.c.push(k[0], k[1], k[2]);
      if (u == null){ if (Math.abs(b) > .6){ u = o && o.gira ? z : x; v = o && o.gira ? x : -z; } else if (Math.abs(a) > Math.abs(c)){ u = -z * Math.sign(a); v = y; } else { u = x * Math.sign(c || 1); v = y; } }
      this.u.push(u, v); this.m.push(o && o.r != null ? o.r : this.rug, o && o.mt || 0, o && o.e || 0);
      if (this.ossos){ const q = this.peso(x, y, z); this.ossos.i.push(q[0], q[1], 0, 0); this.ossos.w.push(1 - q[2], q[2], 0, 0); }
    }
    poe(g, x, y, z, cor, o = {}){
      M4.compose(V1.set(x, y, z), Q4.setFromEuler(E4.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), V2.set(o.sx || 1, o.sy || 1, o.sz || 1)); N3.getNormalMatrix(M4);
      const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position, Nn = q.attributes.normal, k = corLin(cor), a = new T.Vector3(), b = new T.Vector3();
      for (let i = 0; i < P.count; i++){ a.fromBufferAttribute(P, i).applyMatrix4(M4); b.fromBufferAttribute(Nn, i).applyMatrix3(N3).normalize(); if (o.filtro) this.tmp = 1; this.v(a.x, a.y, a.z, b.x, b.y, b.z, k, null, null, o); }
      g.dispose(); if (q !== g) q.dispose(); return this;
    }
    caixa(x, y, z, w, h, d, cor, o){
      if (o && (o.rx || o.ry || o.rz)) return this.poe(new T.BoxGeometry(w, h, d), x, y, z, cor, o);
      const k = corLin(cor); w /= 2; h /= 2; d /= 2;
      for (const f of FACES){ if (f[1] < 0 && y - h < .03 && y > 0) continue; const q = f[3]; for (const i of [0, 1, 2, 0, 2, 3]) this.v(x + q[i][0] * w, y + q[i][1] * h, z + q[i][2] * d, f[0], f[1], f[2], k, null, null, o); }
      return this;
    }
    cil(x, y, z, r1, r2, h, cor, seg, o){ return this.poe(new T.CylinderGeometry(r1, r2, h, seg || 8), x, y, z, cor, o); }
    cone(x, y, z, r, h, cor, seg, o){ return this.poe(new T.ConeGeometry(r, h, seg || 6), x, y, z, cor, o); }
    bola(x, y, z, r, cor, o = {}){ const s = o.seg || 12; return this.poe(new T.SphereGeometry(r, s, Math.max(6, Math.round(s * .7))), x, y, z, cor, o); }
    tri(a, b, c, cor, o){ return this.poli([a, b, c], cor, o); }
    quad(a, b, c, d, cor, o){ return this.poli([a, b, c, d], cor, o); }
    /* polígono plano; o.uv dá as coordenadas da textura e o.cima vira a face para cima */
    poli(q, cor, o = {}){
      const [a, b, c] = q, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1, k = corLin(cor); nx /= l; ny /= l; nz /= l;
      const inv = o.cima !== false && ny < -1e-4; if (inv){ nx = -nx; ny = -ny; nz = -nz; }
      for (let i = 1; i < q.length - 1; i++) for (const j of inv ? [0, i + 1, i] : [0, i, i + 1]) this.v(q[j][0], q[j][1], q[j][2], nx, ny, nz, k, o.uv ? o.uv[j][0] : null, o.uv ? o.uv[j][1] : null, o);
      return this;
    }
    /* superfície P(u, v) com normais lisas; cel(i, j) devolve [cor, opções] ou null; tudo virado para fora de "centro" */
    grade(us, vs, P, cel, centro){
      const a = us.length, b = vs.length, pt = [], nm = [];
      for (let i = 0; i < a; i++) for (let j = 0; j < b; j++){ pt.push(P(us[i], vs[j], i, j)); nm.push([0, 0, 0]); }
      for (let i = 0; i < a - 1; i++) for (let j = 0; j < b - 1; j++){
        const q = [i * b + j, (i + 1) * b + j, (i + 1) * b + j + 1, i * b + j + 1], A = pt[q[0]], C = pt[q[2]], B = pt[q[1]], D = pt[q[3]];
        const ax = C[0] - A[0], ay = C[1] - A[1], az = C[2] - A[2], bx = D[0] - B[0], by = D[1] - B[1], bz = D[2] - B[2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
        for (const k of q){ nm[k][0] += nx; nm[k][1] += ny; nm[k][2] += nz; }
      }
      let voto = 0; for (let k = 0; k < pt.length; k++){ const n = nm[k], l = Math.hypot(n[0], n[1], n[2]) || 1; n[0] /= l; n[1] /= l; n[2] /= l; const c = typeof centro === 'function' ? centro(pt[k]) : centro; voto += n[0] * (pt[k][0] - c[0]) + n[1] * (pt[k][1] - c[1]) + n[2] * (pt[k][2] - c[2]); }
      const s = voto < 0 ? -1 : 1, od = s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      for (let i = 0; i < a - 1; i++) for (let j = 0; j < b - 1; j++){
        const c = cel(i, j); if (!c) continue; const q = [i * b + j, (i + 1) * b + j, (i + 1) * b + j + 1, i * b + j + 1], k = corLin(c[0]);
        for (const w of od){ const g = q[w], p = pt[g], n = nm[g]; this.v(p[0], p[1], p[2], n[0] * s, n[1] * s, n[2] * s, k, null, null, c[1]); }
      }
      return this;
    }
    geo(){
      const g = new T.BufferGeometry(), nt = this.p.length / 3, n8 = new Int8Array(nt * 4), c16 = new Uint16Array(nt * 3), m8 = new Uint8Array(nt * 4);
      for (let i = 0; i < nt; i++){ for (let k = 0; k < 3; k++){ n8[i * 4 + k] = Math.round(this.n[i * 3 + k] * 127); c16[i * 3 + k] = Math.round(this.c[i * 3 + k] * 65535); m8[i * 4 + k] = Math.round(this.m[i * 3 + k] * 255); } }
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.BufferAttribute(n8, 4, true)); g.setAttribute('color', new T.BufferAttribute(c16, 3, true)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('aM', new T.BufferAttribute(m8, 4, true));
      if (this.ossos){ g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.ossos.i, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.ossos.w, 4)); }
      g.computeBoundingSphere(); this.p = this.n = this.c = this.u = this.m = null; return g;
    }
    mesh(tipo){
      const k = tipo || 'cor', o = new T.Mesh(this.geo(), mats[k]); o.receiveShadow = k !== 'ao'; o.castShadow = !SEM_SOMBRA[k]; if (k === 'folha') o.customDepthMaterial = sombraFolha;
      if (k === 'ao') o.renderOrder = 1; else if (k === 'tinta') o.renderOrder = 2; return o;
    }
  }

  /* ---------- céu ---------- */
  const CEU = {topo: {value: new T.Color()}, hor: {value: new T.Color()}, sol: {value: new T.Vector3(0, 1, 0)}, corSol: {value: new T.Color()}, nuvem: {value: new T.Color()}, noite: U.noite, tempo: U.tempo, ruido: U.ruido, amb: {value: 0}, lua: {value: new T.Vector3(-.45, .62, .5).normalize()}};
  const fsCeu = `
uniform vec3 topo, hor, sol, corSol, nuvem, lua; uniform float noite, tempo, amb; uniform sampler2D ruido; varying vec3 vD;
float h3(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main(){
  vec3 d = normalize(vD); float y = max(d.y, 0.), sd = max(dot(d, sol), 0.);
  vec3 c = mix(hor, topo, 1. - pow(1. - y, 3.2));
  c += corSol * (pow(sd, 7.) * .1 + pow(sd, 90.) * .35) * (1. - noite);
  if (amb < .5){
    c += corSol * smoothstep(.99955, .9998, sd) * 14. * (1. - noite);
    if (noite > .02 && d.y > 0.){
      vec3 q = floor(d * 190.); float e = h3(q), r = length(fract(d * 190.) - .5); c += vec3(.8, .88, 1.) * step(.9965, e) * smoothstep(.42, .05, r) * noite * smoothstep(.02, .3, d.y) * (.5 + .5 * sin(tempo * 2. + e * 900.));
      float m = dot(d, lua); c += vec3(.85, .9, 1.) * (smoothstep(.99935, .9996, m) * 1.8 * (.7 + .5 * texture2D(ruido, d.xz * 9.).g) + pow(max(m, 0.), 260.) * .16) * noite;
    }
  }
  if (d.y > .012){
    vec2 p = d.xz / (d.y + .13); float a = texture2D(ruido, p * .085 + tempo * .0011).r, b = texture2D(ruido, p * .31 - tempo * .0016).g, den = a * .72 + b * .28, k = smoothstep(.5, .72, den) * smoothstep(.012, .2, d.y);
    float lz = texture2D(ruido, p * .085 + tempo * .0011 + sol.xz * .02).r; vec3 n = nuvem * (.72 + clamp((a - lz) * 3.4, -.3, .5)) + corSol * pow(sd, 5.) * .35 * (1. - noite); c = mix(c, n, k * .86);
  }
  if (amb > .5){ // no reflexo dos carros e vidros: chão e silhueta dos prédios
    float az = atan(d.z, d.x) * 3.2, h = .1 + .3 * fract(sin(floor(az * 2.) * 91.7) * 437.5); if (d.y < h){ vec3 pr = mix(hor * .42, vec3(.02, .022, .03), noite) * (.7 + .5 * fract(sin(floor(az * 2.) * 31.1) * 91.)); c = d.y < 0. ? mix(pr, hor * .2, smoothstep(0., -.12, d.y)) : pr; }
    c = min(c, vec3(6.)); c = mix(c, vec3(dot(c, vec3(.2126, .7152, .0722))) * vec3(1.05, 1., .94), .5 - noite * .2) * mix(1.75, 2.6, noite);
  }
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
}`;
  const matCeu = new T.ShaderMaterial({uniforms: CEU, vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); gl_Position = p.xyww; }', fragmentShader: fsCeu, side: T.BackSide, depthWrite: false, fog: false});
  const ceu = new T.Mesh(new T.SphereGeometry(50, 24, 16), matCeu); ceu.frustumCulled = false; ceu.renderOrder = -10;
  const matAmb = new T.ShaderMaterial({uniforms: Object.assign({}, CEU, {amb: {value: 1}}), vertexShader: matCeu.vertexShader, fragmentShader: fsCeu, side: T.BackSide, depthWrite: false, fog: false});
  const cenaAmb = new T.Scene(); { const q = new T.Mesh(ceu.geometry, matAmb); q.frustumCulled = false; cenaAmb.add(q); }

  /* ---------- pós-processamento: brilho das luzes, ACES, contraste e vinheta ---------- */
  function criaPos(r){
    const gl = r.getContext(); if (!r.capabilities.isWebGL2 || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
    const op = {type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false}, alvo = new T.WebGLMultisampleRenderTarget(4, 4, op); alvo.samples = 4;
    const sem = Object.assign({}, op, {depthBuffer: false}), A = [0, 1].map(() => [new T.WebGLRenderTarget(4, 4, sem), new T.WebGLRenderTarget(4, 4, sem)]);
    const c2 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), ce = new T.Scene(), q = new T.Mesh(new T.PlaneGeometry(2, 2)); q.frustumCulled = false; ce.add(q);
    const mk = (fs, u) => new T.ShaderMaterial({uniforms: u, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 v;' + fs, depthTest: false, depthWrite: false, toneMapped: false});
    const desce = mk('uniform sampler2D t; uniform vec2 p; uniform float lim; vec3 s(vec2 o){ vec3 c = min(texture2D(t, v + o * p).rgb, vec3(12.)); float l = max(c.r, max(c.g, c.b)); return c * max(0., l - lim) / max(l, 1e-4); } void main(){ gl_FragColor = vec4((s(vec2(-1., -1.)) + s(vec2(1., -1.)) + s(vec2(-1., 1.)) + s(vec2(1., 1.))) * .25, 1.); }', {t: {value: null}, p: {value: new T.Vector2()}, lim: {value: 1}});
    const borra = mk('uniform sampler2D t; uniform vec2 p; void main(){ vec3 c = texture2D(t, v).rgb * .227; c += (texture2D(t, v + p * 1.385).rgb + texture2D(t, v - p * 1.385).rgb) * .316; c += (texture2D(t, v + p * 3.231).rgb + texture2D(t, v - p * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }', {t: {value: null}, p: {value: new T.Vector2()}});
    const fim = mk(`uniform sampler2D t, b0, b1; uniform float ex, noite;
vec3 aces(vec3 c){ c *= ex / .6; c = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * c; c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .432951) + .238081); return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c, 0., 1.); }
void main(){ vec3 c = texture2D(t, v).rgb + texture2D(b0, v).rgb * .28 + texture2D(b1, v).rgb * .34; c = aces(c); float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.03);
  c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c)); vec2 q = v - .5; c *= 1. - dot(q, q) * .42; gl_FragColor = vec4(c, 1.); }`, {t: {value: null}, b0: {value: null}, b1: {value: null}, ex: {value: 1}, noite: U.noite});
    const passa = (m, d) => { q.material = m; r.setRenderTarget(d); r.render(ce, c2); };
    return {
      tamanho(w, h){ alvo.setSize(w, h); A.forEach((a, i) => { const k = i ? 12 : 4; for (const t of a) t.setSize(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k))); }); },
      desenha(cena, cam, ex){
        const som = r.shadowMap.autoUpdate; r.setRenderTarget(alvo); r.render(cena, cam); r.shadowMap.autoUpdate = false;
        let de = alvo; A.forEach(([a, b], i) => {
          desce.uniforms.t.value = de.texture; desce.uniforms.p.value.set(1 / de.width, 1 / de.height); desce.uniforms.lim.value = i ? 0 : 1.7; passa(desce, a);
          borra.uniforms.t.value = a.texture; borra.uniforms.p.value.set(1 / a.width, 0); passa(borra, b); borra.uniforms.t.value = b.texture; borra.uniforms.p.value.set(0, 1 / a.height); passa(borra, a); de = a;
        });
        fim.uniforms.t.value = alvo.texture; fim.uniforms.b0.value = A[0][0].texture; fim.uniforms.b1.value = A[1][0].texture; fim.uniforms.ex.value = ex; passa(fim, null); r.shadowMap.autoUpdate = som;
      },
    };
  }

  /* ---------- luz do dia, sombras e níveis ---------- */
  const NIVEIS = {alta: {dpr: 1.5, sombra: 2048, pos: true}, media: {dpr: 1.15, sombra: 1024, pos: false}, leve: {dpr: 1, sombra: 0, pos: false}};
  const C = {dT: lin('#2f6fc0'), dH: lin('#b4cfe4'), tT: lin('#33508c'), tH: lin('#f0a878'), nT: lin('#050a18'), nH: lin('#1b2436'), sA: lin('#fff0da'), sB: lin('#ff8a42'), lua: lin('#9ab8ff'), nD: lin('#ffffff'), nTa: lin('#f2a68c'), nN: lin('#1a2130')};
  function luzes(renderer, cena){
    renderer.outputEncoding = T.sRGBEncoding; renderer.shadowMap.type = T.PCFSoftShadowMap;
    const sol = new T.DirectionalLight('#fff', 1), hemi = new T.HemisphereLight('#fff', '#fff', .2); cena.add(sol, sol.target, hemi, ceu); cena.fog = new T.FogExp2('#9cc4e4', .0026);
    const AL = 85, sc = sol.shadow.camera; sc.left = sc.bottom = -AL; sc.right = sc.top = AL; sc.near = 1; sc.far = 420; sol.shadow.bias = -.0003; sol.shadow.normalBias = .025;
    const pm = new T.PMREMGenerator(renderer); let amb = null, horaAmb = -99, nivel = 'alta', pos = null, dia = 1, ex = 1, LV = 1, AV = 1;
    const dir = new T.Vector3(), cH = new T.Color(), ax = new T.Vector3(), ay = new T.Vector3(), foco = new T.Vector3(), cima = new T.Vector3(0, 1, 0);
    function tamanho(w, h){ LV = w; AV = h; renderer.setSize(w, h, false); if (pos){ const d = renderer.getPixelRatio(); pos.tamanho(Math.max(2, Math.floor(w * d)), Math.max(2, Math.floor(h * d))); } }
    function poeNivel(n){
      nivel = n; const q = NIVEIS[n]; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.dpr)); renderer.shadowMap.enabled = !!q.sombra; sol.castShadow = !!q.sombra;
      if (q.sombra && sol.shadow.mapSize.x !== q.sombra){ sol.shadow.mapSize.set(q.sombra, q.sombra); if (sol.shadow.map){ sol.shadow.map.dispose(); sol.shadow.map = null; } }
      if (q.pos && !pos) pos = criaPos(renderer); if (!q.pos) pos = null; renderer.toneMapping = pos ? T.NoToneMapping : T.ACESFilmicToneMapping;
      cena.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); tamanho(LV, AV);
    }
    function luz(hora, cam, px, pz, tempo){
      const a = (hora - 6) / 12 * PI, e = Math.sin(a), forca = suave(-.02, .24, e), tarde = suave(-.24, .02, e) * (1 - suave(.1, .52, e)); dia = suave(-.16, .22, e); const noite = 1 - dia;
      U.noite.value = suave(.35, .9, noite); U.tempo.value = tempo % 6000;
      dir.set(Math.cos(a), Math.max(.06, e) * .95, .42).normalize(); CEU.sol.value.set(Math.cos(a), e * .95, .42).normalize();
      CEU.topo.value.copy(C.nT).lerp(C.dT, dia).lerp(C.tT, tarde * .7); cH.copy(C.nH).lerp(C.dH, dia).lerp(C.tH, tarde * .8); CEU.hor.value.copy(cH); cena.fog.color.copy(cH); cena.fog.density = mist(.0036, .0024, dia);
      CEU.corSol.value.copy(C.sB).lerp(C.sA, suave(.05, .5, e)); CEU.nuvem.value.copy(C.nN).lerp(C.nD, dia).lerp(C.nTa, tarde * .75);
      if (forca > .001){ sol.color.copy(CEU.corSol.value); sol.intensity = 2.9 * forca; } else { dir.copy(CEU.lua.value); sol.color.copy(C.lua); sol.intensity = .16 * suave(.8, 1, noite); }
      hemi.color.copy(cH); hemi.groundColor.copy(cH).multiplyScalar(.35); hemi.intensity = mist(1.7, .22, dia); ex = mist(1.2, .74, dia); renderer.toneMappingExposure = ex;
      for (const m of comLuz) m.emissiveIntensity = U.noite.value * (m === mats.loja ? .75 : .85);
      mats.feixe.color.setRGB(.34, .31, .24).multiplyScalar(U.noite.value); mats.feixe.visible = U.noite.value > .02;
      // sombra acompanha a câmera, presa à grade de texels para não tremer
      cam.getWorldDirection(foco); foco.y = 0; foco.normalize().multiplyScalar(AL * .55); foco.x += px; foco.z += pz;
      const tx = AL * 2 / sol.shadow.mapSize.x; ax.crossVectors(cima, dir).normalize(); ay.crossVectors(dir, ax); const u = Math.round(foco.dot(ax) / tx) * tx, v = Math.round(foco.dot(ay) / tx) * tx, w = foco.dot(dir);
      sol.target.position.set(0, 0, 0).addScaledVector(ax, u).addScaledVector(ay, v).addScaledVector(dir, w); sol.position.copy(sol.target.position).addScaledVector(dir, 200);
      if (Math.abs(hora - horaAmb) > .34){ horaAmb = hora; const n = pm.fromScene(cenaAmb, 0, .1, 100); cena.environment = n.texture; if (amb) amb.dispose(); amb = n; }
      return noite;
    }
    return {luz, tamanho, poeNivel, nivel: () => nivel, dia: () => dia, desenha: cam => { if (pos) pos.desenha(cena, cam, ex); else { renderer.setRenderTarget(null); renderer.render(cena, cam); } }};
  }
  return {T, leve, mats, Malha, ligaLuz, corLin, lin, U, luzes, textura, tela, ceu, halo};
}
