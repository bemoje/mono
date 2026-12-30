import type { RepoConfig } from './dev/devkit/src/repo/config/RepoConfig.ts'

// The one place of the config of this repo. It imports nothing at run time, so
// every config of a tool that is TypeScript, and the code of devkit, can import
// it. What a file that cannot import it (a JSON file, a CommonJS config) writes
// of it, the platform check holds against it.

const CACHE = '.cache'
const DIST = '.dist'

// The folder of the root that the workspaces of each kind are in
const kinds = { lib: 'libs', app: 'apps', dev: 'dev' } as const

// Folders and files in the folder of each workspace. Its package.json and its
// readme are also those of its build.
const workspace = {
  packageJson: 'package.json',
  readme: 'README.md',
  tsconfig: 'tsconfig.json',
  src: 'src',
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

// The index of the build of a lib, in its build folder. The other entries are
// beside it.
const libBuild = { code: 'lib/index.js', types: 'lib/index.d.ts' } as const

// Folders and files of the root, as paths from it
const paths = {
  packageJson: workspace.packageJson,
  readme: workspace.readme,
  tsconfig: workspace.tsconfig,
  /** The path aliases of the libs, which the TypeScript config extends. */
  tsconfigPaths: 'tsconfig.paths.json',
  eslintConfig: 'eslint.config.ts',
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

const extnames = {
  ts: ['ts', 'tsx', 'mts', 'cts'],
  js: ['js', 'mjs', 'cjs', 'jsx'],
} as const

// The part of a file name before its extname, which says what the file is
const extnamePrefixes = {
  tests: ['test', 'spec'],
  declaration: 'd',
  example: 'example',
  config: 'config',
  temp: 'temp',
} as const

const TS = braceOf(extnames.ts)
const JS = braceOf(extnames.js)

// What each file is: a tag is a glob, or a list of globs read in order as
// .gitignore is, and a file has every tag that takes it. `<workspace>` stands
// for the folders of the workspaces, `<lib>`, `<app>` and `<dev>` for those of
// that kind. Devkit adds a tag for what .gitignore leaves out, and one for what
// is in the folders of each of those four. A tag is here because a tool below,
// a config of the root or devkit asks for its files; one file that is asked for
// by its path is in the paths above.
const tags = {
  // By extname
  ts: `**/*.${TS}`,
  js: `**/*.${JS}`,
  vue: '**/*.vue',
  /** What Prettier formats. */
  formatted: [
    `**/*.${TS}`,
    `**/*.${JS}`,
    '**/*.vue',
    '**/*.{json,jsonc,json5,md,mdx,yml,yaml,css,scss,less,html,graphql}',
  ],

  // By place in a workspace
  source: `<workspace>/${workspace.src}/**/*.${TS}`,
  libSource: `<lib>/${workspace.src}/**/*.${TS}`,
  /** No export of its lib: in a folder of its source other than that of the types. */
  libInternal: [`<lib>/${workspace.src}/*/**`, `!<lib>/${workspace.src}/${workspace.types}/*`],
  test: `<workspace>/${workspace.tests}/**/*.${braceOf(extnamePrefixes.tests)}.ts`,
  /** The tests, and the helpers and fixtures that only they use. */
  testsFolder: `<workspace>/${workspace.tests}/**`,
  /** Run by the gates. */
  example: `<workspace>/${workspace.examples}/*.${extnamePrefixes.example}.ts`,

  // Config
  packageJson: [paths.packageJson, `<workspace>/${workspace.packageJson}`],
  tsconfig: [paths.tsconfig, paths.tsconfigPaths, `<workspace>/${workspace.tsconfig}`],
  vitestConfig: 'vitest.config.ts',
  /** Config that is code: linted by fewer rules, and used though nothing imports it. */
  codeConfig: [`**/*.${extnamePrefixes.config}.*`, paths.yarnPlugin],

  // Held to less than the rest
  /** Tried out by hand. */
  playground: `${kinds.dev}/playground/**`,
  /** Can be deleted at any time with no harm, and is never in git. */
  temp: `**/*.${extnamePrefixes.temp}.*`,
} as const
type Tag = keyof typeof tags

export default {
  kinds,
  workspace,
  libBuild,
  paths,
  extnames,
  extnamePrefixes,
  tags: tags satisfies RepoConfig<Tag>['tags'],
  tools: {
    eslint: { files: [{ or: ['ts', 'js', 'vue'] }, '!ignored'] },
    prettier: { files: ['formatted', '!ignored'] },
    typescript: { projects: [paths.tsconfig], checker: 'vue-tsc' },
    vitest: {
      tests: ['test', '!playground', '!ignored'],
      coverage: ['libSource', '!temp'],
      configuredBy: ['vitestConfig', 'tsconfig'],
    },
  } as const satisfies RepoConfig<Tag>['tools'],
  holds: {
    '@types/node': { below: '25', why: 'the repo runs Node 24 (engines)' },
  } as const satisfies RepoConfig['holds'],
} as const

function braceOf(names: readonly string[]): string {
  return `{${names.join(',')}}`
}
