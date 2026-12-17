/* Miolim — base dos jogos de inverno (opcional; carregar depois de salao.js e, se usar o 3D, de three.min.js).
   Salao.inverno: países e bandeiras, painel (seletor de país, botões segmentados, tabela de resultado)
   e peças de cenário em three.js (céu, montanhas, pinheiros, neve caindo, texturas de canvas). */
(function(){
  'use strict';
  const S = window.Salao, I = S.inverno = {};
  const TAU = Math.PI * 2;

  /* ================= Países ================= */
  function hb(c, w, h, cols, rat){ const tot = (rat || cols.map(() => 1)).reduce((a, b) => a + b, 0); let y = 0; cols.forEach((col, i) => { const hh = h * (rat ? rat[i] : 1) / tot; c.fillStyle = col; c.fillRect(0, y, w, hh + 1); y += hh; }); }
  function vb(c, w, h, cols, rat){ const tot = (rat || cols.map(() => 1)).reduce((a, b) => a + b, 0); let x = 0; cols.forEach((col, i) => { const ww = w * (rat ? rat[i] : 1) / tot; c.fillStyle = col; c.fillRect(x, 0, ww + 1, h); x += ww; }); }
  function starP(c, x, y, r, rot){ c.beginPath(); for (let i = 0; i < 10; i++){ const a = (rot || 0) - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .4 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }
  function nordic(c, w, h, bg, cross, inner){
    c.fillStyle = bg; c.fillRect(0, 0, w, h); const cx = w * .36;
    c.fillStyle = cross; c.fillRect(cx - h * .125, 0, h * .25, h); c.fillRect(0, h * .375, w, h * .25);
    if (inner){ c.fillStyle = inner; c.fillRect(cx - h * .0625, 0, h * .125, h); c.fillRect(0, h * .4375, w, h * .125); }
  }
  const LEAF = [[0,-1],[.12,-.7],[.3,-.78],[.25,-.35],[.55,-.55],[.5,-.38],[.85,-.42],[.7,-.15],[.8,-.05],[.4,.2],[.45,.38],[.06,.3],[.06,.75],[-.06,.75],[-.06,.3],[-.45,.38],[-.4,.2],[-.8,-.05],[-.7,-.15],[-.85,-.42],[-.5,-.38],[-.55,-.55],[-.25,-.35],[-.3,-.78],[-.12,-.7]];
  /* cols: [principal, secundária, detalhe] — usadas em uniformes, pedras e trenós */
  I.paises = [
    {id:'br', name:'Brasil', cols:['#009c3b','#ffdf00','#002776'], flag(c, w, h){
      c.fillStyle = '#009c3b'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffdf00'; c.beginPath(); c.moveTo(w * .08, h / 2); c.lineTo(w / 2, h * .1); c.lineTo(w * .92, h / 2); c.lineTo(w / 2, h * .9); c.closePath(); c.fill();
      c.fillStyle = '#002776'; c.beginPath(); c.arc(w / 2, h / 2, h * .25, 0, TAU); c.fill();
      c.save(); c.beginPath(); c.arc(w / 2, h / 2, h * .25, 0, TAU); c.clip(); c.strokeStyle = '#fff'; c.lineWidth = h * .05; c.beginPath(); c.arc(w * .42, h * 1.05, h * .62, -Math.PI * .75, -Math.PI * .2); c.stroke(); c.restore(); }},
    {id:'ca', name:'Canadá', cols:['#d80621','#ffffff','#d80621'], flag(c, w, h){ vb(c, w, h, ['#d80621', '#fff', '#d80621'], [1, 2, 1]); c.fillStyle = '#d80621'; c.beginPath(); for (const [x, y] of LEAF) c.lineTo(w / 2 + x * h * .34, h / 2 + y * h * .34); c.closePath(); c.fill(); }},
    {id:'us', name:'Estados Unidos', cols:['#3c3b6e','#b22234','#ffffff'], flag(c, w, h){
      for (let i = 0; i < 13; i++){ c.fillStyle = i % 2 ? '#fff' : '#b22234'; c.fillRect(0, i * h / 13, w, h / 13 + 1); }
      c.fillStyle = '#3c3b6e'; c.fillRect(0, 0, w * .42, h * 7 / 13); c.fillStyle = '#fff';
      for (let r = 0; r < 5; r++) for (let q = 0; q < 6; q++){ c.beginPath(); c.arc(w * .035 + q * w * .066, h * .06 + r * h * .1, h * .022, 0, TAU); c.fill(); } }},
    {id:'no', name:'Noruega', cols:['#ba0c2f','#ffffff','#00205b'], flag(c, w, h){ nordic(c, w, h, '#ba0c2f', '#fff', '#00205b'); }},
    {id:'se', name:'Suécia', cols:['#006aa7','#fecc00','#006aa7'], flag(c, w, h){ nordic(c, w, h, '#006aa7', '#fecc00'); }},
    {id:'fi', name:'Finlândia', cols:['#ffffff','#002f6c','#002f6c'], flag(c, w, h){ nordic(c, w, h, '#fff', '#002f6c'); }},
    {id:'de', name:'Alemanha', cols:['#1a1a1a','#dd0000','#ffce00'], flag(c, w, h){ hb(c, w, h, ['#000', '#dd0000', '#ffce00']); }},
    {id:'ch', name:'Suíça', cols:['#d52b1e','#ffffff','#ffffff'], flag(c, w, h){ c.fillStyle = '#d52b1e'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.fillRect(w / 2 - h * .1, h * .2, h * .2, h * .6); c.fillRect(w / 2 - h * .3, h * .4, h * .6, h * .2); }},
    {id:'at', name:'Áustria', cols:['#c8102e','#ffffff','#c8102e'], flag(c, w, h){ hb(c, w, h, ['#c8102e', '#fff', '#c8102e']); }},
    {id:'nl', name:'Holanda', cols:['#ff6a13','#21468b','#ffffff'], flag(c, w, h){ hb(c, w, h, ['#ae1c28', '#fff', '#21468b']); }},
    {id:'it', name:'Itália', cols:['#1f5fbf','#009246','#ffffff'], flag(c, w, h){ vb(c, w, h, ['#009246', '#fff', '#ce2b37']); }},
    {id:'fr', name:'França', cols:['#0055a4','#ffffff','#ef4135'], flag(c, w, h){ vb(c, w, h, ['#0055a4', '#fff', '#ef4135']); }},
    {id:'gb', name:'Grã-Bretanha', cols:['#012169','#c8102e','#ffffff'], flag(c, w, h){
      c.fillStyle = '#012169'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#fff'; c.lineWidth = h * .2; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke();
      c.strokeStyle = '#c8102e'; c.lineWidth = h * .066; c.stroke();
      c.fillStyle = '#fff'; c.fillRect(w / 2 - h * .17, 0, h * .34, h); c.fillRect(0, h * .33, w, h * .34);
      c.fillStyle = '#c8102e'; c.fillRect(w / 2 - h * .1, 0, h * .2, h); c.fillRect(0, h * .4, w, h * .2); }},
    {id:'cz', name:'Tchéquia', cols:['#11457e','#d7141a','#ffffff'], flag(c, w, h){ hb(c, w, h, ['#fff', '#d7141a']); c.fillStyle = '#11457e'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w * .5, h / 2); c.lineTo(0, h); c.fill(); }},
    {id:'jp', name:'Japão', cols:['#ffffff','#bc002d','#bc002d'], flag(c, w, h){ c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#bc002d'; c.beginPath(); c.arc(w / 2, h / 2, h * .3, 0, TAU); c.fill(); }},
    {id:'kr', name:'Coreia do Sul', cols:['#ffffff','#cd2e3a','#0047a0'], flag(c, w, h){
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); const r = h * .25;
      c.fillStyle = '#cd2e3a'; c.beginPath(); c.arc(w / 2, h / 2, r, Math.PI, 0); c.fill();
      c.fillStyle = '#0047a0'; c.beginPath(); c.arc(w / 2, h / 2, r, 0, Math.PI); c.fill();
      c.fillStyle = '#cd2e3a'; c.beginPath(); c.arc(w / 2 - r / 2, h / 2, r / 2, 0, TAU); c.fill();
      c.fillStyle = '#0047a0'; c.beginPath(); c.arc(w / 2 + r / 2, h / 2, r / 2, 0, TAU); c.fill();
      c.fillStyle = '#111'; for (const [x, y, a] of [[.2, .22, .6], [.8, .78, .6], [.8, .22, -.6], [.2, .78, -.6]]){ c.save(); c.translate(w * x, h * y); c.rotate(a); for (let k = -1; k <= 1; k++) c.fillRect(-h * .1, k * h * .045 - h * .015, h * .2, h * .03); c.restore(); } }},
    {id:'cn', name:'China', cols:['#de2910','#ffde00','#ffde00'], flag(c, w, h){
      c.fillStyle = '#de2910'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffde00'; starP(c, w * .17, h * .27, h * .16);
      [[.33, .1], [.4, .2], [.4, .35], [.33, .45]].forEach(([x, y], i) => starP(c, w * x, h * y, h * .055, .4 + i * .3)); }},
    {id:'ar', name:'Argentina', cols:['#74acdf','#ffffff','#f6b40e'], flag(c, w, h){ hb(c, w, h, ['#74acdf', '#fff', '#74acdf']); c.fillStyle = '#f6b40e'; c.beginPath(); c.arc(w / 2, h / 2, h * .11, 0, TAU); c.fill(); }},
    {id:'pt', name:'Portugal', cols:['#006600','#ff0000','#ffdd00'], flag(c, w, h){
      vb(c, w, h, ['#006600', '#ff0000'], [2, 3]); c.fillStyle = '#ffdd00'; c.beginPath(); c.arc(w * .4, h / 2, h * .2, 0, TAU); c.fill();
      c.fillStyle = '#ff0000'; c.beginPath(); c.arc(w * .4, h / 2, h * .12, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(w * .4, h / 2, h * .065, 0, TAU); c.fill(); }},
    {id:'jm', name:'Jamaica', cols:['#009b3a','#fed100','#111111'], flag(c, w, h){
      c.fillStyle = '#009b3a'; c.fillRect(0, 0, w, h); c.fillStyle = '#111';
      c.beginPath(); c.moveTo(0, 0); c.lineTo(w / 2, h / 2); c.lineTo(0, h); c.fill(); c.beginPath(); c.moveTo(w, 0); c.lineTo(w / 2, h / 2); c.lineTo(w, h); c.fill();
      c.strokeStyle = '#fed100'; c.lineWidth = h * .17; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke(); }},
  ];
  I.CBY = Object.fromEntries(I.paises.map(c => [c.id, c]));
  I.pais = id => I.CBY[id] || I.paises[0];
  I.flagCanvas = (id, w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; I.pais(id).flag(cv.getContext('2d'), w, h); return cv; };
  const FLAG_URL = {};
  I.flagUrl = id => FLAG_URL[id] || (FLAG_URL[id] = I.flagCanvas(id, 72, 48).toDataURL());
  I.flagImg = (id, style) => `<img src="${I.flagUrl(id)}" alt=""${style ? ` style="${style}"` : ''}>`;
  /* cor de destaque legível do país (evita o branco) */
  I.corViva = id => { const c = I.pais(id).cols; return c[0].toLowerCase() === '#ffffff' ? c[1] : c[0]; };
  /* força 0..1 do país num esporte: tabela {id: força}, padrão .45 */
  I.forca = (tab, id) => tab[id] == null ? .45 : tab[id];
  I.randn = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) / .58;
  I.sortear = (lista, n) => lista.slice().sort(() => Math.random() - .5).slice(0, n);

  /* ================= Painel ================= */
  /* botões segmentados: opts [[valor, rótulo], ...] */
  I.seg = function(el, opts, cur, fn){
    el.innerHTML = '';
    for (const [v, label] of opts){
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.setAttribute('aria-pressed', String(v === cur));
      b.onclick = () => { el.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); S.sfx('tick'); fn(v); };
      el.appendChild(b);
    }
  };
  /* grade de bandeiras + quadro do país escolhido */
  I.seletorPais = function(grade, info, cur, fn, texto){
    let atual = cur;
    const pinta = () => {
      const C = I.pais(atual);
      info.innerHTML = `${I.flagImg(C.id)}<div><b>${C.name}</b><small>${texto || 'Uniforme nas cores do país'}</small><div class="cores">${C.cols.map(c => `<i style="background:${c}"></i>`).join('')}</div></div>`;
    };
    grade.innerHTML = I.paises.map(c => `<button type="button" class="flagbtn" data-p="${c.id}" aria-pressed="${c.id === atual}" title="${c.name}">${I.flagImg(c.id)}<span>${c.name}</span></button>`).join('');
    grade.onclick = e => {
      const b = e.target.closest('[data-p]'); if (!b || b.dataset.p === atual) return;
      atual = b.dataset.p; S.sfx('tick');
      grade.querySelectorAll('[data-p]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      pinta(); fn(atual);
    };
    pinta();
  };
  /* tabela de classificação: linhas [{id, me, valor, sub}] já ordenadas */
  I.tabela = function(linhas){
    const md = ['#f2c14e', '#c9d1d9', '#cd7f32'];
    return '<ol class="tabela">' + linhas.map((e, i) => `<li class="${e.me ? 'eu' : ''}"><span class="pl">${i + 1}º</span><span class="md"${i < 3 ? ` style="background:${md[i]}"` : ''}></span>${I.flagImg(e.id)}<span class="nm">${I.pais(e.id).name}</span><span class="tm">${e.valor}</span></li>`).join('') + '</ol>';
  };
  I.medalha = pos => pos === 1 ? '🥇' : pos === 2 ? '🥈' : pos === 3 ? '🥉' : '🏁';
  I.nomeMedalha = pos => pos === 1 ? 'Ouro' : pos === 2 ? 'Prata' : pos === 3 ? 'Bronze' : pos + 'º lugar';

  /* toque: liga a classe .toque na .view no 1º toque (e já de cara em tela de toque) */
  I.toque = function(view){
    const coarse = matchMedia('(pointer:coarse)').matches;
    view.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') view.classList.add('toque'); }, true);
    if (coarse) view.classList.add('toque');
    return () => view.classList.contains('toque');
  };
  /* botão de toque que segura: on(true/false) */
  I.botao = function(el, on){
    const down = e => { e.preventDefault(); el.setPointerCapture && el.setPointerCapture(e.pointerId); el.classList.add('on'); on(true); };
    const up = () => { if (!el.classList.contains('on')) return; el.classList.remove('on'); on(false); };
    el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
  };

  /* ================= 3D (precisa de THREE) ================= */
  const T3 = () => window.THREE;
  I.canvasTex = function(w, h, draw, rep){
    const THREE = T3();
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
    if (rep){ t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    return t;
  };
  let glow = null;
  I.glowTex = () => glow || (glow = I.canvasTex(64, 64, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,240,200,.7)'); g.addColorStop(1, 'rgba(255,230,180,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }));
  const flagTexCache = {};
  I.flagTex = id => flagTexCache[id] || (flagTexCache[id] = new (T3().CanvasTexture)(I.flagCanvas(id, 96, 64)));
  /* renderizador padrão dos jogos de inverno */
  I.renderer = function(cv){
    const THREE = T3(), coarse = matchMedia('(pointer:coarse)').matches;
    const r = new THREE.WebGLRenderer({canvas: cv, antialias: !coarse, powerPreference: 'high-performance'});
    r.setPixelRatio(Math.min(coarse ? 1.5 : 2, window.devicePixelRatio || 1));
    return r;
  };
  /* redimensiona renderer + câmera com a .view */
  I.ajustar = function(view, renderer, camera){
    const fit = () => { const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    new ResizeObserver(fit).observe(view);
    S.telaCheia && S.telaCheia.on && S.telaCheia.on(() => setTimeout(fit, 60));
    fit();
    return fit;
  };
  /* domo de céu em degradê (segue a câmera: sky.position.copy(camera.position)) */
  I.ceu = function(topo, base, o){
    const THREE = T3(); o = o || {};
    const R = o.raio || 2600, g = new THREE.SphereGeometry(R, 24, 12), c1 = new THREE.Color(topo), c2 = new THREE.Color(base), cols = [];
    for (let i = 0; i < g.attributes.position.count; i++){ const y = Math.max(0, Math.min(1, g.attributes.position.getY(i) / R)); const cl = c2.clone().lerp(c1, Math.pow(y, .6)); cols.push(cl.r, cl.g, cl.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false}));
    sky.renderOrder = -1;
    const sol = new THREE.Sprite(new THREE.SpriteMaterial({map: I.glowTex(), color: o.noite ? 0xdfe8ff : 0xfff2cc, fog: false, depthWrite: false, transparent: true}));
    sol.scale.setScalar(R * (o.noite ? .05 : .16)); sol.position.set(-R * .5, R * .42, -R * .58); sky.add(sol);
    if (o.noite){
      const sp = [];
      for (let i = 0; i < 800; i++){ const a = Math.random() * TAU, e = Math.random() * 1.3 + .08; sp.push(Math.cos(a) * Math.cos(e) * R * .92, Math.sin(e) * R * .92, Math.sin(a) * Math.cos(e) * R * .92); }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
      sky.add(new THREE.Points(sg, new THREE.PointsMaterial({color: 0xffffff, size: 2.5, sizeAttenuation: false, fog: false})));
    }
    return sky;
  };
  /* anel de montanhas nevadas ao redor de (cx, cz) */
  I.montanhas = function(cx, cz, raio, y0, o){
    const THREE = T3(); o = o || {};
    const g = new THREE.ConeGeometry(1, 1, 9, 3), cols = [], p = g.attributes.position;
    const neve = new THREE.Color(o.noite ? '#9fb0cf' : '#ffffff'), rocha = new THREE.Color(o.noite ? '#2a3550' : '#7d8fa6');
    for (let i = 0; i < p.count; i++){ const cl = p.getY(i) + .5 > .62 ? neve : rocha; cols.push(cl.r, cl.g, cl.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const n = o.n || 22, mi = new THREE.InstancedMesh(g, new THREE.MeshPhongMaterial({vertexColors: true, flatShading: true, shininess: 2}), n);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), ps = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const hMin = o.altura || 260;
    for (let i = 0; i < n; i++){
      const a = i / n * TAU + Math.random() * .2, rr = raio + Math.random() * raio * .3, h = hMin + Math.random() * hMin * 1.4;
      ps.set(cx + Math.cos(a) * rr, y0 + h / 2 - h * .08, cz + Math.sin(a) * rr);
      q.setFromAxisAngle(up, Math.random() * TAU); s.set(h * (.7 + Math.random() * .5), h, h * (.7 + Math.random() * .5));
      m.compose(ps, q, s); mi.setMatrixAt(i, m);
    }
    return mi;
  };
  /* pinheiros instanciados: lista [[x, y, z, escala], ...] → Group */
  I.pinheiros = function(lista, o){
    const THREE = T3(); o = o || {};
    const grp = new THREE.Group(); if (!lista.length) return grp;
    const folG = new THREE.ConeGeometry(2.6, 8, 7); folG.translate(0, 6, 0);
    const capG = new THREE.ConeGeometry(1.5, 3.2, 7); capG.translate(0, 9.1, 0);
    const trkG = new THREE.CylinderGeometry(.35, .45, 2.4, 6); trkG.translate(0, 1.2, 0);
    const folM = new THREE.MeshPhongMaterial({color: o.noite ? 0x1d3a33 : 0x2c5a40, flatShading: true, shininess: 4});
    const capM = new THREE.MeshPhongMaterial({color: o.noite ? 0xc5d2e8 : 0xf4f8ff, flatShading: true, shininess: 4});
    const trkM = new THREE.MeshLambertMaterial({color: 0x5a4030});
    const ms = [[folG, folM], [capG, capM], [trkG, trkM]].map(([g, m]) => new THREE.InstancedMesh(g, m, lista.length));
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), ps = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    lista.forEach(([x, y, z, k], i) => { q.setFromAxisAngle(up, Math.random() * TAU); s.set(k, k * (.9 + Math.random() * .3), k); ps.set(x, y - .3, z); m.compose(ps, q, s); ms.forEach(mm => mm.setMatrixAt(i, m)); });
    ms.forEach(mm => grp.add(mm));
    return grp;
  };
  /* neve caindo numa caixa que acompanha o alvo: const n = I.neve(scene, 900); n.passo(dt, centro) */
  I.neve = function(scene, qtd, caixa){
    const THREE = T3(), B = caixa || 60, n = S.fx && S.fx.menosMovimento && S.fx.menosMovimento() ? 0 : (qtd || 700);
    const pos = new Float32Array(n * 3), drift = new Float32Array(n);
    for (let i = 0; i < n; i++){ pos[i * 3] = (Math.random() - .5) * B; pos[i * 3 + 1] = Math.random() * B * .6; pos[i * 3 + 2] = (Math.random() - .5) * B; drift[i] = Math.random() * TAU; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({color: 0xffffff, size: .14, transparent: true, opacity: .85, depthWrite: false}));
    pts.frustumCulled = false; scene.add(pts);
    let t = 0;
    return {
      pontos: pts,
      passo(dt, c){
        if (!n) return; t += dt;
        pts.position.set(c.x, c.y - B * .2, c.z);
        for (let i = 0; i < n; i++){
          let y = pos[i * 3 + 1] - dt * (1.2 + (i % 5) * .25);
          if (y < 0) y += B * .6;
          pos[i * 3 + 1] = y; pos[i * 3] += Math.sin(t + drift[i]) * dt * .4;
        }
        g.attributes.position.needsUpdate = true;
      }
    };
  };
  /* boneco simples (patinador/esquiador/jogador): retorna {g, partes} com tronco, cabeça, capacete, braços e pernas articulados */
  I.atleta = function(cols, o){
    const THREE = T3(); o = o || {};
    const g = new THREE.Group(), own = [];
    const mat = c => { const m = new THREE.MeshPhongMaterial({color: c, shininess: 40}); own.push(m); return m; };
    const suit = mat(cols[0]), sec = mat(cols[1]), det = mat(cols[2] || cols[1]), pele = mat(o.pele || 0xe0b090), bota = mat(0x1d2128);
    const box = (w, h, d) => { const x = new THREE.BoxGeometry(w, h, d); own.push(x); return x; };
    const limb = (w, h, m) => { const gr = new THREE.Group(); const x = box(w, h, w); x.translate(0, -h / 2, 0); gr.add(new THREE.Mesh(x, m)); return gr; };
    const hip = new THREE.Group(); hip.position.y = .95; g.add(hip);
    const torso = new THREE.Group(); hip.add(torso);
    const tb = new THREE.Mesh(box(.44, .56, .26), suit); tb.position.y = .3; torso.add(tb);
    const faixa = new THREE.Mesh(box(.45, .1, .27), sec); faixa.position.y = .36; torso.add(faixa);
    const head = new THREE.Group(); head.position.y = .7; torso.add(head);
    const hg = new THREE.SphereGeometry(.15, 12, 9); own.push(hg); head.add(new THREE.Mesh(hg, pele));
    const cap = new THREE.SphereGeometry(.165, 12, 8, 0, TAU, 0, Math.PI * .55); own.push(cap); head.add(new THREE.Mesh(cap, det));
    if (o.oculos){ const og = box(.26, .07, .06); const om = mat(0x15181e); const oc = new THREE.Mesh(og, om); oc.position.set(0, .02, .14); head.add(oc); }
    const armL = limb(.12, .58, suit), armR = limb(.12, .58, suit);
    armL.position.set(-.29, .54, 0); armR.position.set(.29, .54, 0); torso.add(armL, armR);
    const legL = limb(.16, .5, sec), legR = limb(.16, .5, sec);
    legL.position.set(-.12, 0, 0); legR.position.set(.12, 0, 0); hip.add(legL, legR);
    const shinL = limb(.14, .46, suit), shinR = limb(.14, .46, suit);
    shinL.position.y = -.5; shinR.position.y = -.5; legL.add(shinL); legR.add(shinR);
    for (const sh of [shinL, shinR]){ const b = new THREE.Mesh(box(.16, .1, .3), bota); b.position.set(0, -.5, .05); sh.add(b); }
    return {g, hip, torso, head, armL, armR, legL, legR, shinL, shinR, dispose(){ own.forEach(x => x.dispose()); }};
  };
})();
