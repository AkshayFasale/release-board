// ESLint configuration (flat config format, ESLint 9).
// Lint = automatic code review for common mistakes. The pipeline fails if any rule marked 'error' is broken.
module.exports = [
  {
    ignores: ['node_modules/**', 'reports/**', '.npm-cache/**'],
  },
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'commonjs',
      globals: {
        require: 'readonly',
        module: 'writable',
        process: 'readonly',
        console: 'readonly',
        __dirname: 'readonly',
        URL: 'readonly',
        fetch: 'readonly',
      },
    },
    rules: {
      'no-unused-vars': 'error',   // dead code
      'no-undef': 'error',         // typos in variable names
      'eqeqeq': 'error',           // == vs === bugs
      'no-var': 'error',
      'prefer-const': 'error',
      'no-eval': 'error',          // eval() is a security risk
      'no-console': 'off',         // a server is allowed to log
    },
  },
];
