import type { Join } from 'type-fest'
import type { RepoConfig } from './dev/devkit/src/repo/config/RepoConfig.ts'

// The one place of the config of this repo. It imports nothing at run time, so
// every config of a tool that is TypeScript, and the code of devkit, can import
// it. What a file that cannot import it (a JSON file, a CommonJS config) writes
// of it, the platform check holds against it.

const CACHE = '.cache'
const DIST = '.dist'
const PACKAGE_JSON = 'package.json'
const TSCONFIG = 'tsconfig.json'
const README = 'README.md'
const SRC = 'src'

const extnames = {
  ts: ['ts', 'tsx', 'mts', 'cts'],
  js: ['js', 'mjs', 'cjs', 'jsx'],
} as const

// The part of a file name before its extname, which says what the file is
const extnamePrefixes = {
  tests: ['test', 'spec'],
  declaration: 'd',
  example: 'example',
  benchmark: 'benchmark',
  config: 'config',
  temp: 'temp',
} as const

// Folders and files of the root, as paths from it
const paths = {
  packageJson: PACKAGE_JSON,
  readme: README,
  tsconfig: TSCONFIG,
  /** The path aliases of the libs, which the TypeScript config extends. */
  tsconfigPaths: 'tsconfig.paths.json',
  prettierConfig: 'prettier.config.ts',
  knipConfig: 'knip.config.ts',
  /** What the tsup config of every lib spreads. */
  tsupBase: 'tsup.config.ts',
  repoConfig: 'repo.config.ts',
  gitignore: '.gitignore',
  /** The git hooks, which `yarn install` turns on. */
  githooks: '.githooks',
  yarnrc: '.yarnrc.yml',
  /**
   * The rules of `yarn constraints`: TypeScript, which node loads without tsx (erasable types, no import of the
   * repo's packages).
   */
  yarnConfig: 'yarn.config.ts',
  /**
   * The only config that is not TypeScript, because yarn reads no other: it loads the TypeScript rules and holds
   * nothing else.
   */
  yarnConfigLoader: 'yarn.config.cjs',
  /** The plugin of yarn, which stops an install through a link. */
  yarnPlugin: 'yarn.plugin.ts',
  lockfile: 'yarn.lock',
  /** The patches of dependencies that yarn applies at install, made with `yarn patch`. */
  yarnPatches: '.yarn/patches',
  /** The gates, one bash script each: `yarn precommit`, `yarn prepush` and `yarn prepublish` run them. */
  scripts: 'scripts',
  /** The secrets of this machine, as the npm token: never in git. */
  env: '.env',
  nodeModules: 'node_modules',
  changesets: '.changeset',
  /** The finished builds, one folder a workspace. */
  dist: DIST,
  coverage: `${DIST}/coverage`,
  cache: CACHE,
  caches: {
    eslint: `${CACHE}/eslint`,
    prettier: `${CACHE}/prettier`,
    knip: `${CACHE}/knip`,
    vitest: `${CACHE}/vitest`,
    tsc: `${CACHE}/tsc`,
  },
} as const

// Folders and files in the folder of each workspace. Its package.json and its
// readme are also those of its build.
const workspace = {
  packageJson: PACKAGE_JSON,
  readme: README,
  tsconfig: TSCONFIG,
  src: SRC,
  /** Beside src: every test of the workspace, and what only tests use. */
  tests: 'tests',
  /** Beside src: the example files of a lib, run by the gates. */
  examples: 'examples',
  /** Where a build is made and checked, before it moves to the finished builds. */
  build: 'dist',
  /** In src of a lib: the exported types. */
  types: 'types',
  entry: { lib: 'index.ts', app: 'main.ts', dev: 'main.ts' },
  tsupConfig: 'tsup.config.ts',
} as const

// The folder of the root that the workspaces of each kind are in
const kinds = { lib: 'libs', app: 'apps', dev: 'dev' } as const

// The index of the build of a lib, in its build folder. The other entries are
// beside it.
const libBuild = { code: 'lib/index.js', types: 'lib/index.d.ts' } as const

const brace = <const Names extends readonly string[]>(names: Names) => {
  // Joining gives a string: this is the text it makes of these names
  return `{${names.join(',')}}` as `{${Join<Names, ','>}}`
}
const TS = brace(extnames.ts)

