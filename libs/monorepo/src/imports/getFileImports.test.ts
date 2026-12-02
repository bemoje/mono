import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getFileImports } from './getFileImports'
import { it } from 'vitest'
import pathe from 'pathe'

describe(getFileImports.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>

  beforeAll(() => {
    fixture = createFixtureRepo()
  })
  afterAll(() => fixture.cleanup())

  it('should parse every import statement of the file', () => {
    const filepath = pathe.join(fixture.root, 'libs/a/src/one.ts')
    const imports = getFileImports(filepath)
    expect(imports.map((imp) => imp.filepath)).toEqual([filepath, filepath, filepath])
    expect(imports.map((imp) => imp.statement.modulePath.path)).toEqual(['node:fs', 'ext-one', './two'])
    expect(imports.map((imp) => imp.statement.modulePath.type)).toEqual(['builtin', 'package', 'relative'])
    expect(imports.map((imp) => imp.statement.getNames())).toEqual([['fs'], ['ext'], ['two']])
  })

  it('should tell type imports apart', () => {
    const [first, second] = getFileImports(pathe.join(fixture.root, 'libs/a/src/two.ts'))
    expect(first.statement.keywords.hasTypeKeyword).toBe(true)
    expect(second.statement.keywords.hasTypeKeyword).toBe(false)
  })

  it('should return an empty array for a file without imports', () => {
    expect(getFileImports(pathe.join(fixture.root, 'libs/a/src/index.ts'))).toEqual([])
  })
})
