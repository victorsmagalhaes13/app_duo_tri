/* Todo Mundo Vendo — as provas. Cada uma: criar(C) → { inicio, chao, passo, ia, colide?, gelo?, caiu?, hud?, cam }.
   C (jogo.js): { g, atores, eu, t, dif, elimina(a), chega(a), msg(txt, ms), ponto(a, n) } */
(function(){
'use strict';
const S = window.Salao, V = window.TMV, { TAU, rand, clamp, pick, angDif, malha, mat, rbox, cil, esf, toro, brilho, cor } = V;
const P = V.PROVAS = [];
const anda = (a, x, z, perto) => { const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz); if (d < (perto || .3)){ a.ix = a.iz = 0; return d; } const k = Math.min(1, d / .8); a.ix = dx / d * k; a.iz = dz / d * k; return d; };
const roda = (i, n, r) => { const g = i / n * TAU; return { x: Math.sin(g) * r, z: Math.cos(g) * r, yaw: g + Math.PI }; };
const disco = (C, r, c1, c2, c3) => { V.fundida([
  { g: cil(r, r - .5, 1.1, 56), c: c1, p: [0, -.56, 0] }, { g: cil(r - .35, r - .35, .1, 56), c: c2, p: [0, -.045, 0] }, { g: cil(r * .66, r * .66, .1, 48), c: c3, p: [0, -.035, 0] }, { g: cil(r * .33, r * .33, .1, 40), c: c2, p: [0, -.025, 0] },
  { g: cil(1.6, 2.6, 9, 20), c: '#4b2f8c', p: [0, -5.4, 0] }, { g: toro(1, .035), c: '#ffffff', p: [0, -.25, 0], s: [r, r, 4], r: [Math.PI / 2, 0, 0] }], C.g); return (x, z) => x * x + z * z < r * r ? .03 : null; };
const pessoa = a => a.eu ? 'Você' : a.nome;

/* ---------- 1. Chuva de Prêmios ---------- */
P.push({ id: 'chuva', nome: 'Chuva de Prêmios', icone: '🪙', tipo: 'pontos', tempo: 45, acao: 'arranca', categoria: 'Agilidade',
  desc: 'O céu abriu: moedas valem 1, diamantes valem 3. As bombas de gosma tiram 2 pontos e deixam você tonto.',
  dicas: ['Os círculos no chão mostram onde cada coisa vai cair', 'A arrancada empurra os rivais'], ceu: ['#2a1a78', '#7a45e0', '#ff9fd0'], cores: ['#ff4d8d', '#ffd23f', '#38d0ff'],
  criar(C){
    const r = 11, chao = disco(C, r, '#7a3fe0', '#ffd23f', '#ffb52e'), itens = []; let prox = .4;
    const gM = V.geo('moeda', () => { const g = new THREE.CylinderGeometry(.36, .36, .1, 20); g.rotateX(Math.PI / 2); return g; }), gD = V.geo('diam', () => new THREE.OctahedronGeometry(.42));
    const gR = V.geo('mira', () => { const g = new THREE.RingGeometry(.62, .8, 26); g.rotateX(-Math.PI / 2); return g; });
    const cs = { moeda: '#ffc928', diam: '#3fe0ff', bomba: '#57d93a' };
    function nasce(){
      const q = Math.random(), tipo = q < .26 ? 'bomba' : q < .4 ? 'diam' : 'moeda', a = rand(0, TAU), d = Math.sqrt(Math.random()) * (r - 1.2), x = Math.sin(a) * d, z = Math.cos(a) * d;
      const m = malha(tipo === 'moeda' ? gM : tipo === 'diam' ? gD : esf(.5, 14), cs[tipo], x, 15, z, C.g); m.receiveShadow = false;
      if (tipo === 'bomba') malha(cil(.12, .15, .22, 10), '#33235e', 0, .52, 0, m);
      const alvo = malha(gR, brilho(tipo === 'bomba' ? '#ff2e4d' : cs[tipo], .8), x, .07, z, C.g); alvo.castShadow = false;
      itens.push({ tipo, x, z, y: 15, m, alvo, t: 0, v: rand(8, 11) + C.t * .06 });
    }
    const tira = i => { const o = itens[i]; C.g.remove(o.m, o.alvo); itens.splice(i, 1); };
    return { chao, cam: { dist: 10, alt: 6.2 }, centro: [0, 0], raio: 19, inicio: (i, n) => roda(i, n, 6.5),
      passo(dt){
        prox -= dt; if (prox <= 0){ prox = rand(.13, .3) * (12 / (C.atores.length + 5)); nasce(); }
        for (let i = itens.length - 1; i >= 0; i--){
          const o = itens[i]; o.m.rotation.y += dt * 3.5; o.t += dt;
          if (o.y > .55){ o.y -= o.v * dt; if (o.y <= .55){ o.y = .55; o.t = 0;
            if (o.tipo === 'bomba'){ V.solta(o.x, .5, o.z, { n: 18, cores: ['#57d93a', '#9cff5a', '#2fa81e'], vel: 6 });
              for (const a of C.atores) if (Math.hypot(a.x - o.x, a.z - o.z) < 1.75 && a.y < 1.4){ const d = Math.hypot(a.x - o.x, a.z - o.z) || 1; V.empurra(a, (a.x - o.x) / d * 4, 4, (a.z - o.z) / d * 4, 1.1); C.ponto(a, -2); }
              if (C.eu && Math.hypot(C.eu.x - o.x, C.eu.z - o.z) < 6) S.sfx('stomp'); tira(i); continue; } } }
          o.m.position.y = o.y + (o.y <= .55 ? Math.sin(o.t * 5) * .08 : 0); o.alvo.scale.setScalar(clamp(o.y / 9, .5, 1.25)); o.alvo.visible = o.y > .6;
          if (o.y <= .55 && o.t > 3.2){ tira(i); continue; }
          if (o.tipo !== 'bomba' && o.y < 1.9){ const a = C.atores.find(a => a.tonto <= 0 && Math.hypot(a.x - o.x, a.z - o.z) < .95 && Math.abs(a.y + .7 - o.y) < 1.4);
            if (a){ C.ponto(a, o.tipo === 'diam' ? 3 : 1); if (a.eu) S.sfx('coin', 1, o.tipo === 'diam' ? 1.4 : 1); V.solta(o.x, o.y, o.z, { n: 7, cores: [cs[o.tipo], '#ffffff'], vel: 3, vida: .5 }); tira(i); } }
        }
      },
      caiu(a){ a.x *= .6; a.z *= .6; a.y = 6; a.vx = a.vz = a.vy = 0; C.ponto(a, -1); },
      ia(a, dt){
        const m = a.mem; m.t = (m.t || 0) - dt;
        if (m.t <= 0 || !itens.includes(m.o)){ m.t = rand(.25, .8 - a.sk * .4); let mv = -1; m.o = null; for (const o of itens){ if (o.tipo === 'bomba') continue; const d = Math.hypot(o.x - a.x, o.z - a.z), v = (o.tipo === 'diam' ? 2.4 : 1) * rand(.55 + a.sk * .4, 1) / (d + 1.5); if (d < 7 + a.sk * 6 && v > mv){ mv = v; m.o = o; } } }
        if (m.o) anda(a, m.o.x, m.o.z, .2); else anda(a, 0, 0, 3);
        for (const o of itens) if (o.tipo === 'bomba' && o.y < 5 && Math.hypot(o.x - a.x, o.z - a.z) < 2.1 && Math.sin(o.x * 91 + a.sk * 57) < a.sk * 1.5 - .3){ a.ix = a.x - o.x; a.iz = a.z - o.z; }
      } };
  } });

/* ---------- 2. Varre-Tudo ---------- */
P.push({ id: 'varre', nome: 'Varre-Tudo', icone: '🧹', tipo: 'resiste', tempo: 80, acao: 'abaixa', categoria: 'Resistência',
  desc: 'O braço baixo pede pulo. O braço alto, que entra depois, pede para abaixar. Quem for varrido cai na piscina.',
  dicas: ['O braço acelera o tempo todo', 'Perto do centro ele chega mais devagar, mas dá menos tempo de ver'], ceu: ['#0f3a7a', '#2fa4e8', '#c8fff0'], cores: ['#1fc8b4', '#ffd23f', '#ff6fcf'],
  criar(C){
    const r = 8.2, chao = disco(C, r, '#ff4d8d', '#fff1d6', '#38d0ff'), braco = (c, y, dois) => { const g = new THREE.Group(), pc = [];
      for (const s of dois ? [0, 1] : [0]) for (let i = 0; i < 9; i++) pc.push({ g: cil(.23, .23, .92, 14), c: i % 2 ? '#ffffff' : c, p: [0, 0, (s ? -1 : 1) * (.7 + i * .9)], r: [Math.PI / 2, 0, 0] });
      V.fundida(pc, g); g.position.y = y; C.g.add(g); return g; };
    malha(cil(.55, .8, 2.3, 24), '#7a3fe0', 0, 1.1, 0, C.g); malha(esf(.62, 18), '#ffd23f', 0, 2.5, 0, C.g);
    const b = [{ m: braco('#ff3048', .34, false), y: .34, a: .55, w: 1.15, cai: 1, alt: false, n: 1 }, { m: braco('#ff3048', .34, false), y: .34, a: 0, w: 0, alt: false, n: 1, off: true }, { m: braco('#7a3fe0', 1.42, false), y: 1.42, a: 2, w: 0, alt: true, n: 1, off: true }];
    b[1].m.visible = b[2].m.visible = false;
    let avisoAlto = false, dobro = false;
    const falta = (o, a) => { const g = Math.atan2(a.x, a.z), d = ((g - o.a) * Math.sign(o.w || 1) % TAU + TAU) % TAU; return d / Math.max(.2, Math.abs(o.w)); };
    return { chao, cam: { dist: 9.6, alt: 5.8 }, centro: [0, 0], raio: 16, agua: -3.2, inicio: (i, n) => roda(i + .5, n, 5.7),
      passo(dt){
        const t = C.t; b[0].w = b[1].w = b[2].w = Math.min(2.4, 1.15 + t * .03);
        if (t > 11 && !avisoAlto){ avisoAlto = true; b[2].off = false; b[2].m.visible = true; b[2].cai = 1; C.msg('Braço alto: abaixe!', 1600); }
        if (t > 30 && !dobro){ dobro = true; b[1].off = false; b[1].m.visible = true; b[1].cai = 1; C.msg('Agora são dois braços baixos!', 1600); }
        const quarto = clamp((t - 25) / 4, 0, 1); /* o alto fica sempre longe dos baixos: nunca chegam juntos */
        for (const o of b){ if (o.off) continue; o.a += o.w * dt; if (o === b[1]) o.a = b[0].a + Math.PI; if (o === b[2]) o.a = b[0].a + Math.PI - quarto * Math.PI / 2 + Math.sin(t * .7) * .55 * (1 - quarto); o.m.rotation.y = o.a; o.cai = Math.max(0, (o.cai || 0) - dt / 1.8); o.m.position.y = o.y + o.cai * 4; if (o.cai > 0) continue;
          for (const a of C.atores){ if (!a.vivo || a.y < -.4) continue; const d = Math.hypot(a.x, a.z); if (d > r + .4 || d < .5) continue;
            const dif = angDif(o.a, Math.atan2(a.x, a.z)), lat = Math.abs(Math.sin(dif)) * d; if (Math.cos(dif) < 0 || lat > .23 + .27) continue;
            const acerta = o.alt ? a.y + (a.abaixa && a.chao ? 1.08 : 1.7) > 1.2 && a.y < 1.65 : a.y < .5;
            if (acerta && a.tonto <= 0){ const s = Math.sign(o.w), f = 7 + Math.abs(o.w) * 2.4, g = Math.atan2(a.x, a.z); V.empurra(a, Math.cos(g) * s * f + Math.sin(g) * 6, 7, -Math.sin(g) * s * f + Math.cos(g) * 6, 2.5); V.solta(a.x, 1, a.z, { n: 12 }); } } }
        for (const a of C.atores){ const d = Math.hypot(a.x, a.z); if (a.vivo && d < 1.15 && d > .01){ a.x *= 1.15 / d; a.z *= 1.15 / d; } }
      },
      ia(a, dt){
        const m = a.mem; if (m.r == null){ m.r = rand(4.3, 6.4); m.g = Math.atan2(a.x, a.z); m.v = {}; }
        anda(a, Math.sin(m.g) * m.r, Math.cos(m.g) * m.r, .5); a.abaixa = false;
        b.forEach((o, i) => { if (o.off) return; const f = falta(o, a); if (f > .9){ m.v[i] = null; return; }
          if (m.v[i] == null){ const erro = (.008 + C.t * .0013) * (1.75 - a.sk * 1.35); m.v[i] = Math.random() < erro ? -1 : rand(.17, .25); }
          if (m.v[i] < 0) return; if (o.alt){ if (f < .34) a.abaixa = true; } else if (f < m.v[i] + .04 && a.chao) V.pular(a); });
        if (b[2] && !b[2].off && m.v[2] !== -1){ const g = Math.atan2(a.x, a.z), at = ((o => ((o.a - g) * Math.sign(o.w) % TAU + TAU) % TAU)(b[2])) / Math.abs(b[2].w); if (at < .16) a.abaixa = true; }
      } };
  } });

/* ---------- 3. Piso da Memória ---------- */
const SIMB = [['★', '#ffd23f'], ['♥', '#ff4d6d'], ['●', '#38a3ff'], ['◆', '#54d66a'], ['▲', '#ff8a3d'], ['✚', '#a06bff']];
P.push({ id: 'memoria', nome: 'Piso da Memória', icone: '🧠', tipo: 'resiste', tempo: 110, acao: 'arranca', categoria: 'Memória',
  desc: 'Decore os símbolos do piso antes que eles se apaguem. Quando um símbolo for chamado, corra até ele: o resto do chão some.',
  dicas: ['Guarde pelo menos um lugar de cada símbolo', 'A cada rodada há menos tempo'], ceu: ['#3a1470', '#b03fc8', '#ffc58a'], cores: ['#7a5cff', '#ff8a3d', '#54d66a'],
  criar(C){
    const N = 4, L = 3.3, casas = [], tex = i => V.tex('simb' + i, 256, 256, (x, w, h) => { const s = SIMB[i] || ['?', '#7a5cff']; x.fillStyle = s[1]; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 12; x.strokeRect(14, 14, w - 28, h - 28); x.fillStyle = '#fff'; x.font = '800 170px "Segoe UI Symbol","Noto Sans Symbols 2",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s[0], w / 2, h / 2 + 8); });
    const mt = [...SIMB.map((s, i) => i), 9].map(i => new THREE.MeshToonMaterial({ map: tex(i) }));
    const gTop = V.geo('topo', () => { const g = new THREE.PlaneGeometry(L * .93, L * .93); g.rotateX(-Math.PI / 2); return g; });
    for (let i = 0; i < N * N; i++){ const x = (i % N - 1.5) * L, z = ((i / N | 0) - 1.5) * L, g = new THREE.Group(); g.position.set(x, 0, z); malha(rbox(L * .98, .6, L * .98, .16), '#ffffff', 0, -.33, 0, g); const t = malha(gTop, mt[6], 0, .012, 0, g); t.castShadow = false; C.g.add(g); casas.push({ x, z, g, t, s: 0, y: 0, cai: false }); }
    V.fundida([{ g: cil(1.8, 2.6, 8, 20), c: '#5a2fa0', p: [0, -7.4, 0] }, { g: rbox(N * L + .8, .5, N * L + .8, .2), c: '#2b1658', p: [0, -5.2, 0] }], C.g);
    const tela = new THREE.Group(); tela.position.set(0, 5.4, -12.5); V.fundida([{ g: rbox(5.4, 5, .5, .3), c: '#ff4d8d' }, { g: rbox(4.6, 4.2, .3, .2), c: '#2b1658', p: [0, 0, .2] }, { g: cil(.3, .3, 9, 10), c: '#5a2fa0', p: [0, -6.5, -.1] }], tela);
    const placa = malha(new THREE.PlaneGeometry(3.7, 3.7), mt[6], 0, 0, .37, tela); placa.castShadow = false; C.g.add(tela);
    let fase = 'mostra', t = 0, rodada = 0, dur = 0, alvo = 0;
    const tipos = () => Math.min(6, 3 + (rodada >> 1));
    function sorteia(){ const n = tipos(), l = []; for (let i = 0; i < 16; i++) l.push(i % n); S.shuffle(l); casas.forEach((c, i) => { c.s = l[i]; c.t.material = mt[c.s]; c.cai = false; }); placa.material = mt[6]; fase = 'mostra'; t = 0; dur = Math.max(1.9, 4.4 - rodada * .33); C.atores.forEach(a => { a.mem.certo = null; }); if (C.eu && C.eu.vivo) C.msg('Decore o piso!', 1300); S.sfx('score'); }
    sorteia();
    return { cam: { dist: 9.5, alt: 7.2 }, centro: [0, 0], raio: 17, agua: -5.6, inicio: (i, n) => ({ x: (i % 4 - 1.5) * 2.6 + rand(-.4, .4), z: ((i / 4 | 0) - (n > 4 ? 1 : 0)) * 2.6 + .7, yaw: Math.PI }),
      chao: (x, z) => { const i = Math.round(x / L + 1.5), j = Math.round(z / L + 1.5); if (i < 0 || j < 0 || i > 3 || j > 3) return null; const c = casas[j * N + i]; return c.y < -.25 ? null : c.y; },
      get chamado(){ return fase === 'corre' ? SIMB[alvo] : null; }, casas, get alvo(){ return alvo; }, get fase(){ return fase; },
      passo(dt){
        t += dt; for (const c of casas){ const q = c.cai ? -9 : 0; c.y += (q - c.y) * (1 - Math.exp(-dt * (c.cai ? 4 : 9))); if (!c.cai && c.y > -.05) c.y = 0; c.g.position.y = c.y; }
        if (fase === 'mostra' && t > dur){ fase = 'espera'; t = 0; casas.forEach(c => { c.t.material = mt[6]; }); S.sfx('flip'); }
        else if (fase === 'espera' && t > .8){ fase = 'corre'; t = 0; alvo = Math.random() * tipos() | 0; dur = Math.max(1.75, 3.5 - rodada * .19); placa.material = mt[alvo]; S.sfx('bump'); }
        else if (fase === 'corre'){ if (t > dur){ fase = 'cai'; t = 0; casas.forEach(c => { c.t.material = mt[c.s]; c.cai = c.s !== alvo; }); S.sfx('drain'); } }
        else if (fase === 'cai' && t > 1.7){ fase = 'volta'; t = 0; casas.forEach(c => { c.cai = false; }); }
        else if (fase === 'volta' && t > .9){ rodada++; sorteia(); }
      },
      hud(){ return fase === 'corre' ? { simbolo: SIMB[alvo], k: 1 - t / dur } : fase === 'mostra' ? { txt: 'Decore', k: 1 - t / dur } : null; },
      ia(a, dt){
        const m = a.mem;
        if (fase === 'corre'){ if (m.certo == null){ m.at = rand(.15, .75 - a.sk * .4); const lembra = Math.random() < .985 - rodada * .032 * (1.8 - a.sk * 1.4) - (1 - a.sk) * .045; const ok = casas.filter(c => c.s === alvo), l = lembra ? ok : casas; l.sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z)); m.certo = lembra ? l[Math.random() < .75 ? 0 : Math.min(1, l.length - 1)] : pick(l); m.ox = rand(-.9, .9); m.oz = rand(-.9, .9); }
          if (t > m.at) anda(a, m.certo.x + m.ox, m.certo.z + m.oz, .25); else a.ix = a.iz = 0; }
        else if (fase === 'mostra' || fase === 'espera'){ m.w = (m.w || 0) - dt; if (m.w <= 0){ m.w = rand(.8, 2); m.x = rand(-4, 4); m.z = rand(-4, 4); } anda(a, m.x, m.z, .5); a.ix *= .5; a.iz *= .5; }
        else a.ix = a.iz = 0;
      } };
  } });

/* ---------- pistas em linha reta (z negativo = frente) ---------- */
const volta = (C, a) => { const c = a.mem.ponto || { x: 0, z: 0 }; Object.assign(a, { x: c.x + rand(-1.6, 1.6), z: c.z, y: 2.5, vx: 0, vy: 0, vz: 0, tonto: .35 }); a.mem.pulou = null; if (a.eu){ V.camCorta(); C.msg('De volta ao ponto de controle', 1100); } };
function botaoFinal(C, z){ const g = new THREE.Group(); g.position.z = z; const pc = [{ g: cil(1.5, 1.7, .7, 28), c: '#ffffff', p: [0, .35, 0] }, { g: cil(1.1, 1.1, .5, 28), c: '#ff3048', p: [0, .85, 0] }];
  for (const x of [-1, 1]) pc.push({ g: cil(.4, .5, 6.4, 14), c: '#7a3fe0', p: [x * 4.4, 3.2, 1.5] }, { g: esf(.75, 14), c: '#ffd23f', p: [x * 4.4, 6.7, 1.5] });
  for (let i = 0; i < 12; i++) pc.push({ g: rbox(.72, .9, .3, .08), c: V.FESTA[i % 6], p: [-4 + i * .73, 6 + Math.sin(i / 11 * Math.PI) * .9, 1.5], r: [0, 0, (5.5 - i) * -.07] });
  V.fundida(pc, g); C.g.add(g); }
const marca = (C, z, larg) => { for (let i = 0; i < larg * 2; i++) for (let j = 0; j < 2; j++){ const m = malha(V.geo('xad', () => new THREE.BoxGeometry(.5, .02, .5)), (i + j) % 2 ? '#ffffff' : '#2c2a4a', -larg / 2 + .25 + i * .5, .02, z + j * .5, C.g); m.castShadow = false; } };

/* ---------- 4. Circuito Maluco ---------- */
P.push({ id: 'circuito', nome: 'Circuito Maluco', icone: '🏁', tipo: 'corrida', tempo: 85, acao: 'arranca', categoria: 'Agilidade',
  desc: 'Barreiras, sacos de pancada, plataformas e bolas rolando. Chegue ao botão vermelho antes dos outros.',
  dicas: ['Caiu? Você volta do último ponto de controle', 'Pule e arranque no ar para ir mais longe'], ceu: ['#1d5fd0', '#58c6ff', '#fff0b8'], cores: ['#ff8a3d', '#1fc8b4', '#ffd23f'],
  criar(C){
    const pl = [], peças = [], barr = [], sacos = [], giros = [], bolas = [], salto = [], pontos = [{ x: 0, z: -1 }];
    const base = (x, z, w, d, c, c2) => { pl.push({ x, z, w, d, y: 0 }); peças.push({ g: rbox(w, 1, d, .22), c, p: [x, -.5, z] }, { g: rbox(w - .7, .1, d - .7, .04), c: c2, p: [x, -.035, z] }); for (const s of [-1, 1]) peças.push({ g: cil(.35, .5, 7, 10), c: '#5a3aa8', p: [x + s * (w / 2 - 1), -4.2, z] }); };
    const chaoMovel = (z, amp, w, f) => { const m = malha(rbox(4.4, .7, 4.2, .2), '#ffd23f', 0, -.35, z, C.g); malha(rbox(3.6, .08, 3.4, .03), '#ff8a3d', 0, .34, 0, m); const o = { x: 0, z, w: 4.4, d: 4.2, y: 0, m, amp, wv: w, f, vx: 0 }; pl.push(o); return o; };
    base(0, -7, 10, 22, '#ff4d8d', '#ff9cc2'); marca(C, -.6, 9);
    for (const z of [-7, -12.5]) barr.push(z); base(0, -31.7, 10, 21.6, '#1fc8b4', '#8ff0de');
    [[-26.5, 1.9, 0], [-32, 2.15, 2], [-37.5, 2.4, 4]].forEach(([z, w, f]) => { const g = new THREE.Group(); g.position.set(0, 7.2, z); V.fundida([{ g: cil(.08, .08, 5.2, 8), c: '#ffffff', p: [0, -2.6, 0] }, { g: cil(.8, .8, 1.7, 20), c: '#ff3048', p: [0, -5.9, 0] }, { g: cil(.82, .82, .35, 20), c: '#ffffff', p: [0, -5.9, 0] }], g); C.g.add(g); sacos.push({ g, z, w, f, x: 0 });
      for (const s of [-1, 1]) peças.push({ g: cil(.2, .25, 7.4, 10), c: '#7a5cff', p: [s * 5.4, 3.5, z] }); peças.push({ g: cil(.17, .17, 11, 10), c: '#ffd23f', p: [0, 7.2, z], r: [0, 0, Math.PI / 2] }); });
    const mov = [chaoMovel(-47.2, 1.7, .9, 0), chaoMovel(-53.6, 2.2, 1.05, 2), chaoMovel(-60, 2.5, 1.2, 4)];
    base(0, -75.2, 11, 22, '#7a5cff', '#c3b4ff'); for (const [z, w] of [[-71, 1.7], [-80.5, -2.1]]){ const g = new THREE.Group(), pc = [{ g: cil(.45, .6, 1.1, 18), c: '#ffd23f', p: [0, .5, 0] }]; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) pc.push({ g: cil(.2, .2, .86, 12), c: i % 2 ? '#ffffff' : '#ff3048', p: [0, .38, s * (.75 + i * .84)], r: [Math.PI / 2, 0, 0] }); V.fundida(pc, g); g.position.z = z; C.g.add(g); giros.push({ g, z, w, a: 0 }); }
    base(0, -103, 10, 27, '#38a3ff', '#dff6ff'); base(0, -122, 12, 10, '#ff4d8d', '#ffd23f'); botaoFinal(C, -122.5);
    for (let i = 0; i < 4; i++){ const m = malha(esf(1, 20), i % 2 ? '#ff8a3d' : '#ffd23f', 0, 1, -115, C.g); malha(toro(1, .09), '#ffffff', 0, 0, 0, m); bolas.push({ m, z: -116 + i * 7, x: [-3, 1, 3, -1][i], v: 5.2 + i * .35 }); }
    V.fundida(peças, C.g);
    for (const z of barr) malha(rbox(10, .72, .5, .2), '#ffd23f', 0, .36, z, C.g);
    for (const [z0, x] of [[-17.75, 0], [-42.2, 0], [-49, 1], [-55.4, 1], [-61.8, 1], [-85.95, 0], [-116.2, 0]]) salto.push(z0);
    [-23, -40.7, -65.4, -84, -91, -118.5].forEach(z => pontos.push({ x: 0, z }));
    const xEm = (o, t) => Math.sin(t * o.wv + o.f) * o.amp;
    return { cam: { dist: 9, alt: 5 }, reta: 124, agua: -4, inicio: (i, n) => ({ x: (i % 6 - 2.5) * 1.45, z: 2.2 - (i / 6 | 0) * 1.6, yaw: Math.PI }),
      chao: (x, z, y, a) => { for (const o of pl) if (Math.abs(x - o.x) < o.w / 2 + .12 && Math.abs(z - o.z) < o.d / 2 + .12){ if (a) a.mem.plat = o; return o.y; } if (a) a.mem.plat = null; return null; },
      gelo: a => a.z < -90 && a.z > -116.4,
      passo(dt){
        const t = C.t; for (const o of mov){ const x = xEm(o, t); o.vx = x - o.x; o.x = x; o.m.position.x = x; }
        for (const a of C.atores){ if (a.chao && a.mem.plat && a.mem.plat.vx) a.x += a.mem.plat.vx; }
        for (const s of sacos){ const g = Math.sin(t * s.w + s.f) * .82; s.g.rotation.z = g; s.x = Math.sin(g) * 5.9; s.y = 7.2 - Math.cos(g) * 5.9; }
        for (const o of giros){ o.a += o.w * dt; o.g.rotation.y = o.a; }
        for (const b of bolas){ b.z += b.v * dt; if (b.z > -88){ b.z = -116; b.x = rand(-3.8, 3.8); } b.m.position.set(b.x, b.z > -89.6 ? 1 - (b.z + 89.6) * 3 : 1, b.z); b.m.rotation.x += b.v * dt; }
        for (const a of C.atores){ if (a.chegou) continue;
          for (const p of pontos) if (a.chao && a.z < p.z && (!a.mem.ponto || p.z < a.mem.ponto.z)){ const novo = a.mem.ponto; a.mem.ponto = p; if (a.eu && novo){ S.sfx('score'); } }
          if (a.tonto <= .1){
            for (const s of sacos) if (Math.abs(a.z - s.z) < 1.15 && Math.abs(a.x - s.x) < 1.12 && a.y + 1.4 > s.y - .9 && a.y < s.y + .9){ V.empurra(a, Math.sign(Math.cos(C.t * s.w + s.f)) * 9, 4.5, 2, .75); V.solta(a.x, 1, a.z, { n: 9 }); }
            for (const o of giros){ const dx = a.x, dz = a.z - o.z, d = Math.hypot(dx, dz); if (d < 4.9 && d > .6 && a.y < .52){ const f = angDif(o.a, Math.atan2(dx, dz)); if (Math.abs(Math.sin(f)) * d < .48){ const g = Math.atan2(dx, dz), s = Math.sign(o.w) * 7.5; V.empurra(a, Math.cos(g) * s, 5, -Math.sin(g) * s, .7); V.solta(a.x, .6, a.z, { n: 9 }); } } }
            for (const b of bolas) if (Math.hypot(a.x - b.x, a.z - b.z) < 1.3 && a.y < 1.5 && b.z < -89){ V.empurra(a, (a.x - b.x) * 4, 4.5, 8, .7); V.solta(a.x, .8, a.z, { n: 9 }); }
          }
          if (a.z < -120.8 && a.chao && Math.abs(a.x) < 6) C.chega(a);
        }
      },
      colide(a){
        for (const z of barr) if (a.y < .66 && Math.abs(a.z - z) < .58){ a.z = a.z > z ? z + .58 : z - .58; if (a.vz * (z - a.z) > 0) a.vz = 0; }
        for (const o of giros){ const d = Math.hypot(a.x, a.z - o.z); if (d < .9 && d > .01 && a.y < 1){ a.x *= .9 / d; a.z = o.z + (a.z - o.z) * .9 / d; } }
      },
      caiu: a => volta(C, a),
      ia(a, dt){
        const m = a.mem; if (m.faixa == null || (m.tf -= dt) < 0){ m.faixa = rand(-3, 3); m.tf = rand(1.5, 3); m.erro = Math.random(); } let x = m.faixa, vz = -1; const chega = d => d / (V.VEL * a.mult);
        for (const z of barr) if (a.z - z > .5 && a.z - z < 1.45 && a.chao) V.pular(a);
        for (const s of sacos){ const d = a.z - s.z; if (d > 1.1 && d < 3.4 && m.erro < .5 + a.sk * .45){ const f = Math.sin(Math.sin((C.t + chega(d)) * s.w + s.f) * .82) * 5.9; if (Math.abs(f - a.x) < 1.9){ if (d < 1.9) vz = .05; } } }
        for (const o of giros){ const d = Math.hypot(a.x, a.z - o.z); if (d < 5 && a.chao){ const g = Math.atan2(a.x, a.z - o.z); for (const q of [0, Math.PI]){ const f = (((g - o.a - q) * Math.sign(o.w)) % TAU + TAU) % TAU / Math.abs(o.w); if (f < .22 && m.erro < .5 + a.sk * .5) V.pular(a); } } if (a.z - o.z > 0 && a.z - o.z < 6 && Math.abs(x) < 1.6) x = x < 0 ? -2 : 2; }
        if (a.z < -90) for (const b of bolas) if (a.z - b.z > 0 && a.z - b.z < 6 && Math.abs(b.x - x) < 1.7 && m.erro < .4 + a.sk * .55) x = b.x > 0 ? b.x - 2.5 : b.x + 2.5;
        const prox = mov.find(o => a.z - 2.1 > o.z && a.z - o.z < 7); if (prox){ const tt = chega(Math.max(0, a.z - prox.z)); x = xEm(prox, C.t + tt); } else if (a.z < -58 && a.z > -65) x = clamp(a.x, -2, 2);
        for (const z of salto) if (a.z - z > 0 && a.z - z < .5 && a.chao){ if (prox && Math.abs(xEm(prox, C.t + .6) - a.x) > 1.7){ vz = a.z - z < .5 ? .3 : 0; } else V.pular(a); }
        a.ix = clamp((x - a.x) * .8, -1, 1) * (Math.abs(vz) < .1 ? 1 : .75); a.iz = vz;
      } };
  } });

