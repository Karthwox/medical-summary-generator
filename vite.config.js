import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Content Security Policy for the production build: scripts only from this
// site, with WebAssembly compilation enabled for local OCR, and network calls
// only to this site and the Groq API. (Dev mode needs inline
// scripts for hot reload, so the policy is added at build time only.)
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "worker-src 'self' blob:",
  "connect-src 'self' https://api.groq.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'"
].join('; ')

const cspPlugin = {
  name: 'inject-csp',
  apply: 'build',
  transformIndexHtml: (html) =>
    html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />\n    <meta name="referrer" content="no-referrer" />`)
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), cspPlugin],
})
