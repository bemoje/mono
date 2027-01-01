import type { LiveIndex } from '../../../src/actions/search/paths/LiveIndex'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { unindexedNotice } from '../../../src/actions/search/unindexedNotice'
import upath from 'upath'

/** An index that gives the paths for any search. */
function indexOf(paths: string[] | undefined, rootdirs: string[]): LiveIndex {
  return {
    search: () => {
      return paths
    },
    status: () => {
      return undefined
    },
    failed: () => {
      return false
    },
    rootdirs: () => {
      return rootdirs
    },
    close: () => {},
  }
}

describe(unindexedNotice.name, () => {
  const start = `Nothing is indexed in ${upath.resolve('docs')}. Search another directory with -c <dir>`

  it('should name the root directories of the index', () => {
    expect(unindexedNotice(indexOf([], ['/a', '/b']), { cwd: 'docs' })).toBe(
      `${start}, in the rootdirs of the index: /a, /b`
    )
  })

  it('should name none for an index that does not say them, as one of an earlier shape', () => {
    expect(unindexedNotice(indexOf([], []), { cwd: 'docs' })).toBe(`${start}.`)
  })

  it('should tell nothing of a directory with a file in the index, nor while there is none', () => {
    expect(unindexedNotice(indexOf(['docs/a'], ['/a']), { cwd: 'docs' })).toBeUndefined()
    expect(unindexedNotice(indexOf(undefined, []), { cwd: 'docs' })).toBeUndefined()
  })
})
