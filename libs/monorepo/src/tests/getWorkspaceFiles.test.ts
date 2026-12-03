import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getWorkspaceFiles } from '../getWorkspaceFiles'
import { it } from 'vitest'
import { readWorkspace } from '../readWorkspace'
import upath from 'upath'

describe(getWorkspaceFiles.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>

  beforeAll(() => {
    fixture = createFixtureRepo()
  })
  afterAll(() => fixture.cleanup())

  it('should list all TypeScript files in src as sorted absolute paths', () => {
    const files = getWorkspaceFiles(readWorkspace('libs/a', fixture.root)!)
    expect(files).toEqual(
      [
        'libs/a/src/index.ts',
        'libs/a/src/nested/self.ts',
        'libs/a/src/one.test.ts',
        'libs/a/src/one.ts',
        'libs/a/src/thing.example.ts',
        'libs/a/src/two.ts',
      ].map((filepath) => upath.join(fixture.root, filepath))
    )
  })

  it('should not list files outside src', () => {
    const files = getWorkspaceFiles(readWorkspace('libs/b', fixture.root)!)
    expect(files.every((filepath) => filepath.includes('/libs/b/src/'))).toBe(true)
  })
})
