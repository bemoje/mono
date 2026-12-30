import repo from '../../../../../repo.config.ts'

/** The file of the lint cache of devkit, from the repo root: in the cache directory of ESLint. */
export const LINT_CACHE_FILE = `${repo.root.caches.eslint}/cache.json`
