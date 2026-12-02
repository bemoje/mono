/** What git ignores: the lines of .gitignore, as globs from the root that exclude (a leading `!`). */
const GIT_IGNORED = [
  '!**/node_modules/**',
  '!**/.eslintcache',
  '!**/.dist/**',
  '!**/dist/**',
  '!**/.cache/**',
  '!.yarn/sdks/**',
  '!**/*.wip.*',
  '!**/*.wip.*/**',
  '!**/*.wip/**',
  '!**/*.temp.*',
  '!**/*.temp.*/**',
  '!**/*.temp/**',
  '!**/temp/**',
  '!**/.env',
  // .env.* without .env.yarn, which .gitignore takes back with `!.env.yarn`
  '!**/.env.!(yarn)',
  '!**/.npmrc',
  '!.yarn/install-state.gz',
  '!.claude/worktrees/**',
  '!**/tsconfig.tsbuildinfo',
  '!**/.notes/**',
  '!apps/playground/src/**',
  '!**/.next/**',
]

/**
 * The globs that the task definitions of devkit share, all from the repo root. The tools find their files by
 * themselves; these say which files those are, so that a gate is skipped only when nothing a tool reads changed. They
 * are copies of what the tools read (.gitignore, .prettierignore, vitest.config.js): when one of those changes, change
 * these too. The test of the tasks folder compares the ignore globs with what git ignores.
 */
export const REPO_GLOBS = {
  /** What git ignores, as globs that exclude. A file of the repo that git ignores but tracks is left out too. */
  gitIgnored: GIT_IGNORED,

  /**
   * The files ESLint lints: the extensions of its own defaults (js, cjs, mjs) and of typescript-eslint (ts, tsx, mts,
   * cts), without what eslint.config.mjs ignores (.gitignore and .prettierignore).
   */
  eslintFiles: ['**/*.{ts,tsx,mts,cts,js,cjs,mjs}', ...GIT_IGNORED, '!apps/playground/**'],

  /**
   * What decides how ESLint lints: its config, the ignore files it reads, the tsconfig files (it lints with types), the
   * rules of the repo's own plugin (loaded from source), and the versions of eslint and its plugins.
   */
  eslintConfig: [
    'eslint.config.mjs',
    '.gitignore',
    '.prettierignore',
    'tsconfig.json',
    'tsconfig.paths.json',
    'libs/eslint/src/**/*.ts',
    '!libs/eslint/src/**/*.test.ts',
    'package.json',
    'yarn.lock',
  ],

  /**
   * The files Prettier formats: those it has a parser for, without what it ignores (.gitignore and .prettierignore).
   * Prettier knows more file types than these, none of which the repo has: add one here when it does.
   */
  prettierFiles: [
    '**/*.{ts,tsx,mts,cts,js,cjs,mjs,jsx,json,jsonc,json5,md,mdx,yml,yaml,css,scss,less,html,graphql,vue}',
    '.prettierrc',
    ...GIT_IGNORED,
    '!apps/playground/**',
  ],

  /** What decides how Prettier formats: its config, .editorconfig, the ignore files, and its version. */
  prettierConfig: ['.prettierrc', '.editorconfig', '.prettierignore', '.gitignore', 'package.json', 'yarn.lock'],

  /** The package.json of the root and of every workspace. */
  packageJsons: ['package.json', '{libs,apps}/*/package.json', 'scripts/package.json'],

  /** The test files, as vitest.config.js has them (`include`, `exclude`). */
  testFiles: ['{libs,apps}/*/{src,examples}/**/*.test.ts', '!apps/playground/**'],

  /**
   * What decides the result of a test, beside the tests and what they import: the config of vitest, the tsconfig files
   * (the path aliases), the versions installed, and the files that tests of the repo read while they run (the
   * workspaces, the devkit config, the configs and templates the tests compare with).
   */
  testConfig: [
    'vitest.config.js',
    'tsconfig.json',
    'tsconfig.paths.json',
    'package.json',
    'yarn.lock',
    '{libs,apps}/*/package.json',
    'scripts/package.json',
    'devkit.config.json',
    'tsup.config.base.mjs',
    '.prettierrc',
    'docs/readmeTemplate.md',
  ],

  /**
   * Files that a task writes and that are not in the repo before it runs: the coverage report, and the state of an
   * install. A glob of a task that names only such files may name no file of a fresh checkout.
   */
  createdByTasks: ['.dist/coverage/**', '.dist/coverage/coverage-summary.json', '.yarn/install-state.gz'],
}
