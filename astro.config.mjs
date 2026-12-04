// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  // Endereço público (usado na prévia de links do WhatsApp/Instagram). Troque ao ter domínio próprio.
  site: 'https://gamu-modas.vercel.app',
  // Páginas renderizadas no servidor: catálogo, estoque e pedidos vêm do banco e o admin precisa de sessão.
  output: 'server',
  adapter: vercel(),
  // React só onde há interação (ilhas) ou no painel; o resto continua HTML puro.
  integrations: [react()],
  // Páginas carregadas antes do clique (ao tocar/passar o mouse ou quando o link aparece na tela)
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  security: { checkOrigin: true },
  vite: {
    plugins: [tailwindcss()]
  }
});
