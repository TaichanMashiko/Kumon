import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    open: false,
  },
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const norm = id.replace(/\\/g, '/');
          if (norm.includes('node_modules')) {
            if (
              norm.includes('/react/') ||
              norm.includes('/react-dom/') ||
              norm.includes('/scheduler/')
            ) {
              return 'vendor-react';
            }
            if (norm.includes('/firebase/') || norm.includes('/@firebase/')) {
              return 'vendor-firebase';
            }
            if (norm.includes('/katex/')) {
              return 'vendor-katex';
            }
            if (norm.includes('/lucide-react/')) {
              return 'vendor-icons';
            }
            return undefined;
          }
          // 巨大な静的カリキュラム問題バンクを独立チャンクへ分離（UI更新時のブラウザキャッシュを有効活用）
          if (
            norm.includes('/src/lib/primeWorkbookSteps') ||
            norm.includes('/src/lib/succeedWorkbookSteps') ||
            norm.includes('/src/lib/microSteps') ||
            norm.includes('/src/lib/highSchoolSteps') ||
            norm.includes('/src/lib/juniorHighSteps') ||
            norm.includes('/src/lib/elementarySteps')
          ) {
            return 'curriculum-data';
          }
          return undefined;
        },
      },
    },
  },
});
