import { defineConfig } from 'vite'

export default defineConfig({
  // ... your existing plugins/settings
  server: {
    allowedHosts: ['.ngrok-free.dev']
  }
})