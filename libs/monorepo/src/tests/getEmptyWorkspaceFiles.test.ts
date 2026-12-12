import { afterAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getEmptyWorkspaceFiles } from '../getEmptyWorkspaceFiles'
import { it } from 'vitest'
import upath from 'upath'

describe(getEmptyWorkspaceFiles.name, () => {
  const fixture = createFixtureRepo()
  afterAll(() => {
    return fixture.cleanup()
  })

  it('should find the empty files of the workspaces, but none in node_modules, dist or outside a workspace', () => {
    for (const file of [
      'libs/a/src/empty.ts',
      'libs/a/.hidden-empty',
      'apps/app/README.md',
      'libs/a/node_modules/pkg/index.js',
      'libs/a/dist/lib/empty.js',
      'node_modules/empty/index.js',
      'docs/empty.md',
    ]) {
      fs.outputFileSync(upath.join(fixture.root, file), '')
    }
    expect(getEmptyWorkspaceFiles(fixture.root)).toEqual([
      'apps/app/README.md',
      'libs/a/.hidden-empty',
      'libs/a/src/empty.ts',
    ])
  })

  it('should default to the repo of the current working directory', () => {
    expect(Array.isArray(getEmptyWorkspaceFiles())).toBe(true)
  })
})
