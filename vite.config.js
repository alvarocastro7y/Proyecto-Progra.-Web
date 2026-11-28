// vite.config.js
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const shouldMinify = env.VITE_MINIFY === 'true'
  const minSuffix = shouldMinify ? '.min' : ''

  return {
    base: '/dist/',
    publicDir: false,
    plugins: [
      react()
    ],
    build: {
      emptyOutDir: false,
      outDir: 'public/dist',
      minify: shouldMinify,
      rollupOptions: {
        input: {
          // Visitante: landing, locales y cartas en modo lectura, login, registro,
          // recuperar contraseña y páginas de error (403/404)
          'web': resolve(__dirname, 'src/entries/web/web.jsx'),
          // Comensal: catálogo, carrito, pedidos, calificaciones y mi cuenta
          'comensal': resolve(__dirname, 'src/entries/comensal/comensal.jsx'),
          // Local: perfil, carta, bandeja de atención y resumen del día
          'local': resolve(__dirname, 'src/entries/local/local.jsx'),
          // Administrador: cuentas, métricas y rankings de todos los locales
          'admin': resolve(__dirname, 'src/entries/admin/admin.jsx'),
        },
        output: {
          entryFileNames: `js/[name]${minSuffix}.js`,
          chunkFileNames: `js/[name]${minSuffix}.js`,
          assetFileNames: (assetInfo) => {
            if (assetInfo.name && assetInfo.name.endsWith('.css')) {
              return `css/[name]${minSuffix}[extname]`;
            }
            return `assets/[name]-[hash][extname]`;
          },
        },
      },
    },
    server: {
      port: 3000,
      proxy: {
        '/api': 'http://localhost:4000',
        '/healthz': 'http://localhost:4000'
      }
    }
  }
})