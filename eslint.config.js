import eslint from '@eslint/js';
import tseslint from '@typescript-eslint/eslint-plugin';
import typescript from '@typescript-eslint/parser';
import importPlugin from 'eslint-plugin-import';

export default [
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    languageOptions: {
      parser: typescript,
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
    plugins: {
      '@typescript-eslint': tseslint,
      'import': importPlugin,
    },
    rules: {
      'import/extensions': [
        'error',
        'ignorePackages',
        {
          'ts': 'never',
          'tsx': 'never',
          'js': 'never',
          'jsx': 'never'
        }
      ],
      'import/no-unresolved': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        {
          'prefer': 'type-imports'
        }
      ]
    },
    settings: {
      'import/resolver': {
        'typescript': {},
        'node': {
          'extensions': ['.js', '.jsx', '.ts', '.tsx']
        }
      }
    }
  }
];
