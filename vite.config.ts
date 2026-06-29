import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react-swc'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')

  // Where the .NET 8 Web API is running. Override with VITE_API_TARGET in a
  // `.env.local` file if your backend listens on a different host/port.
  const apiTarget = env.VITE_API_TARGET ?? 'http://localhost:5000'

  return {
    plugins: [react(), tailwindcss()],
    server: {
      // Bind to all interfaces so the devcontainer's port forwarding (IPv4)
      // can reach the server — Vite's default binds IPv6 loopback only.
      host: true,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          secure: false,
        },
        // SignalR hub. `ws: true` is required so the WebSocket transport can be
        // proxied through to the backend during local development.
        '/hubs': {
          target: apiTarget,
          changeOrigin: true,
          secure: false,
          ws: true,
        },
      },
    },
  }
})