/* ---------- 5. Portas da Sorte ---------- */
P.push({ id: 'portas', nome: 'Portas da Sorte', icone: '🚪', tipo: 'corrida', tempo: 70, acao: 'arranca', categoria: 'Sorte',
  desc: 'Em cada parede, só algumas portas abrem. As outras jogam você para trás. Atravesse todas e aperte o botão.',
  dicas: ['Porta com X já foi testada: não abre', 'Ir atrás de quem acertou também é estratégia'], ceu: ['#4a1580', '#ff5fa8', '#ffe08a'], cores: ['#38a3ff', '#ff4d8d', '#ffd23f'],
  criar(C){
    const LG = 14, K = 5, W = LG / K, filas = [], pc = [{ g: rbox(LG + 1, 1, 84, .25), c: '#5b3bd0', p: [0, -.5, -34] }];
    for (let i = 0; i < 21; i++) pc.push({ g: rbox(LG, .1, 1.9, .03), c: i % 2 ? '#8f74ff' : '#a48dff', p: [0, -.03, 5 - i * 4] });
    for (let f = 0; f < 7; f++){
      const z = -8 - f * 8.6, certas = S.shuffle([0, 1, 2, 3, 4]).slice(0, f < 3 ? 2 : f < 5 ? 2 : 1), c = V.FESTA[f % 6], portas = [];
      pc.push({ g: rbox(LG + 1, 1.1, .7, .15), c, p: [0, 3.75, z] }); for (let k = 0; k <= K; k++) pc.push({ g: rbox(.4, 3.4, .7, .1), c, p: [-LG / 2 + k * W, 1.65, z] });
      for (let k = 0; k < K; k++){ const g = new THREE.Group(); g.position.set(-LG / 2 + (k + .5) * W, 0, z); C.g.add(g); const m = V.fundida([{ g: rbox(W - .42, 3.1, .3, .1), c: '#fff4e0', p: [0, 1.6, 0] }, { g: rbox(W - 1, 1, .36, .08), c: V.FESTA[(f + 2) % 6], p: [0, 2.35, 0] }, { g: rbox(W - 1, 1, .36, .08), c: V.FESTA[(f + 2) % 6], p: [0, .95, 0] }, { g: esf(.12, 10), c: '#ffc928', p: [.75, 1.6, .22] }], g);
        portas.push({ x: -LG / 2 + (k + .5) * W, certa: certas.includes(k), aberta: false, testada: false, g, m, q: 0 }); }
      filas.push({ z, portas });
    }
    V.fundida(pc, C.g); marca(C, 1, LG); botaoFinal(C, -71);
    const xis = new THREE.MeshBasicMaterial({ map: V.tex('xis', 128, 128, (x, w, h) => { x.strokeStyle = '#ff2040'; x.lineWidth = 24; x.lineCap = 'round'; x.beginPath(); x.moveTo(24, 24); x.lineTo(104, 104); x.moveTo(104, 24); x.lineTo(24, 104); x.stroke(); }), transparent: true, side: THREE.DoubleSide });
    return { cam: { dist: 9, alt: 7.4 }, reta: 74, agua: -4, filas, inicio: (i, n) => ({ x: (i % 6 - 2.5) * 2, z: 3.4 - (i / 6 | 0) * 1.6, yaw: Math.PI }), chao: (x, z) => Math.abs(x) < LG / 2 + .5 && z < 8 && z > -76 ? 0 : null,
      passo(dt){ for (const f of filas) for (const p of f.portas) if (p.aberta && p.q < 1.5){ p.q = Math.min(1.5, p.q + dt * 7); p.g.rotation.x = -p.q; } for (const a of C.atores) if (!a.chegou && a.z < -69.3) C.chega(a); },
      colide(a){
        a.x = clamp(a.x, -LG / 2 + .1, LG / 2 - .1);
        for (const f of filas){ const d = a.z - f.z; if (Math.abs(d) > .68) continue; const k = clamp(Math.floor((a.x + LG / 2) / W), 0, K - 1), p = f.portas[k], fora = Math.abs(a.x - p.x) > W / 2 - .42;
          if (p.aberta && fora && Math.abs(a.x - p.x) < W / 2 - .1){ a.x = p.x + Math.sign(a.x - p.x) * (W / 2 - .42); continue; }
          if (p.aberta && !fora) continue;
          if (!fora && d > 0 && a.vz < -1 && a.tonto <= 0){ if (p.certa){ p.aberta = true; V.solta(p.x, 1.5, f.z, { n: 20, vel: 5 }); if (a.eu || C.eu && Math.abs(C.eu.z - f.z) < 9) S.sfx('break'); if (a.eu) S.fx.vibrar(20); continue; }
            if (!p.testada){ p.testada = true; const m = malha(V.geo('xisg', () => new THREE.PlaneGeometry(1.7, 1.7)), xis, 0, 1.6, .24, p.g); m.castShadow = false; }
            V.empurra(a, rand(-1, 1), 4, 8, .55); a.z = f.z + .72; continue; }
          a.z = f.z + (d > 0 ? .69 : -.69); if (a.vz * d < 0) a.vz = 0;
        }
      },
      ia(a, dt){
        const f = filas.find(f => a.z > f.z - .4), m = a.mem; if (!f){ anda(a, 0, -72, .2); return; }
        if (m.f !== f || m.p.testada && !m.p.certa){ if (m.f !== f || (m.esp = (m.esp || rand(.05, .5)) - dt) < 0){ const ab = f.portas.filter(p => p.aberta), l = f.portas.filter(p => !p.testada && !p.aberta); m.f = f; m.esp = 0; const pt = l => l.slice().sort((p, q) => Math.abs(p.x - a.x) * rand(.4, 1.5) - Math.abs(q.x - a.x) * rand(.4, 1.5))[0]; m.p = ab.length && Math.random() < .5 + a.sk * .5 ? pt(ab) : pt(l.length ? l : ab); } }
        else if (!m.p.aberta && a.z - f.z > 2.5 && f.portas.some(p => p.aberta) && Math.random() < dt * 5 * a.sk) m.p = f.portas.filter(p => p.aberta)[0];
        const dx = m.p.x - a.x; a.ix = clamp(dx * 1.2, -1, 1); a.iz = Math.abs(dx) > .75 && a.z - f.z < 1.7 ? .02 : -1;
      } };
  } });

