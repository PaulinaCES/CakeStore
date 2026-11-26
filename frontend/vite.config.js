import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Configuracion de Vite para CakeStore.
 *
 * En desarrollo las rutas relativas pueden usar el proxy hacia Express
 * (puerto 4000); VITE_API_URL permite configurar la URL del backend.
 */
export default defineConfig(({ mode }) => {
  const variables = loadEnv(mode, process.cwd(), '');
  const backend = variables.VITE_BACKEND_URL || variables.VITE_API_URL || 'http://localhost:4000';

  return {
    plugins: [react()],
    server: {
      port: 5173,
      strictPort: false,
      proxy: {
        '/api': {
          target: backend,
          changeOrigin: true,
        },
        '/uploads': {
          target: backend,
          changeOrigin: true,
        },
        '/media': {
          target: backend,
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      assetsInlineLimit: 4096,
    },
  };
});
