import '@vitest/coverage-v8'
import { defineConfig } from 'vitest/config'
import repo from './repo.config.ts'
import upath from 'upath'

// This file is in the repo root. Looking for a directory named 'mono' instead breaks in a git worktree,
// where it finds the main checkout and runs its tests.
function getRepoRoot() {
  return upath.normalizeSafe(import.meta.dirname)
}

export default defineConfig({
  cacheDir: '.cache/vitest',
  // The path aliases of the tsconfig files (`@bemoje/string` to libs/string/src): vite reads them itself
  resolve: { tsconfigPaths: true },

  test: {
    isolate: true,
    passWithNoTests: true,
    fileParallelism: true,
    maxConcurrency: 10,
    cache: true,
    fsModuleCache: true,
    fsModuleCachePath: '.cache/vitest/modules',
    root: getRepoRoot(),
    include: repo.tools.vitest.tests.include,
    exclude: repo.tools.vitest.tests.exclude,
    reporters: [],
    coverage: {
      enabled: false,
      // In a watch session (`yarn test-watch --coverage`) the coverage of the tests that are not run again is kept,
      // so the report stays whole when only the tests of a changed file run. A run that is not a watch session
      // always starts from nothing.
      cleanOnRerun: false,
      reporter: ['html', 'json', 'json-summary', 'text-summary'],
      include: repo.tools.vitest.coverage.include,
      exclude: repo.tools.vitest.coverage.exclude,
      // devkit reads where the report is from this line (getCoverageSummaryFilepath)
      reportsDirectory: `.dist/coverage`,
    },
  },
})