/* ---------- 6. Câmera Ligada ---------- */
P.push({ id: 'camera', nome: 'Câmera Ligada', icone: '🎥', tipo: 'corrida', tempo: 75, acao: null, categoria: 'Atenção',
  desc: 'O Dronete não pode flagrar ninguém andando. Avance quando ele estiver de costas e congele quando a luz ficar vermelha.',
  dicas: ['Luz amarela: ele está prestes a virar', 'Foi flagrado? Você volta alguns metros'], ceu: ['#0c4a6a', '#1fb6a8', '#ffe9a0'], cores: ['#54d66a', '#ffd23f', '#38a3ff'],
  criar(C){
    const Z = -56, pil = [], pc = [{ g: rbox(17, 1, 76, .3), c: '#1a9e6a', p: [0, -.5, -27] }]; for (let i = 0; i < 19; i++) pc.push({ g: rbox(16, .1, 1.95, .03), c: i % 2 ? '#5fe08a' : '#48d07a', p: [0, -.03, 8 - i * 4] });
    for (let i = 0; i < 13; i++){ const z = -6 - i * 3.6, x = ((i * 5.3) % 13) - 6.3; pil.push({ x, z, r: .95 }); const c = V.FESTA[i % 6]; pc.push({ g: cil(.8, .95, 1.5, 18), c, p: [x, .75, z] }, { g: esf(.8, 16), c: '#ffffff', p: [x, 1.6, z], s: [1, .5, 1] }, { g: cil(.88, .88, .2, 18), c: '#ffffff', p: [x, .7, z] }); }
    V.fundida(pc, C.g); marca(C, 2, 16); marca(C, Z, 16);
    const d = V.drone(); d.g.scale.setScalar(2.5); d.g.position.set(0, 6, Z - 7); C.g.add(d.g); V.fundida([{ g: cil(1.4, 2.2, 3, 20), c: '#7a3fe0', p: [0, 1, Z - 7] }, { g: cil(1.7, 1.7, .4, 20), c: '#ffd23f', p: [0, 2.6, Z - 7] }], C.g);
    let est = 'verde', t = 0, dur = 3; d.g.rotation.y = Math.PI;
    const facho = malha(V.geo('facho', () => { const g = new THREE.CylinderGeometry(.6, 11, 60, 24, 1, true); g.translate(0, -30, 0); g.rotateX(-Math.PI / 2 + .1); return g; }), new THREE.MeshBasicMaterial({ color: cor('#ff3048'), transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), 0, 6, Z - 6, C.g); facho.castShadow = facho.receiveShadow = false; facho.visible = false;
    return { cam: { dist: 9.5, alt: 5 }, reta: 60, agua: -4, get luz(){ return est; }, inicio: (i, n) => ({ x: (i - (n - 1) / 2) * 1.3, z: 3.6, yaw: Math.PI }), chao: (x, z) => Math.abs(x) < 8.5 && z < 11 && z > -65 ? 0 : null,
      passo(dt){
        t += dt; d.passo(dt, C.t); d.g.rotation.y += angDif(d.g.rotation.y, est === 'vermelha' ? 0 : Math.PI) * (1 - Math.exp(-dt * 13)); d.lampada.material.color.set(est === 'verde' ? 0x2bff7a : est === 'amarela' ? 0xffc400 : 0xff2040);
        if (est === 'verde' && t > dur){ est = 'amarela'; t = 0; dur = Math.max(.38, rand(.55, .85) - C.t * .004); S.sfx('bump'); }
        else if (est === 'amarela' && t > dur){ est = 'vermelha'; t = 0; dur = rand(1.3, 2.4); S.sfx('zap'); for (const a of C.atores) a.mem.reage = null; }
        else if (est === 'vermelha' && t > dur){ est = 'verde'; t = 0; dur = rand(1.1, 3.1); S.sfx('score'); }
        facho.visible = est === 'vermelha';
        if (est === 'vermelha' && t > .24) for (const a of C.atores){ if (a.chegou || a.tonto > 0 || a.z > 2) continue; if (Math.hypot(a.vx, a.vz) > .9 || !a.chao && a.vy > 0){ V.empurra(a, 0, 6.5, 13, 1.25); V.solta(a.x, 1, a.z, { n: 14, cores: ['#ff3048', '#ffffff'] }); if (a.eu) C.msg('Flagra! Volte alguns metros', 1200); } }
        for (const a of C.atores) if (!a.chegou && a.z < Z) C.chega(a);
      },
      colide(a){ a.x = clamp(a.x, -8, 8); if (a.z > 9){ a.z = 9; a.vz = 0; } for (const p of pil){ const dx = a.x - p.x, dz = a.z - p.z, q = Math.hypot(dx, dz); if (q < p.r + .35 && q > .01 && a.y < 1.6){ a.x = p.x + dx / q * (p.r + .35); a.z = p.z + dz / q * (p.r + .35); } } },
      hud(){ return { luz: est }; },
      ia(a, dt){
        const m = a.mem; if (m.x == null) m.x = a.x; const p = pil.find(p => a.z - p.z > 0 && a.z - p.z < 4 && Math.abs(p.x - a.x) < 1.6); let vx = p ? (a.x >= p.x && p.x < 5.5 || p.x < -5.5 ? 1 : -1) * .8 : clamp((m.x - a.x) * .4, -.3, .3);
        let anda = true; if (est === 'amarela'){ if (m.cauto == null) m.cauto = Math.random() < .3 + a.sk * .55 ? rand(.05, .35) : 9; if (t > m.cauto) anda = false; } else m.cauto = null;
        if (est === 'vermelha'){ if (m.reage == null) m.reage = Math.random() < .13 * (1.5 - a.sk) ? .6 : rand(0, .14); if (t > m.reage) anda = false; m.sai = rand(.05, .5 - a.sk * .3); } if (est === 'verde' && t < (m.sai || 0)) anda = false;
        a.ix = anda ? vx : 0; a.iz = anda ? -1 : 0;
      } };
  } });

/* ---------- 7. Mercado Relâmpago ---------- */
P.push({ id: 'mercado', nome: 'Mercado Relâmpago', icone: '🛒', tipo: 'pontos', tempo: 60, acao: 'arranca', categoria: 'Agilidade',
  desc: 'Empilhe até 4 caixas na cabeça e leve para o seu tapete. Caixa comum vale 1, dourada vale 3. Pilha alta deixa você lento.',
  dicas: ['Seu tapete é o que está piscando', 'Uma arrancada em quem está carregado derruba as caixas'], ceu: ['#c2410c', '#ffa62e', '#fff3c4'], cores: ['#54d66a', '#ff8a3d', '#ff4d6d'],
  criar(C){
    const r = 13.5, chao = disco(C, r, '#ff8a3d', '#fff1d6', '#ffcf7a'), n = C.atores.length, caixas = [], CC = ['#ff4d6d', '#38a3ff', '#54d66a', '#a06bff'];
    C.atores.forEach((a, i) => { const p = roda(i, n, 11.2); a.casa = p; const m = malha(cil(1.45, 1.45, .09, 30), a.eu ? '#ff4d8d' : V.OP.cor[a.look.cor1], p.x, .05, p.z, C.g); m.castShadow = false; malha(cil(1.05, 1.05, .1, 30), '#ffffff', 0, .015, 0, m).castShadow = false; if (a.eu){ a.casaM = malha(cil(1.6, 1.6, 7, 30), new THREE.MeshBasicMaterial({ color: cor('#ff4d8d'), transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide }), 0, 3.5, 0, m); a.casaM.castShadow = a.casaM.receiveShadow = false; } });
    function nova(x, z, ouro){ const o = ouro == null ? Math.random() < .14 : ouro, m = malha(rbox(.62, .5, .62, .08), o ? '#ffc928' : pick(CC), 0, 0, 0, C.g); malha(rbox(.65, .1, .2, .02), '#ffffff', 0, .22, 0, m); let g = Math.random() * TAU, d = Math.sqrt(Math.random()) * 7.2; m.position.set(x == null ? Math.sin(g) * d : x, .28, z == null ? Math.cos(g) * d : z); m.scale.setScalar(.01); caixas.push({ m, ouro: o, esp: .25 }); }
    for (let i = 0; i < 12 + n; i++) nova(); let prox = 1;
    const pilha = a => a.b.carga.children, larga = (a, q) => { while (q-- > 0 && pilha(a).length){ const m = pilha(a)[pilha(a).length - 1]; a.b.carga.remove(m); const o = m.ouro; nova(clamp(a.x + rand(-1.5, 1.5), -9, 9), clamp(a.z + rand(-1.5, 1.5), -9, 9), o); } };
    return { chao, cam: { dist: 11, alt: 7 }, centro: [0, 0], raio: 21, inicio: (i, n) => roda(i, n, 9.3), caixas,
      passo(dt){
        prox -= dt; if (prox <= 0 && caixas.length < 14 + n){ prox = .28; nova(); }
        for (let i = caixas.length - 1; i >= 0; i--){ const c = caixas[i]; c.esp -= dt; c.m.scale.setScalar(Math.min(1, c.m.scale.x + dt * 5)); if (c.esp > 0) continue;
          const a = C.atores.find(a => a.tonto <= 0 && a.arranca <= 0 && pilha(a).length < 4 && Math.hypot(a.x - c.m.position.x, a.z - c.m.position.z) < .85 && a.y < .9); if (!a) continue;
          caixas.splice(i, 1); C.g.remove(c.m); c.m.scale.setScalar(1); c.m.ouro = c.ouro; c.m.position.set(0, pilha(a).length * .52, 0); c.m.rotation.y = rand(-.2, .2); a.b.carga.add(c.m); a.b.batida(.8); if (a.eu) S.sfx('move', 1, 1 + pilha(a).length * .1); }
        for (const a of C.atores){ const q = pilha(a).length; a.mult = a.base * (1 - q * .105); a.b.pose = q ? 'pega' : ''; if (a.levou){ if (q) larga(a, 2); a.levou = null; }
          if (q && Math.hypot(a.x - a.casa.x, a.z - a.casa.z) < 1.5){ let p = 0; [...pilha(a)].forEach(m => { p += m.ouro ? 3 : 1; a.b.carga.remove(m); }); if (q === 4) p++; C.ponto(a, p); V.solta(a.x, 1.8, a.z, { n: 6 + p * 3 }); if (a.eu){ S.sfx('power'); if (q === 4) C.msg('Pilha completa: +1', 900); } } }
        if (C.eu && C.eu.casaM) C.eu.casaM.material.opacity = .13 + (pilha(C.eu).length ? .16 : 0) * (.5 + Math.sin(C.t * 8) * .5);
      },
      caiu(a){ larga(a, 9); a.x = a.casa.x * .7; a.z = a.casa.z * .7; a.y = 5; a.vx = a.vz = a.vy = 0; },
      ia(a, dt){
        const m = a.mem, q = pilha(a).length; if (m.meta == null) m.meta = Math.random() < a.sk ? 4 : 2 + (Math.random() * 2 | 0); m.t = (m.t || 0) - dt; if (m.pausa > 0){ m.pausa -= dt; a.ix = a.iz = 0; return; }
        if (q >= m.meta){ if (anda(a, a.casa.x, a.casa.z, .4) < 1.5){ m.meta = null; m.pausa = rand(0, .55 - a.sk * .4); } return; }
        if (m.t <= 0 || !caixas.includes(m.c)){ m.t = rand(.5, 1.3); let mv = 0; for (const c of caixas){ const d = Math.hypot(c.m.position.x - a.x, c.m.position.z - a.z), v = (c.ouro ? 2 : 1) * rand(.5 + a.sk * .45, 1) / (d + 1); if (v > mv){ mv = v; m.c = c; } } }
        if (m.c) anda(a, m.c.m.position.x, m.c.m.position.z, .15);
      }, fim(){ C.atores.forEach(a => { while (pilha(a).length) a.b.carga.remove(pilha(a)[0]); a.b.pose = ''; }); } };
  } });

/* ---------- 8. Mira no Alvo ---------- */
P.push({ id: 'mira', nome: 'Mira no Alvo', icone: '🎯', tipo: 'pontos', tempo: 45, acao: null, pulo: 'Lançar', categoria: 'Habilidade', aponta: true,
  desc: 'Acerte os alvos que passam: listrado vale 1, estrela dourada vale 3. A caveira tira 2 pontos.',
  dicas: ['Com mouse ou toque, aponte e clique direto no alvo', 'No teclado, mova a mira e lance'], ceu: ['#1a1060', '#5b48f0', '#ff9ed8'], cores: ['#ff4d6d', '#38d0ff', '#ffd23f'],
  criar(C){
    const ZA = -8.5, n = C.atores.length, alvos = [], bolas = [], pc = [{ g: rbox(28, 1, 7, .25), c: '#7a5cff', p: [0, -.5, 6.5] }, { g: rbox(27, .1, 6, .04), c: '#c3b4ff', p: [0, -.03, 6.5] }, { g: rbox(25, 8.4, .6, .3), c: '#2b1e78', p: [0, 3.7, ZA - 1.4] }, { g: rbox(26, 1.2, 1.4, .3), c: '#ff4d8d', p: [0, 8.2, ZA - .9] }, { g: rbox(26, 1.6, 3, .3), c: '#ff4d8d', p: [0, -.6, ZA - .5] }];
    for (let i = 0; i < 13; i++) pc.push({ g: rbox(2, 1.1, .4, .18), c: i % 2 ? '#ffffff' : '#ff4d8d', p: [-12 + i * 2, 7.4, ZA - .1] }, { g: esf(.2, 10), c: '#ffd23f', p: [-12 + i * 2, 8.3, ZA - .1] }); for (const y of [1.6, 3.6, 5.6]) pc.push({ g: rbox(24, .13, .13, .03), c: '#ffffff', p: [0, y - .85, ZA - .75] });
    V.fundida(pc, C.g);
    const tx = { n: V.tex('alvoN', 256, 256, (x) => { ['#ff3048', '#ffffff', '#ff3048', '#ffffff', '#ff3048'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(128, 128, 126 - i * 25, 0, 7); x.fill(); }); }), o: V.tex('alvoO', 256, 256, x => { x.fillStyle = '#ffc928'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); for (let i = 0; i < 10; i++){ const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 42 : 96; x.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } x.fill(); }), c: V.tex('alvoC', 256, 256, x => { x.fillStyle = '#2c2348'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(128, 112, 66, 0, 7); x.fill(); x.fillRect(92, 150, 72, 48); x.fillStyle = '#2c2348'; for (const a of [102, 154]){ x.beginPath(); x.arc(a, 114, 18, 0, 7); x.fill(); } for (const a of [108, 126, 144]) x.fillRect(a - 3, 172, 6, 26); }) };
    const ga = V.geo('disco', () => new THREE.CircleGeometry(1, 32)), mm = {}; for (const k in tx) mm[k] = new THREE.MeshBasicMaterial({ map: tx[k], side: THREE.DoubleSide });
    const sorte = o => { const q = Math.random(); o.k = q < .2 ? 'c' : q < .36 ? 'o' : 'n'; o.r = o.k === 'o' ? .62 : .82; o.m.material = mm[o.k]; o.m.scale.setScalar(o.r); o.gira = 0; };
    [[1.6, 2.6, 5], [3.6, -3.5, 5], [5.6, 4.4, 4]].forEach(([y, v, q]) => { for (let i = 0; i < q; i++){ const m = malha(ga, mm.n, 0, y, ZA, C.g); m.castShadow = false; const o = { m, y, v, x: -12 + i * 24 / q, gira: 0 }; sorte(o); alvos.push(o); } });
    const ret = new THREE.Group(); malha(V.geo('ret', () => new THREE.TorusGeometry(.55, .07, 8, 30)), brilho('#ffffff'), 0, 0, 0, ret); malha(V.geo('ret2', () => new THREE.TorusGeometry(.7, .05, 8, 30)), brilho('#2c2348'), 0, 0, 0, ret); malha(esf(.09, 8), brilho('#ffd23f'), 0, 0, 0, ret); ret.position.set(0, 3.5, ZA + .5); C.g.add(ret); ret.visible = !!C.eu;
    const pl = new THREE.Plane(new THREE.Vector3(0, 0, 1), -ZA), rc = new THREE.Raycaster(), hit = new THREE.Vector3(); let rec = 0;
    function lanca(a, x, y, alvo){ const m = malha(esf(.2, 12), a.eu ? '#ffd23f' : V.OP.cor[a.look.cor1], a.x, 1.7, a.z - .4, C.g); bolas.push({ m, a, x0: a.x, z0: a.z - .4, x, y, t: 0, d: .34, alvo }); a.b.arremesso = 1; a.b.pose = 'joga'; if (a.eu){ S.sfx('sling'); a.fixaYaw = Math.atan2(x - a.x, ZA - a.z); } }
    const px = i => (i - (n - 1) / 2) * Math.min(2.1, 24 / n);
    return { cam: { dist: 8, alt: 1.5, olho: 3.5, fixa: true }, centro: [0, 0], raio: 20, agua: -3, alvos, ret, chao: (x, z) => z > 3 ? 0 : null, inicio(i){ const meio = n >> 1, k = C.eu ? (i === 0 ? meio : i <= meio ? i - 1 : i) : i; return { x: px(k), z: 5.4, yaw: Math.PI, trava: true }; },
      aponta(nx, ny, atira){ rc.setFromCamera({ x: nx, y: ny }, V.cam); if (rc.ray.intersectPlane(pl, hit)){ ret.position.x = clamp(hit.x, -12, 12); ret.position.y = clamp(hit.y, .6, 7); if (atira) this.atira(); } },
      atira(){ if (rec > 0 || !C.eu) return; rec = .26; lanca(C.eu, ret.position.x, ret.position.y); },
      passo(dt){
        rec -= dt; ret.scale.setScalar(1 + Math.max(0, rec) * 1.1); const e = C.eu; if (e && !e.auto){ ret.position.x = clamp(ret.position.x + e.ix * dt * 12, -12, 12); ret.position.y = clamp(ret.position.y - e.iz * dt * 9, .6, 7); if (e.quer > 0){ e.quer = 0; this.atira(); } }
        const ac = 1 + C.t * .012; for (const o of alvos){ o.x += o.v * ac * dt; if (Math.abs(o.x) > 12.4){ o.x = -Math.sign(o.v) * 12.3; sorte(o); } o.m.position.x = o.x; if (o.gira > 0){ o.gira -= dt; o.m.rotation.y = o.gira * 16; if (o.gira <= 0){ o.m.rotation.y = 0; sorte(o); } } o.m.visible = Math.abs(o.x) < 12; }
        for (const a of C.atores) a.b.arremesso = Math.max(0, (a.b.arremesso || 0) - dt * 3.5);
        for (let i = bolas.length - 1; i >= 0; i--){ const b = bolas[i]; b.t += dt; const k = b.t / b.d; if (b.alvo){ b.x = b.alvo.x; b.y = b.alvo.y + b.erro; } b.m.position.set(b.x0 + (b.x - b.x0) * k, 1.7 + (b.y - 1.7) * k + Math.sin(k * Math.PI) * .7, b.z0 + (ZA - b.z0) * k);
          if (k >= 1){ C.g.remove(b.m); bolas.splice(i, 1);
            if (b.a.eu && !b.a.auto){ let o = null, md = 9; for (const q of alvos){ if (q.gira > 0) continue; const d = Math.hypot(q.x - b.x, q.y - b.y) - q.r; if (d < .3 && d < md){ md = d; o = q; } } if (o){ const p = { n: 1, o: 3, c: -2 }[o.k]; C.ponto(b.a, p); o.gira = .4; V.solta(o.x, o.y, ZA + .4, { n: 12, cores: o.k === 'c' ? ['#2c2348', '#a06bff'] : ['#ffd23f', '#ff4d6d', '#ffffff'], vel: 5 }); S.sfx(o.k === 'c' ? 'error' : o.k === 'o' ? 'coin' : 'hit'); S.fx.vibrar(15); } else { V.solta(b.x, b.y, ZA, { n: 4, cores: ['#ffffff'], vel: 2, vida: .4 }); S.sfx('tick'); } }
            else { V.solta(b.x, b.y, ZA + .3, { n: 4, cores: [V.OP.cor[b.a.look.cor1]], vel: 3, vida: .4 }); if (b.p) C.ponto(b.a, b.p); } } }
      },
      ia(a, dt){ const m = a.mem; m.t = (m.t == null ? rand(.3, 1.4) : m.t) - dt; a.ix = a.iz = 0; if (m.t > 0) return; m.t = rand(.75, 1.35) + (1 - a.sk) * .75; const bons = alvos.filter(o => o.k !== 'c' && Math.abs(o.x) < 11), o = pick(bons); if (!o) return; const ok = Math.random() < .4 + a.sk * .42; lanca(a, o.x, o.y, o); const b = bolas[bolas.length - 1]; b.erro = ok ? 0 : pick([-1.2, 1.2]); b.p = ok ? (o.k === 'o' ? 3 : 1) : Math.random() < .1 ? -2 : 0; },
      fim(){ C.atores.forEach(a => { a.b.pose = ''; }); } };
  } });

