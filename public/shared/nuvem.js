/* Duotri — acesso ao Firestore (Firebase) pela API REST. Carregado por salao.js depois do config.js.
   Fica em Salao.nuvem e é usado pelo contador de visitas, pela configuração da plataforma (salao.js),
   pela conta/sincronização (conta.js) e pelo painel admin (lib/plataforma.ts).
   REST em vez do SDK do Firestore: ~0 KB a mais por página; quem protege os dados são as regras
   em firebase/firestore.rules. Sem config.firebase, Salao.nuvem.ativo = false e nada é chamado. */
(function(){
  'use strict';
  const S = window.Salao;
  if (!S || S.nuvem) return;

  const fb = (window.DUOTRI_CONFIG || {}).firebase || {};
  const ativo = !!(fb.apiKey && fb.projectId && window.fetch);
  const RAIZ = 'projects/' + fb.projectId + '/databases/(default)/documents';
  const API = 'https://firestore.googleapis.com/v1/';

  /* ---------- Valores do Firestore <-> JS ---------- */
  function enc(v){
    if (v === null || v === undefined) return { nullValue: null };
    if (typeof v === 'boolean') return { booleanValue: v };
    if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    if (typeof v === 'string') return { stringValue: v };
    if (Array.isArray(v)) return { arrayValue: { values: v.map(enc) } };
    return { mapValue: { fields: campos(v) } };
  }
  function campos(o){
    const f = {};
    Object.keys(o || {}).forEach(k => { if (o[k] !== undefined) f[k] = enc(o[k]); });
    return f;
  }
  function dec(x){
    if (!x) return null;
    if ('stringValue' in x) return x.stringValue;
    if ('integerValue' in x) return Number(x.integerValue);
    if ('doubleValue' in x) return Number(x.doubleValue);
    if ('booleanValue' in x) return x.booleanValue;
    if ('timestampValue' in x) return x.timestampValue;
    if ('arrayValue' in x) return (x.arrayValue.values || []).map(dec);
    if ('mapValue' in x) return objeto(x.mapValue.fields);
    return null;
  }
  function objeto(f){
    const o = {};
    Object.keys(f || {}).forEach(k => { o[k] = dec(f[k]); });
    return o;
  }

  /** Id de documento seguro para qualquer texto ("pinball:recorde" → "pinball~3Arecorde"). */
  const id = s => encodeURIComponent(String(s))
    .replace(/[!'()*~.]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())
    .replace(/%/g, '~');

  /* ---------- Chamadas ---------- */
  async function req(metodo, caminho, corpo, token){
    const h = { 'Content-Type': 'application/json' };
    if (token) h.Authorization = 'Bearer ' + token;
    let r;
    try {
      r = await fetch(API + caminho + '?key=' + encodeURIComponent(fb.apiKey), {
        method: metodo, headers: h, cache: 'no-store',
        body: corpo == null ? undefined : JSON.stringify(corpo),
      });
    } catch(e){
      const err = new Error('Sem conexão com o servidor.'); err.code = 'rede'; throw err;
    }
    const j = await r.json().catch(() => null);
    if (!r.ok){
      const e = (j && (Array.isArray(j) ? j[0] && j[0].error : j.error)) || {};
      const err = new Error(e.message || ('Erro do servidor (' + r.status + ').'));
      err.code = e.status || String(r.status);
      err.http = r.status;
      throw err;
    }
    return j;
  }

  /** Lê um documento ("colecao/id/..."); null se não existir. */
  async function ler(caminho, token){
    try {
      const d = await req('GET', RAIZ + '/' + caminho, null, token);
      return objeto(d.fields);
    } catch(e){
      if (e.code === 'NOT_FOUND') return null;
      throw e;
    }
  }

  /** Monta uma gravação para gravar():
      opts.mesclar  — só altera os campos enviados (sem ele, substitui o documento)
      opts.agora    — campos com o horário do servidor
      opts.somar    — { campo: n } incrementos atômicos */
  function escrita(caminho, dados, opts){
    opts = opts || {};
    const w = { update: { name: RAIZ + '/' + caminho, fields: campos(dados) } };
    if (opts.mesclar) w.updateMask = { fieldPaths: Object.keys(dados || {}) };
    const t = [];
    (opts.agora || []).forEach(f => t.push({ fieldPath: f, setToServerValue: 'REQUEST_TIME' }));
    Object.keys(opts.somar || {}).forEach(f => t.push({ fieldPath: f, increment: enc(opts.somar[f]) }));
    if (t.length) w.updateTransforms = t;
    return w;
  }

  /** Monta a remoção de um documento para gravar(). */
  const apagar = caminho => ({ delete: RAIZ + '/' + caminho });

  /** Grava várias de uma vez (atômico, até 500). Devolve os resultados das transformações. */
  async function gravar(escritas, token){
    const r = await req('POST', RAIZ + ':commit', { writes: escritas }, token);
    return (r.writeResults || []).map(x => (x.transformResults || []).map(dec));
  }

  /** Consulta a subcoleção do documento "pai" ('' = raiz). Devolve [{ id, dados }]. */
  async function consultar(pai, q, token){
    const r = await req('POST', RAIZ + (pai ? '/' + pai : '') + ':runQuery', { structuredQuery: q }, token);
    return (r || []).filter(x => x.document).map(x => ({
      id: x.document.name.slice(x.document.name.lastIndexOf('/') + 1),
      dados: objeto(x.document.fields),
    }));
  }

  /** Quantos documentos a consulta encontra (sem baixá-los). */
  async function contar(pai, q, token){
    const r = await req('POST', RAIZ + (pai ? '/' + pai : '') + ':runAggregationQuery', {
      structuredAggregationQuery: { structuredQuery: q, aggregations: [{ alias: 'n', count: {} }] },
    }, token);
    const a = r && r[0] && r[0].result && r[0].result.aggregateFields;
    return a ? Number(dec(a.n)) || 0 : 0;
  }

  S.nuvem = { ativo, apiKey: fb.apiKey || '', projectId: fb.projectId || '', id, enc, dec, objeto, ler, escrita, apagar, gravar, consultar, contar };
})();
