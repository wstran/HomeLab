import { defineConfig } from "vite"
import react from "@vitejs/plugin-react-swc"
import { nodePolyfills } from "vite-plugin-node-polyfills"
import path from "path";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), nodePolyfills()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      'vm-browserify': path.resolve(__dirname, './empty.js'),
    },
  },
  optimizeDeps: {
    exclude: ['vm-browserify'],
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          ton: ['@ton/core', '@ton/crypto', '@ton/ton', '@tonconnect/sdk'],
        },
      },
      external: ['vm-browserify'],
      onwarn(warning, warn) {
        if (warning.code === "MODULE_LEVEL_DIRECTIVE" || warning.code === 'EVAL') {
          return;
        }
        warn(warning);
      },
    },
  },
  server: {
    port: 3000,
    host: true,
    allowedHosts: ['miniapp.ronus.io']
  },
})