/* Miolim City — tempo: a cidade segue a hora, a posição do sol e o clima de um lugar real, igual para todos: São Paulo ou outro da lista LOCAIS, escolhido pelo admin.
   A hora e o sol são calculados aqui (funcionam sem internet). O clima é a previsão de hora em hora do MET Norway (api.met.no: sem chave, uso
   livre com crédito, CC BY 4.0), guardada no aparelho; sem ela, o céu fica limpo e o relógio continua. O desenho fica em mundo.ts. */

import type { Periodo } from './config';

/** Lugares que a cidade pode seguir (lista do painel admin). Lugar novo = entrada aqui; nada perto dos polos, onde há dias sem nascer do sol. */
export type Local = { id: string; nome: string; pais: string; fuso: string; lat: number; lon: number };
export const LOCAIS: Local[] = ([
  ['sao-paulo', 'São Paulo', 'Brasil', 'America/Sao_Paulo', -23.55, -46.63], ['noronha', 'Fernando de Noronha', 'Brasil', 'America/Noronha', -3.85, -32.42], ['fortaleza', 'Fortaleza', 'Brasil', 'America/Fortaleza', -3.73, -38.52],
  ['salvador', 'Salvador', 'Brasil', 'America/Bahia', -12.97, -38.5], ['belem', 'Belém', 'Brasil', 'America/Belem', -1.46, -48.49], ['cuiaba', 'Cuiabá', 'Brasil', 'America/Cuiaba', -15.6, -56.1], ['manaus', 'Manaus', 'Brasil', 'America/Manaus', -3.12, -60.02],
  ['rio-branco', 'Rio Branco', 'Brasil', 'America/Rio_Branco', -9.97, -67.81],
  ['buenos-aires', 'Buenos Aires', 'Argentina', 'America/Argentina/Buenos_Aires', -34.6, -58.38], ['santiago', 'Santiago', 'Chile', 'America/Santiago', -33.45, -70.67], ['bogota', 'Bogotá', 'Colômbia', 'America/Bogota', 4.71, -74.07],
  ['cidade-do-mexico', 'Cidade do México', 'México', 'America/Mexico_City', 19.43, -99.13], ['nova-york', 'Nova York', 'Estados Unidos', 'America/New_York', 40.71, -74.01], ['chicago', 'Chicago', 'Estados Unidos', 'America/Chicago', 41.88, -87.63],
  ['denver', 'Denver', 'Estados Unidos', 'America/Denver', 39.74, -104.99], ['los-angeles', 'Los Angeles', 'Estados Unidos', 'America/Los_Angeles', 34.05, -118.24], ['honolulu', 'Honolulu', 'Estados Unidos', 'Pacific/Honolulu', 21.31, -157.86],
  ['acores', 'Ponta Delgada', 'Portugal', 'Atlantic/Azores', 37.74, -25.67], ['praia', 'Praia', 'Cabo Verde', 'Atlantic/Cape_Verde', 14.93, -23.51], ['lisboa', 'Lisboa', 'Portugal', 'Europe/Lisbon', 38.72, -9.14], ['londres', 'Londres', 'Reino Unido', 'Europe/London', 51.51, -0.13],
  ['madri', 'Madri', 'Espanha', 'Europe/Madrid', 40.42, -3.7], ['paris', 'Paris', 'França', 'Europe/Paris', 48.86, 2.35], ['luanda', 'Luanda', 'Angola', 'Africa/Luanda', -8.84, 13.23], ['maputo', 'Maputo', 'Moçambique', 'Africa/Maputo', -25.97, 32.57],
  ['cairo', 'Cairo', 'Egito', 'Africa/Cairo', 30.04, 31.24], ['istambul', 'Istambul', 'Turquia', 'Europe/Istanbul', 41.01, 28.98], ['dubai', 'Dubai', 'Emirados Árabes', 'Asia/Dubai', 25.2, 55.27], ['nova-delhi', 'Nova Délhi', 'Índia', 'Asia/Kolkata', 28.61, 77.21],
  ['bangkok', 'Bangkok', 'Tailândia', 'Asia/Bangkok', 13.76, 100.5], ['pequim', 'Pequim', 'China', 'Asia/Shanghai', 39.9, 116.4], ['toquio', 'Tóquio', 'Japão', 'Asia/Tokyo', 35.68, 139.69], ['sydney', 'Sydney', 'Austrália', 'Australia/Sydney', -33.87, 151.21],
  ['auckland', 'Auckland', 'Nova Zelândia', 'Pacific/Auckland', -36.85, 174.76],
] as [string, string, string, string, number, number][]).map(([id, nome, pais, fuso, lat, lon]) => ({ id, nome, pais, fuso, lat, lon }));
export const LOCAL_PADRAO = 'sao-paulo';
export const localDe = (id: string) => LOCAIS.find(l => l.id === id) || LOCAIS[0];

