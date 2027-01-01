import type { RepoConfig } from './dev/devkit/src/repo/config/RepoConfig.ts'

// The one place of every path, name and glob of this repo, and of the files
// each tool works on. It imports nothing at run time: node loads it for yarn,
// and devkit and the configs of the root import it. A file that cannot import
// it is held against it by the platform check.

const CACHE = '.cache'
const DIST = '.dist'
const NODE_MODULES = 'node_modules'
const WORKS = '.work'

// 1. Where things are: in the root, in a workspace, in the build of a lib

// The directory of the root that holds the workspaces of each kind
const kinds = { lib: 'libs', app: 'apps', dev: 'dev' } as const

const DEVKIT = `${kinds.dev}/devkit`
const WORK_APP = `${kinds.dev}/work`

// In the directory of each workspace. Its package.json and its readme are also
// those of its build.
const workspace = {
  packageJson: 'package.json',
  readme: 'README.md',
  tsconfig: 'tsconfig.json',
  tsupConfig: 'tsup.config.ts',
  changelog: 'CHANGELOG.md',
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
  /** In src of an app with a command line of the repo's own lib: the module that makes it. */
  commandTree: 'cli.ts',
} as const

// In the build directory of a lib: its index. The other entries are beside it.
const libBuild = { code: 'lib/index.js', types: 'lib/index.d.ts' } as const

// In the root, as paths from it
const root = {
  packageJson: workspace.packageJson,
  readme: workspace.readme,
  tsconfig: workspace.tsconfig,
  /** The path aliases of the libs, which the TypeScript config extends. */
  tsconfigPaths: 'tsconfig.paths.json',
  eslintConfig: 'eslint.config.ts',
  knipConfig: 'knip.config.ts',
  vitestConfig: 'vitest.config.ts',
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
  /** What yarn keeps beside the installed packages, as its patches. */
  yarnDirectory: '.yarn',
  vscodeSettings: '.vscode/settings.json',
  /** The gates, one bash script each, which the scripts of the root package.json run. */
  scripts: 'scripts',
  /** The secrets of this machine, as the npm token: never in git. */
  env: '.env',
  nodeModules: NODE_MODULES,
  /** What yarn writes of what it installed. */
  installState: `${NODE_MODULES}/.yarn-state.yml`,
  changesets: '.changeset',
  playground: `${kinds.dev}/playground`,
  devkitWorkspace: DEVKIT,
  workWorkspace: WORK_APP,
  /** The entry of the work app, which devkit starts. */
  workApp: `${WORK_APP}/${workspace.src}/${workspace.entry.dev}`,
  /** The entry of the hooks of Claude Code, which its settings start. */
  workHook: `${WORK_APP}/${workspace.src}/hook.ts`,
  /** The entry of the code of the site of the work app, which its page loads. */
  workSiteEntry: `${WORK_APP}/site/${workspace.src}/${workspace.entry.dev}`,
  /** The entry of devkit, which the site of the work app starts. */
  devkit: `${DEVKIT}/${workspace.src}/${workspace.entry.dev}`,
  /** The settings of Claude Code that the repo shares. */
  claudeSettings: '.claude/settings.json',
  /** The laws as text for Claude, made from the law book. */
  laws: '.claude/laws.md',
  lawBook: '.claude/laws.json',
  /** The papers and the database of the work app: a git repo of its own. */
  works: WORKS,
  /** Where the directory of a work or a task moves when it closes. */
  doneWorks: `${WORKS}/.done`,
  worktrees: '.claude/worktrees',
  /** Where the examples run, each as a program. */
  exampleRuns: `${DIST}/example-runs`,
  /** The finished builds, one directory a workspace. */
  dist: DIST,
  coverage: `${DIST}/coverage`,
  /** The stored reports of devkit, one JSON file each, which the site of the work app shows. */
  reports: `${DIST}/reports`,
  cache: CACHE,
  /** The cache of each tool, which its runner in devkit hands it. */
  caches: {
    eslint: `${CACHE}/eslint`,
    prettier: `${CACHE}/prettier`,
    knip: `${CACHE}/knip`,
    vitest: `${CACHE}/vitest`,
    tsc: `${CACHE}/tsc`,
  },
  /** What jiti, vite and vitest keep among the installed packages by themselves. */
  installedCaches: [`${NODE_MODULES}/.cache`, `${NODE_MODULES}/.vite-temp`, `${NODE_MODULES}/.vitest-cache`],
} as const

