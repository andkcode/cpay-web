import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import vue from 'eslint-plugin-vue'
import nuxt from 'eslint-plugin-nuxt'
import prettier from 'eslint-plugin-prettier'

export default [
  // JS base rules
  js.configs.recommended,

  // TypeScript
  ...tseslint.configs.recommended,

  // Vue 3
  ...vue.configs['flat/recommended'],

  // Nuxt 3 (optional safeguard if Nuxt plugin supports flat config)
  ...(nuxt.configs?.['flat/recommended']
    ? [nuxt.configs['flat/recommended']]
    : []),

  // Prettier
  {
    plugins: { prettier },
    rules: {
      'prettier/prettier': 'error',
      'vue/multi-word-component-names': 'off',
    },
  },
]
