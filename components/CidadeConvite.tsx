'use client';

import { useEffect, useState } from 'react';
import { CHAVE_LIDAS, lerMensagens, naoLidas, permitidas, validaLidas, type Mensagem, type NuvemCelular } from '@/lib/cidade/celular';
import { VOLTA, useAcessoCidade } from '@/lib/cidade/config';
import { CHAVE_BLOQUEIOS, validaBloqueios } from '@/lib/cidade/contato';
import { storeGet } from '@/lib/store';
import { ArrowIcon } from './Icons';

/** Entrada da Miolim City no dashboard. Em desenvolvimento: só admins e testadores veem. */
export function CidadeConvite() {
  const { acesso, api, conta } = useAcessoCidade();
  const uid = (acesso === 'online' && conta?.user?.id) || '';
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  // Mensagens que chegaram no celular da cidade enquanto a pessoa estava fora.
  useEffect(() => {
    const n = (window as unknown as { Salao?: { nuvem?: NuvemCelular } }).Salao?.nuvem;
    if (!uid || !api?.token || !n) return;
    let vivo = true;
    api.token().then(tk => lerMensagens(n, tk, uid, 0, 30)).then(l => vivo && setMensagens(l)).catch(() => {});
    return () => {
      vivo = false;
    };
  }, [uid, api]);
  const novas = uid && mensagens.length ? naoLidas(uid, permitidas(mensagens, validaBloqueios(storeGet(CHAVE_BLOQUEIOS, null))), validaLidas(storeGet(CHAVE_LIDAS, null))) : 0;
  // Abriu o dashboard: os jogos voltam a sair para cá, e não para a cidade.
  useEffect(() => {
    const limpa = () => {
      try {
        sessionStorage.removeItem(VOLTA);
      } catch {
        /* sem sessionStorage */
      }
    };
    limpa();
    window.addEventListener('pageshow', limpa);
    return () => window.removeEventListener('pageshow', limpa);
  }, []);
  if (acesso !== 'online' && acesso !== 'previa') return null;
  return (
    <a className="cidade-convite" href="miolim-city">
      <svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <circle cx="160" cy="118" r="78" fill="#ffc766" />
        <g fill="#5b3a9e"><path d="M0 150V84h26V60h30v38h22V44h34v106zM210 150V50h30v34h24V66h26v26h30v58z" /></g>
        <g fill="#2f2470"><path d="M0 150v-34h40V92h28v58zM250 150v-52h30v18h40v34zM96 150v-36h30v36zM196 150v-42h34v42z" /></g>
        <g fill="#ffe0a0"><path d="M84 54h6v8h-6zM98 54h6v8h-6zM84 72h6v8h-6zM98 90h6v8h-6zM218 60h6v8h-6zM218 78h6v8h-6zM36 70h6v8h-6zM272 76h6v8h-6zM48 102h6v7h-6zM258 108h6v7h-6zM206 118h6v7h-6z" /></g>
        <circle cx="146" cy="64" r="15" fill="#e9b75f" stroke="#2f2470" strokeWidth="3" /><path d="M176 46l17 30h-34z" fill="#ff7f8e" stroke="#2f2470" strokeWidth="3" /><rect x="148" y="78" width="28" height="28" rx="6" fill="#5ad2e6" stroke="#2f2470" strokeWidth="3" />
        <rect x="155" y="106" width="14" height="44" fill="#2f2470" />
      </svg>
      <span className="cidade-convite-txt">
        <strong>Miolim City</strong>
        <span>Crie seu avatar, ande pela cidade e entre nos jogos pelos estandes. Converse por chat ou voz com quem estiver perto.</span>
        {novas > 0 && <b className="cidade-convite-novas" role="status">{novas === 1 ? '1 mensagem nova' : `${novas >= 30 ? '30 ou mais' : novas} mensagens novas`} no seu celular da cidade</b>}
        <small>Em desenvolvimento: só a equipe e os testadores veem.</small>
      </span>
      <span className="cidade-convite-ir">Entrar na cidade <ArrowIcon size={15} /></span>
    </a>
  );
}
