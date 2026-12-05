/**
 * Código do celular (2FA) no padrão TOTP (RFC 6238): 6 dígitos, troca a cada 30 s.
 * Funciona com Google Authenticator, Microsoft Authenticator, Authy, 1Password…
 * O segredo fica na variável ADMIN_TOTP_SECRET (base32); nada dele é gravado no banco.
 */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { env } from './env';
import { kv } from './kv';

const ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function paraBase32(buf: Buffer): string {
  let bits = 0, valor = 0, saida = '';
  for (const b of buf) {
    valor = (valor << 8) | b;
    bits += 8;
    while (bits >= 5) {
      saida += ALFABETO[(valor >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) saida += ALFABETO[(valor << (5 - bits)) & 31];
  return saida;
}

export function deBase32(texto: string): Buffer | null {
  const limpo = texto.toUpperCase().replace(/[\s=-]/g, '');
  if (!limpo || /[^A-Z2-7]/.test(limpo)) return null;
  let bits = 0, valor = 0;
  const bytes: number[] = [];
  for (const c of limpo) {
    valor = (valor << 5) | ALFABETO.indexOf(c);
    bits += 5;
    if (bits >= 8) {
      bytes.push((valor >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export const gerarSegredo = () => paraBase32(randomBytes(20));

function codigoDoPasso(chave: Buffer, passo: number): string {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(passo));
  const h = createHmac('sha1', chave).update(msg).digest();
  const o = h[h.length - 1] & 15;
  const n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1_000_000).padStart(6, '0');
}

/** Confere o código aceitando 1 passo (30 s) para trás e para frente, caso o relógio do celular esteja fora. Devolve o passo aceito. */
export function passoValido(segredo: string, codigo: string, agora = Date.now()): number | null {
  const chave = deBase32(segredo);
  if (!chave || !/^\d{6}$/.test(codigo)) return null;
  const atual = Math.floor(agora / 30000);
  for (const p of [atual, atual - 1, atual + 1]) {
    const esperado = Buffer.from(codigoDoPasso(chave, p));
    if (timingSafeEqual(esperado, Buffer.from(codigo))) return p;
  }
  return null;
}

export const segredoAtivo = (): string | null => {
  const s = env('ADMIN_TOTP_SECRET');
  return s && deBase32(s) && deBase32(s)!.length >= 10 ? s.replace(/[\s=-]/g, '').toUpperCase() : null;
};
export const doisFatoresAtivo = () => !!segredoAtivo();

/** Aceita o código uma única vez: um código espiado/copiado não vale de novo dentro da janela. */
export async function conferirCodigoLogin(codigo: string): Promise<boolean> {
  const s = segredoAtivo();
  if (!s) return true;
  const limpo = String(codigo ?? '').replace(/\s/g, '');
  const passo = passoValido(s, limpo);
  if (passo === null) return false;
  const uso = await kv.incr(`gamu:totp:${passo}`, 120);
  return uso === 1;
}

export const urlOtpauth = (segredo: string) =>
  `otpauth://totp/${encodeURIComponent('GAMU Modas:Painel')}?secret=${segredo}&issuer=${encodeURIComponent('GAMU Modas')}&algorithm=SHA1&digits=6&period=30`;
