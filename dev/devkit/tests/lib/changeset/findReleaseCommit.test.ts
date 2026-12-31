import { describe } from 'vitest'
import { ExecaSyncError } from '@bemoje/run/ExecaSyncError'
import { expect } from 'vitest'
import { findReleaseCommit } from '../../../src/lib/changeset/findReleaseCommit'
import { it } from 'vitest'

describe(findReleaseCommit.name, () => {
  it('should find none where git fails, as in a repo with no commit', () => {
    expect(
      findReleaseCommit({ 'package.json': '1.0.0' }, () => {
        throw new ExecaSyncError()
      })
    ).toBe('')
  })

  it('should throw what is no failure of git', () => {
    expect(() => {
      findReleaseCommit({ 'package.json': '1.0.0' }, () => {
        throw new TypeError('broken')
      })
    }).toThrow('broken')
  })
})
