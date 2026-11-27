import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // `npm run dev` doesn't run /api/*, so forward it to your deployed site
    proxy: {
      '/api': {
        target: 'https://keep-coding.vercel.app',
        changeOrigin: true,
      },
    },
  },
})
