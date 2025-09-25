/** @type {import('tailwindcss').Config} */
module.exports = {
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
      keyframes: {
        success: {
          '0%': { transform: 'scale(0)', opacity: '0' },
          '50%': { transform: 'scale(1.2)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      animation: {
        success: 'success 0.6s ease-out forwards',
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
