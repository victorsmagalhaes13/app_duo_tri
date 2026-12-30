/* Maré Pirata — vida: gaivotas, golfinhos, baleias, tubarões e vaga-lumes animados ao redor do jogador. */
function criaVida(T, W, cena, p){
  'use strict';
  const PI = Math.PI, TAU = PI * 2, rnd = (a, b) => a + Math.random() * (b - a), {onda, altura, ILHAS, Malha, mats, lim} = W;
  const mesh = m => new T.Mesh(m.geo(), mats.cor);

  /* ---------- gaivotas ---------- */
  const asaG = new Malha().caixa(.9, 0, 0, 1.8, .06, .55, '#f4f4f0').caixa(1.9, -.04, -.05, .5, .05, .4, '#3a3a3e').geo();
  const corpoG = new Malha().bola(0, 0, 0, .3, '#f8f8f4', {det: 2, sz: 2.2}).cone(0, .02, .78, .07, .3, '#ffb23a', 4, {rx: PI / 2}).caixa(0, 0, -.7, .4, .05, .35, '#d8d8d4').geo();
  const aves = [];
  for (let i = 0; i < 16; i++){
    const g = new T.Group(), c = new T.Mesh(corpoG, mats.cor), ae = new T.Group(), ad = new T.Group();
    ae.add(new T.Mesh(asaG, mats.cor)); ad.add(new T.Mesh(asaG, mats.cor)); ad.scale.x = -1; g.add(c, ae, ad); cena.add(g);
    aves.push({g, ae, ad, a: rnd(0, TAU), w: rnd(.25, .5) * (Math.random() < .5 ? 1 : -1), R: rnd(18, 60), y: rnd(18, 42), cx: 0, cz: 0, f: rnd(0, TAU), plana: 0, ilha: i % 2});
  }

  /* ---------- golfinhos ---------- */
  const golfG = new Malha().bola(0, 0, 0, .55, '#6a8aa8', {det: 3, sz: 2.6, sy: .8}).bola(0, -.18, .2, .42, '#d8e4ec', {det: 2, sz: 2.2, sy: .5})
    .cone(0, .52, -.1, .32, .7, '#5a7a98', 4, {rx: -.5, sz: .3}).cone(0, .05, 1.55, .12, .45, '#6a8aa8', 5, {rx: PI / 2})
    .caixa(0, 0, -1.55, 1.2, .08, .35, '#5a7a98').caixa(.5, -.25, .3, .6, .06, .25, '#5a7a98', {rz: -.5}).caixa(-.5, -.25, .3, .6, .06, .25, '#5a7a98', {rz: .5}).geo();
  const golf = Array.from({length: 4}, () => { const m = new T.Mesh(golfG, mats.cor); m.visible = false; cena.add(m); return {m, f: 0, dentro: true}; });
  let cardume = null, golfT = rnd(8, 18);

  /* ---------- baleia ---------- */
  const baleiaG = new Malha().bola(0, 0, 0, 2.2, '#3a4a5c', {det: 3, sz: 3.6, sy: .75}).bola(0, -.7, 1.4, 1.7, '#b8c4cc', {det: 3, sz: 2.6, sy: .4})
    .caixa(2, -.6, 1.5, 2.4, .2, 1, '#34424f', {rz: -.4, ry: .3}).caixa(-2, -.6, 1.5, 2.4, .2, 1, '#34424f', {rz: .4, ry: -.3})
    .cil(0, .1, -8.2, .5, 1.1, 3.4, '#3a4a5c', 7, {rx: PI / 2}).geo();
  const caudaG = new Malha().caixa(1.5, 0, -.4, 3, .2, 1.4, '#34424f', {ry: -.35}).caixa(-1.5, 0, -.4, 3, .2, 1.4, '#34424f', {ry: .35}).geo();
  const baleia = {g: new T.Group(), cauda: new T.Mesh(caudaG, mats.cor), t: -1, x: 0, z: 0, h: 0};
  baleia.g.add(new T.Mesh(baleiaG, mats.cor)); baleia.cauda.position.z = -9.8; baleia.g.add(baleia.cauda); baleia.g.visible = false; baleia.g.rotation.order = 'YXZ'; cena.add(baleia.g);
  let baleiaT = rnd(25, 50);

  /* ---------- tubarões: barbatanas rondando ---------- */
  const finG = new Malha().cone(0, .7, 0, .7, 1.6, '#4a5560', 4, {sx: .25, rx: -.35}).cone(0, .25, -2.6, .3, .7, '#4a5560', 4, {sx: .2, rx: -.6}).geo();
  const tub = ILHAS.find(l => l.id === 'tubarao'), fins = [];
  for (let i = 0; i < 5; i++){ const m = new T.Mesh(finG, mats.cor); cena.add(m); fins.push({m, a: i / 5 * TAU, w: rnd(.08, .14), R: tub ? tub.r * 1.4 + rnd(10, 40) : 60, cx: tub ? tub.x : 0, cz: tub ? tub.z : 0, ronda: i >= 3}); }

  /* ---------- vaga-lumes ---------- */
  const NV = 40, vagaG = new T.InstancedMesh(new T.IcosahedronGeometry(.09, 0), W.V.brilha(new T.MeshBasicMaterial({color: '#d8ff6a', transparent: true, opacity: .95, fog: false}), 6), NV);
  const vaga = Array.from({length: NV}, () => ({x: 0, y: -99, z: 0, f: rnd(0, TAU), s: rnd(.6, 1.3)})), mz = new T.Matrix4(); vagaG.frustumCulled = false; vagaG.visible = false; cena.add(vagaG);

  function ilhaPerto(x, z){ let m = null, d = 1e9; for (const l of ILHAS){ const k = Math.hypot(l.x - x, l.z - z) - l.r; if (k < d){ d = k; m = l; } } return {il: m, d}; }

  function passo(dt, t, q, o){
    // gaivotas: metade segue o navio, metade ronda a ilha mais próxima
    const ip = ilhaPerto(q.x, q.z);
    for (const a of aves){
      const alvo = a.ilha && ip.d < 260 ? {x: ip.il.x, z: ip.il.z, R: ip.il.r * .7} : {x: q.x, z: q.z, R: 0};
      a.cx += (alvo.x - a.cx) * Math.min(1, dt * .25); a.cz += (alvo.z - a.cz) * Math.min(1, dt * .25);
      if (Math.hypot(a.cx - q.x, a.cz - q.z) > 500){ a.cx = q.x + rnd(-80, 80); a.cz = q.z + rnd(-80, 80); }
      a.a += a.w * dt * (1 + Math.sin(t * .3 + a.f) * .2); const R = a.R + alvo.R;
      const x = a.cx + Math.cos(a.a) * R, z = a.cz + Math.sin(a.a) * R, y = Math.max(a.y + Math.sin(t * .5 + a.f) * 4, altura(x, z) + 12);
      a.g.position.set(x, y, z); a.g.rotation.set(0, Math.atan2(-Math.sin(a.a) * a.w, Math.cos(a.a) * a.w), a.w > 0 ? -.3 : .3, 'YXZ');
      a.plana -= dt; if (a.plana < -3) a.plana = rnd(1, 4);
      const bate = a.plana > 0 ? Math.sin(t * 2) * .08 : Math.sin(t * 9 + a.f) * .65; a.ae.rotation.z = bate; a.ad.rotation.z = -bate;
    }
    // golfinhos acompanhando o navio
    golfT -= dt;
    if (!cardume && golfT <= 0 && o.noMar){
      const lado = Math.random() < .5 ? 1 : -1, sh = Math.sin(q.h), ch = Math.cos(q.h), d = rnd(14, 26) + o.L * .5;
      const x = q.x + ch * d * lado + sh * rnd(10, 30), z = q.z - sh * d * lado + ch * rnd(10, 30);
      if (altura(x, z) < -12){ cardume = {x, z, h: q.h, t: rnd(18, 30), lado}; golf.forEach((g, i) => { g.ox = (i - 1.5) * 3.2 + rnd(-.8, .8); g.oz = rnd(-5, 5); g.f = rnd(0, 2.2); g.n = i < 2 + Math.floor(Math.random() * 3); g.m.visible = g.n; }); }
      golfT = rnd(30, 60);
    }
    if (cardume){
      const c = cardume; c.t -= dt; c.h += lim(((q.h - c.h + PI) % TAU + TAU) % TAU - PI, -1, 1) * dt * .6;
      const vel = Math.max(9, q.v + 2.5) * (c.t < 3 ? 1.6 : 1); c.x += Math.sin(c.h) * vel * dt; c.z += Math.cos(c.h) * vel * dt;
      const sh = Math.sin(c.h), ch = Math.cos(c.h);
      for (const g of golf){
        if (!g.n) continue; g.f += dt; const P = 2.3, k = g.f % P, x = c.x + ch * g.ox + sh * g.oz, z = c.z - sh * g.ox + ch * g.oz, base = onda(x, z, t);
        let y, pit;
        if (k < 1){ y = base - .4 + Math.sin(k * PI) * 3.2; pit = -Math.cos(k * PI) * .9; if (g.dentro){ g.dentro = false; p.respingo(x, z); } }
        else { y = base - 2.2; pit = 0; if (!g.dentro){ g.dentro = true; p.respingo(x, z); } }
        g.m.position.set(x, y, z); g.m.rotation.set(pit, c.h, 0, 'YXZ'); g.m.visible = altura(x, z) < -3;
      }
      if (c.t <= 0 || Math.hypot(c.x - q.x, c.z - q.z) > 300){ cardume = null; golf.forEach(g => g.m.visible = false); }
    }
    // baleia: sobe, solta o jato, nada e mergulha mostrando a cauda
    baleiaT -= dt;
    if (baleia.t < 0 && baleiaT <= 0 && o.noMar){
      const a = rnd(0, TAU), d = rnd(90, 200), x = q.x + Math.sin(a) * d, z = q.z + Math.cos(a) * d;
      if (altura(x, z) < -20 && altura(x + 40, z) < -20 && altura(x - 40, z) < -20){ baleia.t = 0; baleia.x = x; baleia.z = z; baleia.h = rnd(0, TAU); baleia.g.visible = true; }
      baleiaT = rnd(45, 90);
    }
    if (baleia.t >= 0){
      const b = baleia; b.t += dt; const k = b.t; b.x += Math.sin(b.h) * 2.2 * dt; b.z += Math.cos(b.h) * 2.2 * dt;
      const base = onda(b.x, b.z, t); let y, pit = 0;
      if (k < 2.5) y = base - 6 + k / 2.5 * 5.2;
      else if (k < 10) y = base - .8 + Math.sin(k * 1.3) * .2;
      else if (k < 14){ const u = (k - 10) / 4; y = base - .8 - u * 7; pit = Math.sin(u * PI) * .55; }
      else { b.t = -1; b.g.visible = false; }
      b.g.position.set(b.x, y, b.z); b.g.rotation.set(pit, b.h, 0); b.cauda.rotation.x = Math.sin(t * 1.6) * .25 - pit * 1.4;
      if (k > 3 && k < 5.5 && Math.random() < dt * 40){ const sh = Math.sin(b.h), ch = Math.cos(b.h); p.solta(b.x + sh * 3, y + 1.8, b.z + ch * 3, rnd(-.8, .8), rnd(7, 11), rnd(-.8, .8), rnd(.7, 1.1), rnd(.25, .5), '#f2fbff', 9); }
      if (Math.abs(k - 2.4) < dt || Math.abs(k - 13) < dt) p.respingo(b.x, b.z);
    }
    // tubarões
    for (const f of fins){
      if (f.ronda){ const d = Math.hypot(f.cx - q.x, f.cz - q.z); if (d > 260 || (o.ferido && d > 60)){ f.cx += (q.x - f.cx) * Math.min(1, dt * .05); f.cz += (q.z - f.cz) * Math.min(1, dt * .05); f.R = 26 + o.L; } }
      f.a += f.w * dt; const x = f.cx + Math.cos(f.a) * f.R, z = f.cz + Math.sin(f.a) * f.R;
      f.m.visible = altura(x, z) < -4 && (!f.ronda || o.noMar);
      f.m.position.set(x, onda(x, z, t) - .25, z); f.m.rotation.y = Math.atan2(-Math.sin(f.a), Math.cos(f.a)) + (f.w > 0 ? 0 : PI);
      if (f.m.visible && Math.random() < dt * 4) p.solta(x, onda(x, z, t) + .1, z, rnd(-.5, .5), .2, rnd(-.5, .5), .9, rnd(.3, .5), '#e8f6ff');
    }
    // vaga-lumes nas ilhas à noite
    const noite = o.noite > .5 && ip.d < 120; vagaG.visible = noite;
    if (noite){
      for (let i = 0; i < NV; i++){
        const v = vaga[i]; if (v.y < -50 || Math.hypot(v.x - q.x, v.z - q.z) > 40){ const a = rnd(0, TAU), d = rnd(3, 35); v.x = q.x + Math.cos(a) * d; v.z = q.z + Math.sin(a) * d; v.y = altura(v.x, v.z) + rnd(.8, 3); if (v.y < 1) v.y = -99; }
        v.f += dt; const s = v.y < -50 ? 0 : (Math.sin(v.f * 3 * v.s) * .5 + .5) * 1.4;
        mz.makeScale(s, s, s); mz.setPosition(v.x + Math.sin(v.f * .7) * .8, v.y + Math.sin(v.f * 1.1) * .4, v.z + Math.cos(v.f * .6) * .8); vagaG.setMatrixAt(i, mz);
      }
      vagaG.instanceMatrix.needsUpdate = true;
    }
  }
  return {passo};
}
