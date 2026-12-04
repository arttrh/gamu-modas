import { configPadrao, ENDERECO_EXEMPLO, lojaFixa } from '../data/store';
import { env } from './env';
import { kv } from './kv';
import type { ConfigLoja } from './tipos';

const CHAVE = 'gamu:config';
let cache: { v: ConfigLoja; ate: number } | null = null;

export function limparConfig(c: Partial<ConfigLoja>): ConfigLoja {
  const txt = (v: unknown, max: number, padrao: string) => (typeof v === 'string' ? v.trim().slice(0, max) : padrao);
  const zap = typeof c.whatsapp === 'string' ? c.whatsapp.replace(/\D/g, '') : configPadrao.whatsapp;
  return {
    whatsapp: /^\d{12,13}$/.test(zap) ? zap : configPadrao.whatsapp,
    instagram: txt(c.instagram, 40, configPadrao.instagram).replace(/^@/, '').replace(/[^\w.]/g, ''),
    endereco: txt(c.endereco, 120, configPadrao.endereco),
    horario: txt(c.horario, 80, configPadrao.horario),
    faixa: txt(c.faixa, 90, configPadrao.faixa),
  };
}

export async function getConfig(): Promise<ConfigLoja> {
  if (cache && cache.ate > Date.now()) return cache.v;
  let salvo: Partial<ConfigLoja> = {};
  try {
    salvo = JSON.parse((await kv.get(CHAVE)) ?? '{}');
  } catch {}
  const doEnv = env('WHATSAPP_NUMERO');
  const v = limparConfig({ ...configPadrao, ...(doEnv ? { whatsapp: doEnv } : {}), ...salvo });
  cache = { v, ate: Date.now() + 10_000 };
  return v;
}

export async function salvarConfig(c: Partial<ConfigLoja>) {
  const v = limparConfig(c);
  await kv.set(CHAVE, JSON.stringify(v));
  cache = null;
  return v;
}

/** Tudo que as páginas precisam da loja, já com links prontos. */
export async function getLoja() {
  const c = await getConfig();
  return {
    ...lojaFixa,
    ...c,
    /** false enquanto o endereço ainda é o de exemplo: aí o site não mostra mapa nem rota */
    enderecoDefinido: !!c.endereco && c.endereco !== ENDERECO_EXEMPLO,
    linkInstagram: `https://instagram.com/${c.instagram}`,
    linkWhatsapp: (mensagem?: string) =>
      `https://wa.me/${c.whatsapp}${mensagem ? `?text=${encodeURIComponent(mensagem)}` : ''}`,
  };
}
