import { defineConfig } from 'vitest/config'
import Vue from '@vitejs/plugin-vue'
import path from 'path'
import { fileURLToPath } from 'url'

export default defineConfig({
    plugins: [Vue()],
    test: {
        globals: true,
        environment: "happy-dom"
    },
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './'),
            '#app': fileURLToPath(new URL('./node_modules/nuxt/dist/app', import.meta.url))
        }
    }
})