import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getWorkspaceTestFiles } from './getWorkspaceTestFiles'
import { it } from 'vitest'
import pathe from 'pathe'
import { readWorkspace } from './readWorkspace'

describe(getWorkspaceTestFiles.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>

  beforeAll(() => {
    fixture = createFixtureRepo()
  })
  afterAll(() => fixture.cleanup())

  it('should list only the test files', () => {
    const files = getWorkspaceTestFiles(readWorkspace('libs/a', fixture.root))
    expect(files.map((filepath) => pathe.relative(fixture.root, filepath))).toEqual(['libs/a/src/one.test.ts'])
  })

  it('should return an empty array for a workspace without tests', () => {
    expect(getWorkspaceTestFiles(readWorkspace('libs/b', fixture.root))).toEqual([])
  })
})
