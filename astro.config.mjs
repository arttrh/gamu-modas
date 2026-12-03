// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  // Endereço público (usado na prévia de links do WhatsApp/Instagram). Troque ao ter domínio próprio.
  site: 'https://gamu-modas.vercel.app',
  // Páginas renderizadas no servidor: catálogo, estoque e pedidos vêm do banco e o admin precisa de sessão.
  output: 'server',
  adapter: vercel(),
  security: { checkOrigin: true },
  vite: {
    plugins: [tailwindcss()]
  }
});
