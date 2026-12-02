import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getAllImports } from './getAllImports'
import { getWorkspaces } from '../workspace/getWorkspaces'
import { it } from 'vitest'
import pathe from 'pathe'

describe(getAllImports.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>

  beforeAll(() => {
    fixture = createFixtureRepo()
  })
  afterAll(() => fixture.cleanup())

  it('should parse the imports of the source files of every given workspace', () => {
    const imports = getAllImports(getWorkspaces(fixture.root))
    const byFile = Object.groupBy(imports, (imp) => pathe.relative(fixture.root, imp.filepath))
    expect(Object.keys(byFile).sort()).toEqual([
      'apps/app/src/main.ts',
      'libs/a/src/nested/self.ts',
      'libs/a/src/one.ts',
      'libs/a/src/two.ts',
      'libs/b/src/bee.ts',
    ])
    expect(byFile['libs/b/src/bee.ts']?.map((imp) => imp.statement.modulePath.path)).toEqual(['path', 'ext-two'])
  })

  it('should skip test files and example files', () => {
    const files = getAllImports(getWorkspaces(fixture.root)).map((imp) => imp.filepath)
    expect(files.some((filepath) => filepath.includes('.test.') || filepath.includes('.examples.'))).toBe(false)
  })

  it('should return an empty array when there are no workspaces', () => {
    expect(getAllImports([])).toEqual([])
  })
})
