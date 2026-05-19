import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/Bus-booking-app/', // 👈 Just add this line! Put your exact GitHub repository name here.
})