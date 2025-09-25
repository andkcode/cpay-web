export default {
  trailingComma: 'es5',
  singleQuote: true,
  semi: false,
  tabWidth: 2,
  printWidth: 80,
  bracketSpacing: true,
  arrowParens: 'always',
  endOfLine: 'lf',
  jsxBracketSameLine: false, // deprecated but kept if you still want
  insertPragma: false,
  overrides: [
    {
      files: ['*.md'],
      options: {
        printWidth: 80,
      },
    },
  ],
}
