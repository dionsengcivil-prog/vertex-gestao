import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        // A biblioteca do Supabase vai num arquivo próprio: o app fica menor e
        // o navegador guarda a biblioteca, que quase não muda, entre versões.
        codeSplitting: {
          groups: [{ name: 'supabase', test: /node_modules[\/]@supabase/ }],
        },
      },
    },
  },
})
