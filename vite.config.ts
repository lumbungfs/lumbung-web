import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-static';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, '.', '');
  // Vercel and Cloudflare only host the website, so without this address nobody could log in.
  const hosted = env.VERCEL || env.WORKERS_CI || env.CF_PAGES;
  if (command === 'build' && hosted && !env.VITE_API_URL?.startsWith('https://')) {
    throw new Error('Set VITE_API_URL to the address of your API, like https://api-storage.example.com');
  }
  return {
    plugins: [tailwindcss(), sveltekit({ adapter: adapter({ fallback: 'index.html' }) })],
    server: {
      // Same origin for the browser, so the login cookie works on localhost.
      // For an API elsewhere: API_URL=https://api.example.com in .env.local
      proxy: { '/api': { target: env.API_URL || 'http://localhost:3003', changeOrigin: true } },
    },
  };
});