/* ---------- 9. Firme no Pedestal ---------- */
P.push({ id: 'pedestal', nome: 'Firme no Pedestal', icone: '⚖️', tipo: 'resiste', tempo: 80, acao: null, pulo: null, categoria: 'Resistência',
  desc: 'Um pé atrás do outro e nada de cair. Compense a inclinação para os lados enquanto o vento e os jatos de água apertam.',
  dicas: ['Toques curtos funcionam melhor que segurar', 'A seta avisa de que lado vem o jato'], ceu: ['#0a3d8a', '#38b0ff', '#ffd6ec'], cores: ['#38a3ff', '#ff6fcf', '#ffd23f'],
  criar(C){
    const n = C.atores.length, pc = [], pos = i => { const k = C.eu ? (i === 0 ? n >> 1 : i <= n >> 1 ? i - 1 : i) : i, g = (k - (n - 1) / 2) * Math.min(.24, 1.9 / n), r = 12; return { x: Math.sin(g) * r, z: r - Math.cos(g) * r, yaw: Math.PI }; };
    C.atores.forEach((a, i) => { const p = pos(i), c = V.FESTA[i % 6]; for (let k = 0; k < 6; k++) pc.push({ g: cil(.52 - k * .012, .55, .75, 18), c: k % 2 ? '#ffffff' : c, p: [p.x, -.55 - k * .75, p.z] }); pc.push({ g: cil(.66, .6, .24, 22), c: '#ffd23f', p: [p.x, -.12, p.z] }); a.th = rand(-.06, .06); a.om = 0; });
    V.fundida(pc, C.g); const canhao = [-1, 1].map(s => { const g = new THREE.Group(); V.fundida([{ g: cil(.55, .75, 1.8, 18), c: '#ff4d8d', p: [0, 0, 0], r: [0, 0, -s * Math.PI / 2 + 0] }, { g: cil(.8, .8, .3, 18), c: '#ffffff', p: [-s * .9, 0, 0], r: [0, 0, Math.PI / 2] }, { g: cil(.5, .9, 5, 16), c: '#7a5cff', p: [s * .3, -3, 0] }], g); g.position.set(s * (n > 6 ? 14.5 : 9), 1.4, 1.5); C.g.add(g); return g; });
    let vento = 0, vAlvo = 0, tv = 0, jato = 5.5, lado = 0, aviso = 0, sopro = 0;
    return { cam: { dist: 5.6, alt: 2.1 }, centro: [0, 2], raio: 16, agua: -4.6, inicio(i){ const p = pos(i); p.trava = true; return p; }, chao: (x, z, y, a) => a && a.vivo && a.caindo ? null : 0,
      passo(dt){
        const t = C.t; tv -= dt; if (tv <= 0){ tv = rand(.7, 1.7); vAlvo = rand(-1, 1) * (.55 + t * .034); } vento += (vAlvo - vento) * (1 - Math.exp(-dt * 2.5));
        jato -= dt; if (jato <= 0 && !lado){ lado = pick([-1, 1]); aviso = Math.max(.65, 1.25 - t * .008); S.sfx('bump'); } if (lado && aviso > 0){ aviso -= dt; if (aviso <= 0){ sopro = .42; S.sfx('whoosh'); } }
        if (sopro > 0){ sopro -= dt; const c = canhao[lado > 0 ? 1 : 0]; for (let i = 0; i < 2; i++) V.solta(c.position.x * rand(-.8, .9), 1.4, 1.5 + rand(-1, 1), { n: 2, cores: ['#9be8ff', '#ffffff'], vel: 3, vida: .5 }); if (sopro <= 0){ lado = 0; jato = Math.max(2.6, rand(5, 6.5) - t * .05); } }
        const emp = sopro > 0 ? -lado * (2.7 + t * .05) : 0;
        for (const a of C.atores){ if (!a.vivo || a.caindo) continue; a.om += (a.th * (2.7 + t * .018) + vento + emp + a.ix * (6.4 + t * .02)) * dt; a.om *= Math.exp(-dt * 1.15); a.th += a.om * dt; a.inclina = a.th * .85; a.b.pose = 'segura';
          if (Math.abs(a.th) > 1){ a.caindo = true; a.inclina = 0; a.travado = false; a.b.pose = ''; V.empurra(a, Math.sign(a.th) * 4, 3, 1, 5); } }
      },
      hud(){ const e = C.eu; return { equil: e && !e.caindo ? e.th : null, vento: lado && (aviso > 0 || sopro > 0) ? -lado : 0 }; },
      ia(a, dt){ const m = a.mem; m.t = (m.t || 0) - dt; if (m.t <= 0){ m.t = rand(.06, .3 - a.sk * .16); m.er = rand(-1, 1) * (.2 + C.t * .0105) * (1.55 - a.sk); m.u = clamp(-(a.th + m.er) * 2.4 - a.om * (.45 + a.sk * .45), -1, 1); } a.ix = m.u; a.iz = 0; },
      fim(){ C.atores.forEach(a => { a.b.pose = ''; }); } };
  } });

