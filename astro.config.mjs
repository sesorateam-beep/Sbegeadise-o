import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
export default defineConfig({
  output: 'static',
  integrations: [react()],
  publicDir: './.astro-public',
  compressHTML: false,
  build: { format: 'directory' },
  devToolbar: { enabled: false },
});
