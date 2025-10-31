import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    outDir: 'dist',
    ssr: true,
    minify: 'esbuild',
    target: 'node22',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        'handlers/index': resolve(__dirname, 'src/handlers/index.ts'),
        'o11y/instrumentation': resolve(__dirname, 'src/o11y/instrumentation.ts'),
      },
      output: {
        entryFileNames: '[name].js',
        format: 'cjs',
        preserveModules: false,
      },
      external: [
        '@prisma/client',
        '.prisma/client',
        'newrelic',
      ],
    },
  },
  resolve: {
    alias: {
      '@': '/src',
    },
  },
});
