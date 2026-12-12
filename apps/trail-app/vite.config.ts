import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Prototype-only app. Do NOT tip-deploy to darboha.vercel.app (marketing).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    strictPort: false,
  },
  preview: {
    port: 4174,
  },
})
