import { describe } from 'vitest'
import { expect } from 'vitest'
import { getImportedPackageNames } from '../repo/graph/getImportedPackageNames'
import { it } from 'vitest'
import { loadDependencyCruiser } from '../repo/graph/loadDependencyCruiser'
import { vi } from 'vitest'

vi.mock('../repo/graph/loadDependencyCruiser')

type Dependency = { module: string; coreModule?: boolean }

const cruise = vi.fn()

async function namesImporting(dependencies: Dependency[]) {
  cruise.mockResolvedValue({ output: { modules: [{ dependencies }] } })
  vi.mocked(loadDependencyCruiser).mockResolvedValue({ cruise } as never)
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
    expect(cruise.mock.calls.at(-1)?.[1]).toMatchObject({ tsPreCompilationDeps: true })
  })
})
