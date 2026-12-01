import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['dist/**', 'dist-studio/**', 'legacy/**', 'src/generated/**', 'node_modules/**'],
  },
  ...tseslint.configs.recommended,
);
