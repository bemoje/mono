import repoConfig from '../eslint.config.mjs'

// The rules of the repo, for every project in this folder: ESLint takes the config file nearest to a file, so this one
// and not the one in the repo root. Nothing is copied: a change to the repo's config applies here at once.
export default [
  ...repoConfig,
  {
    files: ['**/*.ts'],
    languageOptions: {
      // The types come from the tsconfig.json of the project the file is in, not from the one in the repo root
      parserOptions: { project: true, tsconfigRootDir: import.meta.dirname },
    },
  },
]
