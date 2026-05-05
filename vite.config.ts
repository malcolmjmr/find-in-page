import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { crx, defineManifest } from '@crxjs/vite-plugin'

const manifest = defineManifest({
  manifest_version: 3,
  name: 'Peruse',
  version: '0.1.0',
  description:
    'Read and listen to the web: map long pages, find on page, optional AI, and text-to-speech with a listen queue (sync coming later).',
  content_security_policy: {
    extension_pages:
      "script-src 'self'; object-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com;",
  },
  action: {
    default_popup: 'popup.html',
    default_title: 'Peruse',
  },
  side_panel: {
    default_path: 'sidepanel.html',
  },
  background: {
    service_worker: 'src/background/service-worker.ts',
    type: 'module',
  },
  permissions: ['activeTab', 'storage', 'sidePanel'],
  host_permissions: ['https://*/*', 'http://localhost/*', 'http://127.0.0.1/*'],
  content_scripts: [
    {
      matches: ['<all_urls>'],
      js: ['src/content/content-script.ts'],
      css: ['src/content/highlight.css'],
      run_at: 'document_idle',
    },
  ],
  commands: {
    'focus-search': {
      suggested_key: { default: 'Alt+Shift+F' },
      description: 'Focus Peruse search field',
    },
    'find-next': {
      suggested_key: { default: 'Alt+Shift+N' },
      description: 'Peruse: find next match',
    },
    'find-prev': {
      suggested_key: { default: 'Alt+Shift+P' },
      description: 'Peruse: find previous match',
    },
  },
})

export default defineConfig({
  plugins: [svelte(), crx({ manifest })],
})
