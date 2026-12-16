import repo from '../../../../repo.config.ts'

/**
 * The extname prefixes of the files in a lib's src that no build publishes: every one but that of a declaration, which
 * is part of the types that are built.
 */
const { declaration, ...others } = repo.extnamePrefixes
export const NOT_PUBLISHED_PREFIXES: readonly string[] = Object.values(others).flat()
