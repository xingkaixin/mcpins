import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';

export default defineConfig({
  outDir: 'dist',
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'mcpins',
    description: 'Bookmarks for MCP Inspector connection profiles.',
    permissions: ['storage', 'sidePanel'],
    host_permissions: ['http://localhost:6274/*'],
    action: {
      default_title: 'mcpins',
      default_icon: {
        16: '/icon-16.png',
        32: '/icon-32.png',
        48: '/icon-48.png',
        128: '/icon-128.png'
      }
    },
    icons: {
      16: '/icon-16.png',
      32: '/icon-32.png',
      48: '/icon-48.png',
      128: '/icon-128.png'
    }
  },
  vite: () => ({
    plugins: [tailwindcss()]
  })
});
