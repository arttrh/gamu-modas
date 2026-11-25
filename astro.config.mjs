// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  // Endereço público (usado na prévia de links do WhatsApp/Instagram). Troque ao ter domínio próprio.
  site: 'https://gamu-modas.vercel.app',
  vite: {
    plugins: [tailwindcss()]
  }
});
