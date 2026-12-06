import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// VITE_BASE lets GitHub Pages build under /banking-ui-react/ while
// Vercel/local builds keep serving from the root.
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE || '/',
})
