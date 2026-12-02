import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getWorkspaceSourceFiles } from './getWorkspaceSourceFiles'
import { it } from 'vitest'
import pathe from 'pathe'
import { readWorkspace } from './readWorkspace'

describe(getWorkspaceSourceFiles.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>

  beforeAll(() => {
    fixture = createFixtureRepo()
  })
  afterAll(() => fixture.cleanup())

  it('should leave out test files and example files', () => {
    const files = getWorkspaceSourceFiles(readWorkspace('libs/a', fixture.root))
    expect(files.map((filepath) => pathe.relative(fixture.root, filepath))).toEqual([
      'libs/a/src/index.ts',
      'libs/a/src/nested/self.ts',
      'libs/a/src/one.ts',
      'libs/a/src/two.ts',
    ])
  })
})