const tags = {
  // what a file is
  ts: `**/*.${TS}`,
  js: `**/*.${brace(extnames.js)}`,
  vue: { files: '**/*.vue', what: 'Vue single-file components' },
  code: { any: ['ts', 'js', 'vue'] },
  declaration: { files: `**/*.${extnamePrefixes.declaration}.{ts,mts,cts}`, what: 'declarations' },
  test: {
    files: `<workspace>/${workspace.tests}/**/*.${brace(extnamePrefixes.tests)}.ts`,
    what: 'vitest test suite (`.test.` or `.spec.`), in the tests folder of its workspace',
  },
  testsFolder: {
    files: `<workspace>/${workspace.tests}/**`,
    what: 'the tests folder of a workspace: its test suites, and the helpers and fixtures that only they use',
  },
  example: {
    files: `<workspace>/${workspace.examples}/*.${extnamePrefixes.example}.ts`,
    what: 'working example usage, run by the gates: an example file in the examples folder of a workspace',
  },
  benchmark: { files: `**/*.${extnamePrefixes.benchmark}.*`, what: 'benchmark files' },
  temp: { files: `**/*.${extnamePrefixes.temp}.*`, what: 'can be deleted at any time with no harm; never in git' },
  internal: {
    files: [`<lib>/${SRC}/*/**`, `!<lib>/${SRC}/${workspace.types}/*`],
    what: 'internal to a lib: in a folder of its src/ other than types/, so no export of it',
  },
  engine: {
    files: 'libs/run/src/**',
    what: 'the engine that starts child processes: the only code that imports child_process, cross-spawn or execa',
  },
  devkit: {
    files: 'dev/devkit/**',
    what: 'the tools of this repo: with the configs of the root, the only code that imports repo.config.ts',
  },
  source: `<workspace>/${SRC}/**`,
  sourceTs: { files: `<workspace>/${SRC}/**/*.${TS}`, what: 'the TypeScript of the src folder of a workspace' },
  libSourceTs: { files: `<lib>/${SRC}/**/*.${TS}`, what: 'the TypeScript of the src folder of a lib' },
  libPackage: `<lib>/${PACKAGE_JSON}`,
  shipped: {
    all: ['source'],
    not: ['benchmark', 'temp', 'config'],
    what: 'what the build of a workspace publishes',
  },
  playground: { files: 'dev/playground/**', what: 'tried out by hand' },
  static: { files: '**/public/**', what: 'files a site serves as they are: its public folder' },
  formatted: `**/*.${brace([
    ...extnames.ts,
    ...extnames.js,
    ...([
      'json',
      'jsonc',
      'json5',
      'md',
      'mdx',
      'yml',
      'yaml',
      'css',
      'scss',
      'less',
      'html',
      'graphql',
      'vue',
    ] as const),
  ])}`,
  docs: { files: ['**/*.md', 'LICENSE'], what: 'for a reader' },
  changeset: {
    files: [`${paths.changesets}/*.md`, `!${paths.changesets}/${README}`],
    what: 'a change to release (`yarn dk changeset`)',
  },
  prompt: { files: '.claude/commands/*.md', what: 'the prompt of a slash command of Claude Code' },
  schema: { files: '**/*.schema.json', what: 'a JSON schema' },
  gate: {
    files: `${paths.scripts}/*.sh`,
    what: 'a gate: the steps of `yarn precommit`, `prepush` or `prepublish`, one a line; or `flags.sh`, which they source',
  },
  lockfile: { files: paths.lockfile, what: 'the versions installed, written by yarn' },
  patch: {
    files: `${paths.yarnPatches}/*.patch`,
    what: 'a patch of a dependency that yarn applies at install (`yarn patch`): byte-exact, never formatted',
  },

  // whose config a file is
  package: [PACKAGE_JSON, `<workspace>/${PACKAGE_JSON}`],
  repo: paths.repoConfig,
  yarn: [
    paths.yarnrc,
    paths.yarnConfigLoader,
    paths.yarnConfig,
    paths.yarnPlugin,
    '.env.yarn',
    `${paths.yarnPatches}/*.patch`,
  ],
  git: ['.gitattributes', paths.gitignore, `${paths.githooks}/*`],
  typescript: [TSCONFIG, paths.tsconfigPaths, `<workspace>/${TSCONFIG}`],
  eslint: 'eslint.config.ts',
  prettier: paths.prettierConfig,
  editorconfig: '.editorconfig',
  vitest: 'vitest.config.ts',
  knip: paths.knipConfig,
  tsup: [paths.tsupBase, `<workspace>/${workspace.tsupConfig}`],
  changesets: `${paths.changesets}/config.json`,
  vscode: ['.vscode/settings.json', '.vscode/extensions.json', '.vscode/tasks.json'],
  claude: ['.claude/settings.json', '.claude/settings.local.json'],
  config: {
    files: `**/*.${extnamePrefixes.config}.*`,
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
      'vscode',
      'claude',
    ],
    what: 'configuration of a tool or of the repo: each file named as one (`.config.`), and those of each tool',
  },
} as const
type Tag = keyof typeof tags

export default {
  extnames,
  extnamePrefixes,
  paths,
  workspace,
  kinds,
  libBuild,
  tags: tags satisfies RepoConfig<Tag>['tags'],
  holds: {
    '@types/node': { below: '25', why: 'the repo runs Node 24 (engines)' },
  } as const satisfies RepoConfig['holds'],
  tools: {
    eslint: { files: ['code', '!ignored'] },
    prettier: { files: ['formatted', '!ignored'] },
    typescript: { projects: [TSCONFIG], checker: 'vue-tsc' },
    vitest: {
      tests: ['test', '!playground', '!ignored'],
      coverage: ['libSourceTs', '!temp', '!benchmark'],
      configuredBy: ['vitest', 'typescript'],
    },
  } as const satisfies RepoConfig<Tag>['tools'],
} as const
