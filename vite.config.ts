import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function supabasePreconnectPlugin(rawSupabaseUrl?: string): Plugin {
  const match = rawSupabaseUrl?.trim().match(/^(https?:\/\/[^/?#]+)/i);
  const origin = match ? match[1] : '';

  return {
    name: 'supabase-preconnect',
    transformIndexHtml(html) {
      if (!origin) return html;
      return {
        html,
        tags: [
          {
            tag: 'link',
            attrs: { rel: 'preconnect', href: origin, crossorigin: '' },
            injectTo: 'head-prepend',
          },
          {
            tag: 'link',
            attrs: { rel: 'dns-prefetch', href: origin },
            injectTo: 'head-prepend',
          },
        ],
      };
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_');

  return {
    base: '/',
    plugins: [react(), tailwindcss(), supabasePreconnectPlugin(env.VITE_SUPABASE_URL)],
    // @jsquash/avif ships its own WASM; let Vite serve it as-is instead of pre-bundling.
    optimizeDeps: {
      exclude: ['@jsquash/avif'],
    },
    worker: {
      format: 'es',
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            'react-vendor': ['react', 'react-dom', 'react-router-dom'],
            three: ['three'],
            supabase: ['@supabase/supabase-js'],
          },
        },
      },
    },
    server: {
      port: 5173,
      strictPort: false,
    },
  };
});
