import process from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Build sur Netlify sans l'URL du back : le site appellerait http://localhost:8080 (l'ordinateur du visiteur).
  // On fait échouer le build : Netlify garde alors la version en ligne précédente.
  const env = loadEnv(mode, process.cwd(), '')
  if (process.env.NETLIFY === 'true' && !env.VITE_API_URL) {
    throw new Error("VITE_API_URL manquante : ajoutez l'URL du back (Render) dans Netlify > Site configuration > Environment variables.")
  }
  return {
    plugins: [react(),
      tailwindcss(),
    ],
  }
})
