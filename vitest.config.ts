import '@vitest/coverage-v8'
import type * as CreateVitestGuardPlugin from './dev/devkit/src/lib/test/createVitestGuardPlugin.ts'
import type * as GetRepoTags from './dev/devkit/src/repo/config/getRepoTags.ts'
import type * as GlobsOf from '@bemoje/tags/globsOf'
import { defineConfig } from 'vitest/config'
import repo from './repo.config.ts'
import { tsImport } from 'tsx/esm/api'
import upath from 'upath'

// The libs of the repo are TypeScript, whose files import each other without an
// extension: vite's loader of a config leaves a package of the repo to node,
// which cannot load them, so tsx loads them, for this file only. The import
// graph that selects the tests follows each of those loads as an import, so a
// change in them, or in what they import, runs every test. The imports of their
// types above are only for the casts.
const { getRepoTags } = (await tsImport(
  // eslint-disable-next-line no-restricted-syntax -- the import graph that selects the tests follows only a literal
  './dev/devkit/src/repo/config/getRepoTags.ts',
  import.meta.url
)) as typeof GetRepoTags
const { createVitestGuardPlugin } = (await tsImport(
  // eslint-disable-next-line no-restricted-syntax -- the import graph that selects the tests follows only a literal
  './dev/devkit/src/lib/test/createVitestGuardPlugin.ts',
  import.meta.url
)) as typeof CreateVitestGuardPlugin
const { globsOf } = (await tsImport('@bemoje/tags/globsOf', import.meta.url)) as typeof GlobsOf

// This file is in the repo root. Looking for a directory named 'mono' instead
// breaks in a git worktree, where it finds the main checkout and runs its
// tests.
function getRepoRoot() {
  return upath.normalizeSafe(import.meta.dirname)
}

// The globs of a query of the tags, as vitest takes them. A query that has no
// globs is an error: vitest cannot run on a list it does not have. Declare a
// tag that says it with globs.
function globsOfQuery(query: typeof repo.tools.vitest.files | typeof repo.tools.vitest.coverage): {
  include: string[]
  exclude: string[]
} {
  const globs = globsOf(getRepoTags().tags, ...query)
  if (!globs.ok) {
    throw new Error(
      `${repo.root.vitestConfig}: the files of tools.vitest in ${repo.root.repoConfig} have no globs: ${globs.reason}`
    )
  }
  return { include: [...globs.include], exclude: [...globs.exclude] }
}

const tests = globsOfQuery(repo.tools.vitest.files)
const coverage = globsOfQuery(repo.tools.vitest.coverage)

export default defineConfig({
  cacheDir: repo.root.caches.vitest,
  plugins: [createVitestGuardPlugin()],
  // The path aliases of the TypeScript config, which lead from a lib's name to
  // its source: vite reads them itself
  resolve: { tsconfigPaths: true },
  test: {
    isolate: true,
    passWithNoTests: true,
    silent: 'passed-only',
    fileParallelism: true,
    maxConcurrency: 10,
    // Above the minute that the removal of a temp directory waits for what is
    // held, so that it is the removal that names it, not the hook
    hookTimeout: 90_000,
    root: getRepoRoot(),
    include: tests.include,
    exclude: tests.exclude,
    // Keeps the tests of bfind, and no other, out of the home directory
    setupFiles: ['./apps/bfind/tests/helpers/refuseWalksOutOfTemp.ts'],
    reporters: [],
    coverage: {
      enabled: false,
      thresholds: {
        perFile: true,
        functions: 100,
        branches: 100,
        statements: 100,
        lines: 100,
      },

      // In a watch session with coverage the coverage of the tests
      // that are not run again is kept, so the report stays whole when only the
      // tests of a changed file run. A run that is not a watch session always
      // starts from nothing.
      cleanOnRerun: false,
      reporter: ['html', 'json', 'text-summary'],
      include: coverage.include,
      exclude: coverage.exclude,
      reportsDirectory: repo.root.coverage,
    },
  },
})