// 2. How a file is named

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

// 3. What a file is: a tag is a glob, or a list of globs read in order as
// .gitignore is, and a file has every tag that takes it. `<workspace>` stands
// for the directories of the workspaces, `<lib>`, `<app>` and `<dev>` for those
// of that kind. Devkit adds a tag for what .gitignore leaves out, and one
// for what is in the directories of each of those four.

const TS = braceOf(extnames.ts)
const JS = braceOf(extnames.js)

const tags = {
  ts: `**/*.${TS}`,
  js: `**/*.${JS}`,
  vue: '**/*.vue',
  /** What Prettier formats besides code. */
  markup: '**/*.{json,jsonc,json5,md,mdx,yml,yaml,css,scss,less,html,graphql}',

  source: `<workspace>/${workspace.src}/**/*.${TS}`,
  libSource: `<lib>/${workspace.src}/**/*.${TS}`,
  /** No export of its lib: in a directory of its source other than that of the types. */
  libInternal: [`<lib>/${workspace.src}/*/**`, `!<lib>/${workspace.src}/${workspace.types}/*`],
  test: `<workspace>/${workspace.tests}/**/*.${braceOf(extnamePrefixes.tests)}.ts`,
  /** The tests, and the helpers and fixtures that only they use. */
  testsDirectory: `<workspace>/${workspace.tests}/**`,
  /** Run by the gates. */
  example: `<workspace>/${workspace.examples}/*.${extnamePrefixes.example}.ts`,

  packageJson: [root.packageJson, `<workspace>/${workspace.packageJson}`],
  tsconfig: [root.tsconfig, root.tsconfigPaths, `<workspace>/${workspace.tsconfig}`],
  vitestConfig: root.vitestConfig,
  /** Config that is code: linted by fewer rules, and used though nothing imports it. */
  codeConfig: [`**/*.${extnamePrefixes.config}.*`, root.yarnPlugin],

  /** Tried out by hand. */
  playground: `${root.playground}/**`,
  /** Can be deleted at any time with no harm, and is never in git. */
  temp: `**/*.${extnamePrefixes.temp}.*`,
  /** Their text is held to no rule of wording, their names are: the history of releases, and the notes that become it. */
  wordingExempt: [`**/${workspace.changelog}`, `${root.changesets}/*.md`],
} as const
type Tag = keyof typeof tags

// 4. What each tool works on, as a query of tags: its runner in devkit hands
// it these and no others

const tools = {
  eslint: { files: [{ or: ['ts', 'js', 'vue'] }, '!ignored'] },
  prettier: { files: [{ or: ['ts', 'js', 'vue', 'markup'] }, '!ignored'] },
  typescript: { projects: [root.tsconfig], checker: 'vue-tsc' },
  vitest: {
    files: ['test', '!playground', '!ignored'],
    coverage: ['libSource', '!temp'],
    configuredBy: ['vitestConfig', 'tsconfig'],
  },
} as const satisfies RepoConfig<Tag>['tools']

// 5. Which dependencies are held below their newest version, and why

const holds = {
  '@types/node': { below: '25', why: 'the repo runs Node 24 (engines)' },
} as const satisfies RepoConfig['holds']

// 6. How long a step of a gate may run

const stepLimits = {
  minutes: 10,
  /** By the step as the gate has it, without its flags: `'vitest prepublish': 30`. */
  minutesOfStep: {},
} as const satisfies RepoConfig['stepLimits']

// 7. When a step of a sub agent takes too long: the work app gives it a yellow
// dot after the first bound and a red one after the second

const workSteps = { yellowAfterMinutes: 10, redAfterMinutes: 20 } as const

export default {
  kinds,
  workspace,
  libBuild,
  root,
  extnames,
  extnamePrefixes,
  tags: tags satisfies RepoConfig<Tag>['tags'],
  tools,
  holds,
  stepLimits,
  workSteps,
} as const

function braceOf(names: readonly string[]): string {
  return `{${names.join(',')}}`
}
