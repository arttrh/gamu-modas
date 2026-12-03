/** Leitura de variáveis de ambiente (funciona no dev e na Vercel). */
export function env(nome: string): string | undefined {
  const v = process.env[nome] ?? (import.meta.env as Record<string, string | undefined>)[nome];
  return v && v.trim() ? v.trim() : undefined;
}

export const emProducao = import.meta.env.PROD;
