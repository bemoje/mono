import repo from '../../../../../repo.config.ts'

const { declaration, ...others } = repo.extnamePrefixes

/**
 * The extname prefixes of the files in a lib's src that no build publishes: every one but that of a declaration, which
 * is part of the types that are built.
 */
export const NOT_PUBLISHED_PREFIXES: readonly string[] = Object.values(others).flat()
