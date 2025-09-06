/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './components/**/*.{vue,js,ts}',
    './layouts/**/*.{vue,js,ts}',
    './pages/**/*.{vue,js,ts}',
    './plugins/**/*.{vue,js,ts}',
    './app.vue',
  ],
  theme: {
    extend: {
      colors: {
        'ui-background': 'var(--ui-background)',
        'ui-card-bg': 'var(--ui-card-bg)',
        'ui-accent': 'var(--ui-accent)',
        'ui-accent-hover': 'var(--ui-accent-hover)',
        'ui-text-primary': 'var(--ui-text-primary)',
        'ui-text-secondary': 'var(--ui-text-secondary)',
      },
      borderRadius: {
        ui: 'var(--ui-radius)',
      },
      maxWidth: {
        container: 'var(--ui-container)',
      },
    },
  },
  plugins: [],
}
