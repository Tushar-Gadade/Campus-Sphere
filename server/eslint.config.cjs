// eslint.config.cjs — CommonJS format needed because server is "type":"commonjs"
const js = require('@eslint/js')
const globals = require('globals')
const prettierConfig = require('eslint-config-prettier')

module.exports = [
  { ignores: ['node_modules', 'dist', 'prisma/migrations'] },
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: { ...globals.node },
      sourceType: 'commonjs',
    },
    rules: {
      ...js.configs.recommended.rules,
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      'no-console': ['warn', { allow: ['warn', 'error', 'log'] }],
    },
  },
  prettierConfig,
]
