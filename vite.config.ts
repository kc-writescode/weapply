import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { applicationsApi } from './vite/applicationsPlugin.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), applicationsApi()],
})
