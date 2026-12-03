import { defineRepoConfig } from '@bemoje/monorepo/defineRepoConfig'

export default defineRepoConfig({
  configFiles: {
    root: {
      yarn: ['.yarnrc.yml', '.env.yarn'],
      git: ['.gitattributes'],
      typescript: ['tsconfig.json', 'tsconfig.paths.json', 'tsconfig.configs.json'],
      eslint: ['eslint.config.ts'],
      prettier: ['prettier.config.ts'],
      editorconfig: ['.editorconfig'],
      vitest: ['vitest.config.ts'],
      knip: ['knip.config.ts'],
      tsup: ['tsup.config.base.mjs'],
      changesets: ['.changeset/config.json'],
      husky: ['.husky/pre-commit'],
      vscode: ['.vscode/settings.json', '.vscode/extensions.json', '.vscode/tasks.json'],
      claude: ['.claude/settings.json', '.claude/settings.local.json'],
    },
    workspace: {
      package: ['package.json'],
      typescript: ['tsconfig.json'],
      tsup: ['tsup.config.mjs'],
    },
  },
  ignoreFiles: {
    git: '.gitignore',
    prettier: '.prettierignore',
  },
  semanticExtnamePrefixes: {
    d: 'declarations',
    test: 'vitest test suite',
    spec: 'vitest test suite, the same as `.test.`',
    examples: 'contains working and tested example usage code. Included in git, but ignored by most repo tools',
    benchmark: 'benchmark files, included in git, but ignored by most repo tools.',
    config:
      'configuration of a tool or of the repo; not every config file is named this way (tsconfig.json, package.json)',
    temp: 'files that can be deleted at any time with no harm; ignored by git',
  },
  tools: {
    eslint: {
      files: ['**/*.{ts,tsx,mts,cts,js,cjs,mjs}'],
      ignoredBy: ['git', 'prettier'],
      // It lints with types
      configuredBy: ['eslint', 'typescript'],
      // The rules of the repo's own plugin are loaded from their source
      dependsOn: ['libs/eslint/src/**/*.ts'],
    },
    prettier: {
      files: [
        '**/*.{ts,tsx,mts,cts,js,cjs,mjs,jsx,json,jsonc,json5,md,mdx,yml,yaml,css,scss,less,html,graphql,vue}',
      ],
      ignoredBy: ['git', 'prettier'],
      configuredBy: ['prettier', 'editorconfig'],
    },
    knip: {
      files: ['**/*.{ts,tsx,mts,cts,js,cjs,mjs}', '**/package.json'],
      ignoredBy: ['git'],
      configuredBy: ['knip', 'typescript', 'vitest'],
    },
    typescript: {
      projects: ['tsconfig.json', 'tsconfig.configs.json'],
      configuredBy: ['typescript'],
    },
    vitest: {
      configuredBy: ['vitest', 'typescript'],
      tests: {
        include: ['{libs,apps}/*/{src,examples}/**/*.{test,spec}.ts'],
        exclude: ['apps/playground'],
      },
      coverage: {
        include: ['{libs,apps}/*/src/**/*.ts'],
        exclude: ['{libs,apps}/*/{src,examples}/**/*{temp,benchmark}*.ts', 'apps/**'],
      },
    },
  },
  devkit: {
    templates: {
      files: {
        tsup: [
          "import base from '../../tsup.config.base.mjs'",
          "import { defineConfig } from 'tsup'",
          '',
          "// @type {import('tsup').defineConfig}",
          'export default defineConfig({ ...base })',
          '',
        ],
      },
    },
  },
})
