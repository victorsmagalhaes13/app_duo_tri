'use client';

import { useCallback, useEffect, useState } from 'react';
import { adminDenuncias, adminResponderDenuncia, type DenunciaAdmin, type DenunciaStatus } from '@/lib/plataforma';
import { PERMANENTE, type CidadeConfig } from '@/lib/cidade/config';
import { nomeDenuncia } from '@/lib/cidade/contato';

/* Denúncias da Miolim City (cidade_denuncias), na aba "Miolim City" do painel admin. Silenciar e retirar usam o prazo escolhido na aba. */

const RENOVA_MS = 60_000;
const quando = (s: string | null) => (s ? new Date(s).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '');
type Pessoa = { uid: string; apelido: string };

export default function AdminDenuncias({ config, agora, duracao, ocupado, onSilenciar, onRetirar, onAbertas }: {
  config: CidadeConfig; agora: number; duracao: string; ocupado: boolean; onSilenciar: (p: Pessoa) => Promise<boolean>; onRetirar: (p: Pessoa) => Promise<boolean>; onAbertas: (n: number) => void;
}) {
  const [lista, setLista] = useState<DenunciaAdmin[] | null>(null);
  const [todas, setTodas] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [indo, setIndo] = useState('');

  const ler = useCallback(async () => {
    try { setLista(await adminDenuncias()); setErro(null); }
    catch (e) { setErro('Denúncias: ' + (e instanceof Error ? e.message : 'não foi possível carregar.')); }
  }, []);
  useEffect(() => {
    ler();
    const t = setInterval(() => !document.hidden && ler(), RENOVA_MS);
    return () => clearInterval(t);
  }, [ler]);

  const responder = async (d: DenunciaAdmin, status: DenunciaStatus) => {
    setIndo(d.id);
    try {
      await adminResponderDenuncia(d.id, status);
      setLista(l => l && l.map(x => (x.id === d.id ? { ...x, status } : x)));
      setErro(null);
    } catch (e) { setErro('Denúncias: ' + (e instanceof Error ? e.message : 'não foi possível salvar.')); }
    setIndo('');
  };

  const abertas = (lista || []).filter(d => d.status === 'aberta'), fechadas = (lista || []).length - abertas.length;
  const nAbertas = abertas.length;
  useEffect(() => onAbertas(nAbertas), [onAbertas, nAbertas]);
  const vistas = todas ? lista || [] : abertas;
  /** Quantas pessoas diferentes já denunciaram esta. */
  const autores = (alvo: string) => new Set((lista || []).filter(d => d.alvo === alvo && d.status !== 'descartada').map(d => d.de)).size;

  return (
    <>
      <h3 className="adm-cid-t">Denúncias <span className="admin-muted">{lista ? (abertas.length === 1 ? '1 aberta' : `${abertas.length} abertas`) : ''}</span></h3>
      {erro && <p className="admin-alerta" role="alert">{erro}</p>}
      {fechadas > 0 && <button className="btn ghost admin-small" onClick={() => setTodas(!todas)}>{todas ? 'Ver só as abertas' : `Ver também as ${fechadas} já analisadas`}</button>}
      {lista && !vistas.length && <p className="admin-muted">Nenhuma denúncia para analisar.</p>}
      {vistas.length > 0 && (
        <ul className="adm-usuarios adm-denuncias">
          {vistas.map(d => {
            const p = { uid: d.alvo, apelido: d.apelidoAlvo }, m = config.moderacao[d.alvo], n = autores(d.alvo), trava = ocupado || indo === d.id;
            return (
              <li key={d.id} className={d.status === 'aberta' ? '' : 'fechada'}>
                <span className="adm-usuario-quem">
                  <strong>{d.apelidoAlvo}: {nomeDenuncia(d.tipo)}</strong>
                  <small>Por {d.apelidoDe}, {quando(d.criado)}{n > 1 ? ` · denunciado por ${n} pessoas` : ''}{d.status !== 'aberta' ? ` · ${d.status}` : ''}</small>
                  {(m?.mudo || 0) > agora && <small>{m!.mudo >= PERMANENTE ? 'Silenciado permanentemente' : 'Silenciado agora'}</small>}
                  {(m?.expulso || 0) > agora && <small>{m!.expulso >= PERMANENTE ? 'Fora da cidade permanentemente' : 'Fora da cidade agora'}</small>}
                  {d.detalhe && <p>{d.detalhe}</p>}
                </span>
                <span className="adm-usuario-acoes">
                  {d.status === 'aberta' ? (
                    <>
                      <button className="btn ghost admin-small" disabled={trava} title={`Silenciar ${duracao}`} onClick={() => onSilenciar(p)}>Silenciar</button>
                      <button className="btn ghost admin-small perigo" disabled={trava} title={`Retirar ${duracao}`} onClick={() => onRetirar(p)}>Retirar</button>
                      <button className="btn ghost admin-small" disabled={trava} onClick={() => responder(d, 'descartada')}>Descartar</button>
                      <button className="btn primary admin-small" disabled={trava} onClick={() => responder(d, 'resolvida')}>Resolvida</button>
                    </>
                  ) : <button className="btn ghost admin-small" disabled={trava} onClick={() => responder(d, 'aberta')}>Reabrir</button>}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