/* ---------- 10. Chão que Some (final) ---------- */
P.push({ id: 'final', nome: 'Chão que Some', icone: '🏆', tipo: 'resiste', tempo: 120, acao: 'arranca', categoria: 'Grande final',
  desc: 'Cada piso em que você pisa desaparece. São três andares e a piscina embaixo. Quem ficar por último vence a prova.',
  dicas: ['Não pare: ande em linhas e deixe chão para depois', 'Pule por cima dos buracos'], ceu: ['#200a50', '#8a2fd0', '#ffb84d'], cores: ['#ffd23f', '#ff4d8d', '#7a5cff'],
  criar(C){
    const RH = 1.22, N = C.atores.length > 5 ? 6 : 5, W = RH * Math.sqrt(3), AND = -5, tiles = [], mapa = new Map(), ob = new THREE.Object3D(), gh = new THREE.CylinderGeometry(RH * .95, RH * .86, .42, 6);
    for (let l = 0; l < 3; l++) for (let q = -N; q <= N; q++) for (let r = Math.max(-N, -q - N); r <= Math.min(N, -q + N); r++){ const o = { i: tiles.length, l, q, r, x: W * (q + r / 2), z: RH * 1.5 * r, y: l * AND, t: -1, d: 0, viva: true }; tiles.push(o); mapa.set(l + ',' + q + ',' + r, o); }
    const im = new THREE.InstancedMesh(gh, V.matInst(), tiles.length); im.castShadow = im.receiveShadow = !V.leve; im.frustumCulled = false; C.g.add(im);
    const CA = [['#ff5f9e', '#ff86b8', '#ffa8cc'], ['#8a63ff', '#a688ff', '#c3aeff'], ['#ffb02e', '#ffc65c', '#ffdb8f']], poe = o => { ob.position.set(o.x, o.y - .21 - o.d, o.z); ob.scale.setScalar(o.viva || o.d < 4 ? Math.max(.001, 1 - o.d * .22) : .001); ob.updateMatrix(); im.setMatrixAt(o.i, ob.matrix); };
    tiles.forEach(o => { poe(o); im.setColorAt(o.i, cor(CA[o.l][((o.q - o.r) % 3 + 3) % 3])); });
    const em = (l, x, z) => { let q = x / W - z / (RH * 3), r = z / (RH * 1.5), s = -q - r, a = Math.round(q), b = Math.round(r), c = Math.round(s); const da = Math.abs(a - q), db = Math.abs(b - r), dc = Math.abs(c - s); if (da > db && da > dc) a = -b - c; else if (db > dc) b = -a - c; return mapa.get(l + ',' + a + ',' + b); };
    const VZ = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]], viz = o => VZ.map(v => mapa.get(o.l + ',' + (o.q + v[0]) + ',' + (o.r + v[1]))).filter(k => k && k.viva && k.t < 0), ouro = cor('#fff3b0'); let solta = 9;
    const alcance = (v, sem) => { const f = [v], vi = new Set([v, sem]); for (let i = 0; i < f.length && f.length < 15; i++) for (const k of viz(f[i])) if (!vi.has(k)){ vi.add(k); f.push(k); } return f.length; };
    const pisa = (o, t) => { if (o.t < 0){ o.t = t; im.setColorAt(o.i, ouro); im.instanceColor.needsUpdate = true; } };
    return { cam: { dist: 10, alt: 7.2 }, centro: [0, 0], raio: 19, agua: -14.2, piso: -13.5, tiles, inicio: (i, n) => roda(i, n, 5.2),
      chao: (x, z, y) => { for (let l = 0; l < 3; l++) if (y >= l * AND - .45){ const o = em(l, x, z); if (o && o.viva) return o.y; } return null; },
      passo(dt){
        let mudou = false; solta -= dt; if (solta <= 0){ solta = Math.max(.12, .8 - C.t * .011); const v = tiles.filter(o => o.viva && o.t < 0 && o.l * 16 <= C.t); if (v.length) pisa(pick(v), .9); }
        for (const a of C.atores) if (a.vivo && a.chao && C.t > .8){ const o = em(Math.round(a.y / AND), a.x, a.z); if (o && o.viva) pisa(o, .78); }
        for (const o of tiles){ if (o.t < 0 && o.viva) continue; if (o.viva){ o.t -= dt; o.d = .07 + Math.sin(o.t * 40) * .03; if (o.t <= 0) o.viva = false; mudou = true; poe(o); } else if (o.d < 5){ o.d += dt * 9; mudou = true; poe(o); } }
        if (mudou) im.instanceMatrix.needsUpdate = true;
      },
      ia(a, dt){
        const m = a.mem, l = Math.round(a.y / AND), o = em(l, a.x, a.z); if (!a.chao){ if (m.alvo) anda(a, m.alvo.x, m.alvo.z, .1); return; } if (!o) return;
        if (!m.alvo || o === m.alvo || !m.alvo.viva || m.alvo.l !== l){ let mv = -9, al = null; for (const v of viz(o)){ const nv = viz(v).length, area = alcance(v, o), dir = m.dx == null ? 0 : ((v.x - o.x) * m.dx + (v.z - o.z) * m.dz) * .35, p = Math.min(area, 14) * .3 * (.4 + a.sk) + (nv === 0 ? -6 : -Math.abs(nv - 3) * .45 * a.sk) + dir + rand(0, 2.6 - a.sk * 1.9); if (p > mv){ mv = p; al = v; } }
          if (!al || mv < -3){ let md = 99; for (const v of tiles) if (v.l === l && v.viva && v.t < 0){ const d = Math.hypot(v.x - a.x, v.z - a.z); if (d > 1 && d < 4.9 && d < md && viz(v).length){ md = d; al = v; } } if (al) m.salta = true; }
          if (al){ const d = Math.hypot(al.x - o.x, al.z - o.z) || 1; m.dx = (al.x - o.x) / d; m.dz = (al.z - o.z) / d; } m.alvo = al; }
        if (m.alvo) anda(a, m.alvo.x, m.alvo.z, .1); if (m.salta){ m.salta = false; V.pular(a); a.segura = true; }
      } };
  } });

