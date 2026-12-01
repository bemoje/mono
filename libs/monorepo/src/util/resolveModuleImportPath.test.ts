import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { it } from 'vitest'
import { resolveModuleImportPath } from './resolveModuleImportPath'
import upath from 'upath'

describe(resolveModuleImportPath.name, () => {
  // This file itself: the imports below are resolved as if they were written in it.
  const filepath = upath.join(getRepoRootDirpath(), 'libs/monorepo/src/util/resolveModuleImportPath.test.ts')

  it('should resolve a relative import to a path relative to the repo root', () => {
    expect(resolveModuleImportPath(filepath, './isTestFile')?.resolvedFileName).toBe(
      'libs/monorepo/src/util/isTestFile.ts'
    )
  })

  it('should resolve the package name of a workspace by the paths of tsconfig.paths.json', () => {
    expect(resolveModuleImportPath(filepath, '@bemoje/path')?.resolvedFileName).toBe('libs/path/src/index.ts')
  })

  it('should return undefined when the module is not resolved', () => {
    expect(resolveModuleImportPath(filepath, './does-not-exist')).toBeUndefined()
  })
})
