import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-static';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => ({
  plugins: [tailwindcss(), sveltekit({ adapter: adapter({ fallback: 'index.html' }) })],
  server: {
    // Same origin for the browser, so the login cookie works on localhost.
    // For an API elsewhere: API_URL=https://api.example.com in .env.local
    proxy: { '/api': { target: loadEnv(mode, '.', '').API_URL || 'http://localhost:3003', changeOrigin: true } },
  },
}));