/* ---------- Última Chance (berlinda) ---------- */
V.CHANCE = { id: 'chance', nome: 'Última Chance', icone: '⚡', tipo: 'pontos', tempo: 90, acao: null, pulo: 'Apertar', categoria: 'Reflexo', reflexo: true,
  desc: 'Aperte só quando a luz ficar verde. Quem errar a cor perde a rodada. O primeiro com 3 pontos se salva da berlinda.',
  dicas: ['Amarelo, rosa e azul são pegadinhas', 'Vale tocar em qualquer lugar da tela'], ceu: ['#1a0838', '#6a1fa0', '#ff6a8a'], cores: ['#ff3048', '#ffd23f', '#7a5cff'],
  criar(C){
    const n = C.atores.length, px = i => (i - (n - 1) / 2) * 3.4, pc = [{ g: rbox(14, 1, 9, .3), c: '#ff4d8d', p: [0, -.5, -1] }, { g: rbox(13, .1, 8, .04), c: '#ffc2da', p: [0, -.03, -1] }]; for (let i = 0; i < n; i++) pc.push({ g: cil(.45, .6, .95, 20), c: V.FESTA[(i + 1) % 6], p: [px(i), .47, -.95] }, { g: cil(.36, .36, .2, 20), c: '#ff3048', p: [px(i), 1.02, -.95] }); pc.push({ g: cil(.3, .5, 5, 16), c: '#7a3fe0', p: [0, 2, -4.6] });
    V.fundida(pc, C.g); const luz = malha(esf(1.35, 26), new THREE.MeshBasicMaterial({ color: 0x55507a }), 0, 5.2, -4.6, C.g); malha(toro(1.55, .16), '#ffffff', 0, 5.2, -4.6, C.g);
    const CR = { apagada: '#4a4570', verde: '#2bff6a', amarelo: '#ffd21f', rosa: '#ff5fc8', azul: '#38a8ff' }; let est = 'apagada', t = 0, dur = 1.6, truques = 0, rod = 0, espera = false, fora = new Set();
    const troca = (e, d) => { est = e; t = 0; dur = d; luz.material.color.copy(cor(CR[e])); C.atores.forEach(a => { a.mem.r = null; }); }, prepara = () => { rod++; fora = new Set(); espera = false; truques = Math.random() * 3 | 0; troca('apagada', rand(1, 2.4)); };
    const vence = a => { C.ponto(a, 1); espera = true; est = 'fim'; t = 0; dur = 1.5; V.solta(a.x, 1.6, a.z, { n: 26 }); S.sfx(a.eu ? 'coin' : 'tick'); C.msg((a.eu ? 'Ponto seu!' : 'Ponto de ' + a.nome), 1100); if (a.pts >= 3) C.encerra(); };
    prepara();
    return { cam: { dist: 7.6, alt: .9, olho: 2.9, fixa: true }, centro: [0, 0], raio: 11, agua: -3, get est(){ return est; }, chao: () => 0, inicio: i => ({ x: px(n === 3 && C.eu ? [1, 0, 2][i] : i), z: 0, yaw: Math.PI, trava: true }),
      aperta(a){ if (espera || fora.has(a) || est === 'fim') return; a.b.pose = 'aperta'; setTimeout(() => { if (a.b.pose === 'aperta') a.b.pose = ''; }, 260); if (est === 'verde') vence(a); else { fora.add(a); V.solta(a.x, 1.5, a.z, { n: 6, cores: ['#8a84a8'] }); if (a.eu){ S.sfx('error'); C.msg('Cor errada! Fora desta rodada', 1100); } if (fora.size === n){ espera = true; est = 'fim'; t = 0; dur = 1.2; } } },
      passo(dt){
        t += dt; const e = C.eu; if (e && !e.auto && e.quer > 0){ e.quer = 0; this.aperta(e); } luz.scale.setScalar(est === 'verde' ? 1.12 : 1);
        if (t < dur) return; if (est === 'fim') prepara(); else if (est === 'apagada'){ if (truques-- > 0){ troca(pick(['amarelo', 'rosa', 'azul']), rand(.6, 1)); S.sfx('tick'); } else { troca('verde', 2.2); S.sfx('score'); } } else if (est === 'verde') prepara(); else troca('apagada', rand(.5, 1.6));
      },
      ia(a, dt){ a.ix = a.iz = 0; const m = a.mem; if (est === 'verde'){ if (m.r == null) m.r = rand(.33, .5) + (1 - a.sk) * .2; if (t > m.r) this.aperta(a); } else if (est !== 'apagada' && est !== 'fim'){ if (m.r == null) m.r = Math.random() < .11 * (1.4 - a.sk) ? .4 : 9; if (t > m.r) this.aperta(a); } },
      fim(){ C.atores.forEach(a => { a.b.pose = ''; }); } };
  } };
})();
