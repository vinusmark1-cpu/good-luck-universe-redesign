import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (
            id.includes('/react/') ||
            id.includes('/react-dom/') ||
            id.includes('/scheduler/') ||
            id.includes('/react-router') ||
            id.includes('/zustand/')
          ) {
            return 'vendor';
          }
          if (
            id.includes('/lucide-react/') ||
            id.includes('/sonner/') ||
            id.includes('/cmdk/') ||
            id.includes('/vaul/')
          ) {
            return 'ui';
          }
          if (id.includes('/canvas-confetti/')) {
            return 'effects';
          }
          return undefined;
        },
      },
    },
  },
});
