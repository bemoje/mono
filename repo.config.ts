import { JS_EXTENSIONS } from '@bemoje/monorepo/JS_EXTENSIONS'
import { TS_EXTENSIONS } from '@bemoje/monorepo/TS_EXTENSIONS'
import { braceOfExtnames } from '@bemoje/monorepo/braceOfExtnames'
import { defineRepoConfig } from '@bemoje/monorepo/defineRepoConfig'

const TS = braceOfExtnames(TS_EXTENSIONS)

export default defineRepoConfig({
  tags: {
    // what a file is
    ts: `**/*.${TS}`,
    js: `**/*.${braceOfExtnames(JS_EXTENSIONS)}`,
    code: { any: ['ts', 'js'] },
    declaration: { files: '**/*.d.{ts,mts,cts}', what: 'declarations' },
    test: { files: '**/*.{test,spec}.ts', what: 'vitest test suite (`.test.` or `.spec.`)' },
    example: {
      files: ['**/*.example.*', '<workspace>/examples/**'],
      what: 'working, tested example usage: an example file anywhere, and the examples folder of a workspace',
    },
    benchmark: { files: '**/*.benchmark.*', what: 'benchmark files' },
    temp: { files: '**/*.temp.*', what: 'can be deleted at any time with no harm; never in git' },
    internal: {
      files: ['<lib>/src/*/**', '!<lib>/src/types/*'],
      what: 'internal to a lib: in a folder of its src/ other than types/, so no export of it',
    },
    engine: {
      files: [
        'libs/node/src/{runProgram,runProgramSync}.ts',
        'libs/node/src/tests/{runProgram,runProgramSync}.test.ts',
        'libs/node/src/internal/**',
      ],
      what: 'the engine that starts child processes: the only code that imports child_process, cross-spawn or execa',
    },
    source: '<workspace>/src/**',
    sourceTs: {
      files: `<workspace>/src/**/*.${TS}`,
      what: 'the TypeScript of the src folder of a workspace',
    },
    libSourceTs: {
      files: `<lib>/src/**/*.${TS}`,
      what: 'the TypeScript of the src folder of a lib',
    },
    libPackage: '<lib>/package.json',
    shipped: {
      all: ['source'],
      not: ['test', 'example', 'benchmark', 'temp', 'config'],
      what: 'what the build of a workspace publishes',
    },
    playground: { files: 'apps/playground/**', what: 'tried out by hand' },
    formatted: `**/*.${braceOfExtnames([
      ...TS_EXTENSIONS,
      ...JS_EXTENSIONS,
      ...['json', 'jsonc', 'json5', 'md', 'mdx', 'yml', 'yaml', 'css', 'scss', 'less', 'html', 'graphql', 'vue'],
    ])}`,
    docs: { files: ['**/*.md', 'LICENSE'], what: 'for a reader' },
    changeset: {
      files: ['.changeset/*.md', '!.changeset/README.md'],
      what: 'a change to release (`yarn changeset`)',
    },
    prompt: { files: '.claude/commands/*.md', what: 'the prompt of a slash command of Claude Code' },
    schema: { files: '**/*.schema.json', what: 'a JSON schema' },
    lockfile: { files: 'yarn.lock', what: 'the versions installed, written by yarn' },

    // whose config a file is
    package: ['package.json', '<workspace>/package.json'],
    repo: 'repo.config.ts',
    yarn: ['.yarnrc.yml', '.env.yarn'],
    git: ['.gitattributes', '.gitignore'],
    typescript: ['tsconfig.json', 'tsconfig.paths.json', 'tsconfig.configs.json', '<workspace>/tsconfig.json'],
    eslint: 'eslint.config.ts',
    prettier: 'prettier.config.ts',
    editorconfig: '.editorconfig',
    vitest: 'vitest.config.ts',
    knip: 'knip.config.ts',
    tsup: ['tsup.config.base.mjs', '<workspace>/tsup.config.mjs'],
    changesets: '.changeset/config.json',
    husky: '.husky/pre-commit',
    vscode: ['.vscode/settings.json', '.vscode/extensions.json', '.vscode/tasks.json'],
    claude: ['.claude/settings.json', '.claude/settings.local.json'],
    npm: '<workspace>/.npmignore',
    config: {
      files: '**/*.config.*',
      any: [
        'package',
        'repo',
        'yarn',
        'git',
        'typescript',
        'eslint',
        'prettier',
        'editorconfig',
        'vitest',
        'knip',
        'tsup',
        'changesets',
        'husky',
        'vscode',
        'claude',
        'npm',
      ],
      what: 'configuration of a tool or of the repo: each file named as one (`.config.`), and those of each tool',
    },
  },
  tools: {
    eslint: { files: ['code', '!ignored'], configuredBy: ['eslint', 'typescript'] },
    prettier: { files: ['formatted', '!ignored'], configuredBy: ['prettier', 'editorconfig'] },
    knip: { files: [{ or: ['code', 'package'] }, '!ignored'], configuredBy: ['knip', 'typescript', 'vitest'] },
    typescript: { projects: ['tsconfig.json', 'tsconfig.configs.json'], configuredBy: ['typescript'] },
    vitest: {
      tests: ['test', '!playground', '!ignored'],
      coverage: ['libSourceTs', '!temp', '!benchmark'],
      configuredBy: ['vitest', 'typescript'],
    },
  },
  programs: {
    publint: { run: 'package' },
    editor: { run: 'program', command: 'code', args: ['-w'] },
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
