import repo from '../../../../../repo.config.ts'

/** The file of the cache of `lintRepo` (`LintCache`), from the repo root: in the cache folder of ESLint. */
export const LINT_CACHE_FILE = `${repo.paths.caches.eslint}/cache.json`
