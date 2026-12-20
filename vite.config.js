import { defineConfig } from 'vite'

export default defineConfig({
  base: '/inhabitats/',
  build: {
    rolldownOptions: {
      input: ['index.html', 'guide/index.html'],
    },
  },
})
