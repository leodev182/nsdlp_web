import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Al compilar, las dependencias van empaquetadas: sanitize-html (CommonJS) carga otras que son solo
// ESM y el servidor de Vercel no permite esa mezcla. En desarrollo no hace falta.
const bundleDependencies = {
  name: 'bundle-dependencies',
  apply: 'build',
  config: () => ({ ssr: { noExternal: true } }),
};

export default defineConfig({
  output: 'server',
  adapter: vercel(),
  site: 'https://parroquia.com',
  vite: {
    plugins: [bundleDependencies],
    resolve: {
      alias: { '@': path.resolve(__dirname, 'src') },
    },
  },
});
