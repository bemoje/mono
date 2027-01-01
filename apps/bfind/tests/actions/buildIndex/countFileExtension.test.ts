import type { IndexBuild } from '../../../src/actions/buildIndex/IndexBuild'
import { countFileExtension } from '../../../src/actions/buildIndex/countFileExtension'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { testSettings } from '../../helpers/testSettings'

function buildWith(fileExtensions?: Record<string, number>): IndexBuild {
  const filter = {
    dir: () => {
      return true
    },
    file: () => {
      return true
    },
  }
  return { settings: testSettings(), filter, log: () => {}, fspaths: [], fileExtensions }
}

describe(countFileExtension.name, () => {
  it('should count the last extension in lower case, and no extension as an empty one', () => {
    const build = buildWith({})
    for (const fspath of ['/a/x.ts', '/a/y.TS', '/a/z.d.ts', '/a/Makefile', '/a/.env', '/a/x.tar.gz']) {
      countFileExtension(build, fspath)
    }
    expect(build.fileExtensions).toEqual({ '.ts': 3, '': 2, '.gz': 1 })
  })

  it('should count nothing in a build that does not count them', () => {
    const build = buildWith()
    countFileExtension(build, '/a/x.ts')
    expect(build.fileExtensions).toBeUndefined()
  })
})