const CHAVE = 'duotri-cidade-clima', HORA = 3_600_000;
/** De quanto em quanto tempo a previsão é lida de novo. */
export const RENOVA_CLIMA = 30 * 60_000;

/* ---------- Hora e turno ---------- */

const fmts: Record<string, { hora: Intl.DateTimeFormat; dia: Intl.DateTimeFormat; utc: Intl.DateTimeFormat }> = {};
const fmt = ({ fuso: timeZone }: Local) => (fmts[timeZone] ||= {
  hora: new Intl.DateTimeFormat('pt-BR', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }), dia: new Intl.DateTimeFormat('pt-BR', { timeZone, weekday: 'long', day: 'numeric', month: 'long' }),
  utc: new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'shortOffset' }),
});
/** Hora do lugar, "18:42". */
export const horaEm = (l: Local, t: number) => fmt(l).hora.format(t);
/** "quarta-feira, 30 de dezembro". */
export const diaEm = (l: Local, t: number) => fmt(l).dia.format(t);
/** "UTC-3" (muda com o horário de verão do lugar). */
export const utcEm = (l: Local, t: number) => (fmt(l).utc.formatToParts(t).find(p => p.type === 'timeZoneName')?.value || '').replace('GMT', 'UTC');
export const turno = (l: Local, t: number) => { const h = Number(horaEm(l, t).slice(0, 2)); return h < 6 ? 'Madrugada' : h < 12 ? 'Manhã' : h < 18 ? 'Tarde' : 'Noite'; };

/* ---------- Sol ---------- */

const RAD = Math.PI / 180;
/** Posição do sol no lugar, em graus: altura sobre o horizonte (negativa = noite) e azimute (0 = norte, 90 = leste). */
export function sol({ lat, lon }: Local, t: number) {
  const d = t / 86_400_000 - 10_957.5, g = (357.529 + 0.98560028 * d) * RAD, l = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD, e = 23.439 * RAD;
  const dec = Math.asin(Math.sin(e) * Math.sin(l)), h = (280.46062 + 360.98564737 * d + lon) * RAD - Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), f = lat * RAD;
  return {
    altura: Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(h)) / RAD,
    azimute: (Math.atan2(-Math.cos(dec) * Math.sin(h), Math.sin(dec) * Math.cos(f) - Math.cos(dec) * Math.cos(h) * Math.sin(f)) / RAD + 360) % 360,
  };
}
/** Nascer e pôr do sol do dia do lugar em que `t` está (ms). */
export function nascerEPor(l: Local, t: number) {
  const [h, m] = horaEm(l, t).split(':').map(Number), zero = Math.floor(t / 60_000) * 60_000 - (h * 60 + m) * 60_000;
  let meioDia = zero, alto = -90;
  for (let k = 6 * 60; k <= 18 * 60; k += 10) { const a = sol(l, zero + k * 60_000).altura; if (a > alto) { alto = a; meioDia = zero + k * 60_000; } }
  const cruza = (a: number, b: number, sobe: boolean) => {
    while (b - a > 20_000) { const k = (a + b) / 2; if (sol(l, k).altura > -0.833 === sobe) b = k; else a = k; }
    return b;
  };
  return { nascer: cruza(meioDia - 12 * HORA, meioDia, true), por: cruza(meioDia, meioDia + 12 * HORA, false) };
}

/* ---------- Clima ---------- */

/** nuvens, chuva e nevoa de 0 a 1: quanto cada tempo muda o céu da cidade. */
export const TEMPOS = {
  limpo: { nome: 'Céu limpo', nuvens: 0, chuva: 0, nevoa: 0 },
  poucas: { nome: 'Poucas nuvens', nuvens: 0.2, chuva: 0, nevoa: 0 },
  parcial: { nome: 'Parcialmente nublado', nuvens: 0.45, chuva: 0, nevoa: 0 },
  nublado: { nome: 'Nublado', nuvens: 0.85, chuva: 0, nevoa: 0 },
  neblina: { nome: 'Neblina', nuvens: 0.6, chuva: 0, nevoa: 1 },
  garoa: { nome: 'Garoa', nuvens: 0.8, chuva: 0.3, nevoa: 0.15 },
  chuva: { nome: 'Chuva', nuvens: 0.95, chuva: 0.65, nevoa: 0.1 },
  chuvaForte: { nome: 'Chuva forte', nuvens: 1, chuva: 1, nevoa: 0.2 },
  temporal: { nome: 'Chuva com trovoadas', nuvens: 1, chuva: 0.9, nevoa: 0.15 },
} as const;
export type Tempo = keyof typeof TEMPOS;
/** Uma hora da previsão: temperatura em °C, umidade em %, vento em km/h. */
export type HoraClima = { em: number; tempo: Tempo; temp: number; umidade: number; vento: number };

