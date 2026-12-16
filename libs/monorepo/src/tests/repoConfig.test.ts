import { describe } from 'vitest'
import { it } from 'vitest'

describe('repo.config.ts', () => {
  it.todo('should import nothing at run time from the workspaces: each of its imports is of types only')
  it.todo('should type each value as its literal: paths.cache is .cache, and the tag ts is **/*.{ts,tsx,mts,cts}')
  it.todo('should fail to typecheck with a name of a tag in a query, any or configuredBy that no tag has')
  it.todo('should be imported by no workspace but those of the tag devkit: ESLint fails on it (mono/repo-config)')
})
