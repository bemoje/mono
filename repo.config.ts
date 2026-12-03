import { defineRepoConfig } from '@bemoje/monorepo/defineRepoConfig'

export default defineRepoConfig({
  configFiles: {
    root: {
      yarn: ['.yarnrc.yml', '.env.yarn'],
      git: ['.gitattributes', '.gitignore'],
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
  semanticExtnamePrefixes: {
    d: 'declarations',
    test: 'vitest test suite',
    spec: 'vitest test suite, the same as `.test.`',
    example: 'a file of working, tested example usage. Included in git, but ignored by most repo tools',
    benchmark: 'benchmark files, included in git, but ignored by most repo tools.',
    config:
      'configuration of a tool or of the repo; not every config file is named this way (tsconfig.json, package.json)',
    temp: 'files that can be deleted at any time with no harm; ignored by git',
  },
  tools: {
    eslint: {
      files: ['**/*.{ts,tsx,mts,cts,js,cjs,mjs}'],
      ignoredBy: ['.gitignore'],
      // It lints with types
      configuredBy: ['eslint', 'typescript'],
    },
    prettier: {
      files: [
        '**/*.{ts,tsx,mts,cts,js,cjs,mjs,jsx,json,jsonc,json5,md,mdx,yml,yaml,css,scss,less,html,graphql,vue}',
      ],
      ignoredBy: ['.gitignore'],
      configuredBy: ['prettier', 'editorconfig'],
    },
    knip: {
      files: ['**/*.{ts,tsx,mts,cts,js,cjs,mjs}', '**/package.json'],
      ignoredBy: ['.gitignore'],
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
