/** Upload de fotos: valida o arquivo de verdade (assinatura), renomeia e guarda no Blob (produção) ou em public/uploads (dev). */
import { randomBytes } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { ErroValidacao } from './catalogo';
import { emProducao, env } from './env';

export const MAX_BYTES = 4 * 1024 * 1024;

function tipoPelaAssinatura(b: Buffer): { ext: string; mime: string } | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: 'png', mime: 'image/png' };
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return { ext: 'webp', mime: 'image/webp' };
  return null;
}

export async function guardarFoto(arquivo: File): Promise<string> {
  if (arquivo.size > MAX_BYTES) throw new ErroValidacao('Foto muito grande (máx. 4 MB).');
  const bytes = Buffer.from(await arquivo.arrayBuffer());
  const tipo = tipoPelaAssinatura(bytes);
  if (!tipo) throw new ErroValidacao('Use fotos JPG, PNG ou WebP.');
  const nome = `${Date.now().toString(36)}-${randomBytes(6).toString('hex')}.${tipo.ext}`;

  if (env('BLOB_READ_WRITE_TOKEN')) {
    const { put } = await import('@vercel/blob');
    const r = await put(`produtos/${nome}`, bytes, { access: 'public', contentType: tipo.mime, addRandomSuffix: false });
    return r.url;
  }
  if (emProducao) throw new ErroValidacao('Armazenamento de fotos não configurado (Vercel Blob).');
  const pasta = path.join(process.cwd(), 'public', 'uploads');
  await fs.mkdir(pasta, { recursive: true });
  await fs.writeFile(path.join(pasta, nome), bytes);
  return `/uploads/${nome}`;
}

const MAX_VIDEO_BYTES = 150 * 1024 * 1024;

/** Vídeo mp4/webm pela assinatura. Em produção o envio vai direto ao Blob (ver upload-token); aqui só dev. */
export async function guardarVideoLocal(arquivo: File): Promise<string> {
  if (emProducao) throw new ErroValidacao('Envie o vídeo pelo painel (envio direto).');
  if (arquivo.size > MAX_VIDEO_BYTES) throw new ErroValidacao('Vídeo muito grande (máx. 150 MB).');
  const bytes = Buffer.from(await arquivo.arrayBuffer());
  const ext = bytes.subarray(4, 8).toString() === 'ftyp' ? 'mp4' : bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])) ? 'webm' : null;
  if (!ext) throw new ErroValidacao('Use vídeos MP4 ou WebM.');
  const nome = `${Date.now().toString(36)}-${randomBytes(6).toString('hex')}.${ext}`;
  const pasta = path.join(process.cwd(), 'public', 'uploads');
  await fs.mkdir(pasta, { recursive: true });
  await fs.writeFile(path.join(pasta, nome), bytes);
  return `/uploads/${nome}`;
}

/** Apaga a foto quando ela sai de todos os produtos (melhor esforço). */
export async function apagarFoto(url: string) {
  try {
    if (url.startsWith('https://') && env('BLOB_READ_WRITE_TOKEN')) {
      const { del } = await import('@vercel/blob');
      await del(url);
    } else if (url.startsWith('/uploads/')) {
      await fs.unlink(path.join(process.cwd(), 'public', 'uploads', path.basename(url)));
    }
  } catch {}
}