/** Código do MET Norway (ex.: "lightrainshowersandthunder_day") → tempo da cidade. */
function tempoDe(codigo: string): Tempo {
  const c = codigo.replace(/_.*$/, '');
  if (c.includes('thunder')) return 'temporal';
  if (/rain|sleet|snow/.test(c)) return c.startsWith('heavy') ? 'chuvaForte' : c.startsWith('light') ? 'garoa' : 'chuva';
  return c === 'clearsky' ? 'limpo' : c === 'fair' ? 'poucas' : c === 'fog' ? 'neblina' : c === 'cloudy' ? 'nublado' : 'parcial';
}

type Copia = { local: string; lido: number; horas: HoraClima[] };
/** Última previsão do lugar guardada no aparelho (só a de um lugar por vez). */
export function climaGuardado(l: Local): Copia | null {
  try {
    const c = JSON.parse(localStorage.getItem(CHAVE) || 'null') as Copia | null;
    return c && c.local === l.id && Array.isArray(c.horas) && c.horas.every(h => h && h.tempo in TEMPOS && [h.em, h.temp, h.umidade, h.vento].every(Number.isFinite)) ? { local: l.id, lido: Number(c.lido) || 0, horas: c.horas } : null;
  } catch {
    return null;
  }
}
/** Lê a previsão e guarda no aparelho. */
export async function lerClima(l: Local): Promise<Copia> {
  const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${l.lat}&lon=${l.lon}`, { credentials: 'omit', referrerPolicy: 'strict-origin-when-cross-origin' });
  if (!r.ok) throw new Error('clima ' + r.status);
  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  const serie = ((await r.json())?.properties?.timeseries || []) as { time: string; data: any }[];
  const horas = serie.flatMap(({ time, data }): HoraClima[] => {
    const i = data?.instant?.details, codigo = data?.next_1_hours?.summary?.symbol_code, h = { em: Date.parse(time), temp: Number(i?.air_temperature), umidade: Number(i?.relative_humidity), vento: Number(i?.wind_speed) * 3.6 };
    return codigo && Object.values(h).every(Number.isFinite) ? [{ ...h, tempo: tempoDe(codigo) }] : [];
  });
  if (!horas.length) throw new Error('clima vazio');
  const c = { local: l.id, lido: Date.now(), horas };
  try { localStorage.setItem(CHAVE, JSON.stringify(c)); } catch { /* sem localStorage: vale só nesta visita */ }
  return c;
}
/** A hora da previsão que vale em `t` (null = a previsão guardada não cobre). */
export const climaEm = (horas: HoraClima[], t: number) => horas.find(h => h.em <= t && t < h.em + HORA) || null;

/* ---------- Céu da cidade ---------- */

/** O que o mundo desenha. `sol` aponta para o sol; x = leste, z = sul. `manha`: 1 = o sol está nascendo, 0 = se pondo. */
export type Ceu = { altura: number; manha: number; sol: [number, number, number]; nuvens: number; chuva: number; nevoa: number; raios: number; vento: number };

const FIXOS: Record<Exclude<Periodo, 'real'>, [altura: number, azimute: number]> = { dia: [48, 40], 'por-do-sol': [6, 326], noite: [-40, 180] };
/** Céu de agora: o do lugar ou, com o ambiente fixado pelo admin, aquele horário com céu aberto. */
export function ceuDe(l: Local, periodo: Periodo, t: number, clima: HoraClima | null): Ceu {
  const p = periodo === 'real' ? sol(l, t) : { altura: FIXOS[periodo][0], azimute: FIXOS[periodo][1] }, c = periodo === 'real' && clima, m = TEMPOS[c ? c.tempo : 'poucas'], a = p.altura * RAD, z = p.azimute * RAD;
  return {
    altura: p.altura, manha: p.azimute < 180 ? 1 : 0, sol: [Math.sin(z) * Math.cos(a), Math.sin(a), -Math.cos(z) * Math.cos(a)],
    nuvens: m.nuvens, chuva: m.chuva, nevoa: m.nevoa, raios: c && c.tempo === 'temporal' ? 1 : 0, vento: c ? Math.min(50, c.vento) : 8,
  };
}
