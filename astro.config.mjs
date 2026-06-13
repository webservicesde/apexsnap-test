// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';
import vercel from '@astrojs/vercel';

export default defineConfig({
  output: 'static',
  adapter: vercel(),
  devToolbar: {
    enabled: false
  },

  vite: {
    plugins: [tailwindcss()],
    resolve: {
      dedupe: ['react', 'react-dom']
    },
    optimizeDeps: {
      exclude: [
        'firebase/app',
        'firebase/auth',
        'firebase/firestore',
        'firebase/storage',
        'firebase/analytics',
        'lucide-react',
        'clsx',
        'tailwind-merge',
        'gsap',
        'gsap/ScrollTrigger',
        'lenis'
      ]
    }
  },

  integrations: [react()]
});