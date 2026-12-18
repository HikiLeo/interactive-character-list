import { defineConfig } from 'vite';
import { catalog } from './scripts/catalog.mts';
export default defineConfig({
  plugins: [
    {
      name: 'cards',
      configureServer(server) {
        server.middlewares.use(catalog);
      },
      configurePreviewServer(server) {
        server.middlewares.use(catalog);
      },
    },
  ],
});
