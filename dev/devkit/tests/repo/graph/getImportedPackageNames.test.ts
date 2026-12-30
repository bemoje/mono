import { cruiseImports } from '../../../src/repo/graph/cruiseImports'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getImportedPackageNames } from '../../../src/repo/graph/getImportedPackageNames'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../../../src/repo/graph/cruiseImports')

type Dependency = { module: string; coreModule?: boolean }

async function namesImporting(dependencies: Dependency[]) {
  vi.mocked(cruiseImports).mockResolvedValue([{ dependencies }] as never)
  return getImportedPackageNames(['src/a.ts'])
}

describe(getImportedPackageNames.name, () => {
  it('should give scoped and subpath imports as package names', async () => {
    const names = await namesImporting([
      { module: '@scope/pkg/sub/path' },
      { module: 'fs-extra/lib/esm.mjs' },
      { module: './local' },
    ])
    expect(names).toEqual(['@scope/pkg', 'fs-extra'])
  })

  it('should leave out built-in modules', async () => {
    const names = await namesImporting([{ module: 'node:path', coreModule: true }, { module: 'upath' }])
    expect(names).toEqual(['upath'])
  })

  it('should count type imports', async () => {
    const names = await namesImporting([{ module: 'type-fest' }])
    expect(names).toEqual(['type-fest'])
    expect(vi.mocked(cruiseImports).mock.lastCall?.[0].options).toMatchObject({ tsPreCompilationDeps: true })
  })
})
