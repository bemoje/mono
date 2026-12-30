import type { ChangesetStatusRow } from '../../../src/lib/changeset/ChangesetStatusRow'
import { createSeenMarks } from '../../../src/lib/changeset/createSeenMarks'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../../../src/repo/files/hashOfFile', () => {
  return {
    hashOfFile: () => {
      return 'hash'
    },
  }
})

const rowOf = (name: string) => {
  const unreleased = { versionCommit: 'release', changedFiles: ['a.ts'], packageFields: [], bundled: [] }
  return { name, verdict: 'NEEDS A CHANGESET', unreleased } as unknown as ChangesetStatusRow
}

describe(createSeenMarks.name, () => {
  it('should mark a workspace named as a property of every object, with no mark before it', () => {
    const names = ['constructor', 'toString']
    const { marks } = createSeenMarks({ names, why: 'same build', rows: names.map(rowOf), marks: {} })
    const mark = { since: 'release', files: { 'a.ts': 'hash' }, why: 'same build' }
    expect(Object.entries(marks)).toEqual([
      ['constructor', [mark]],
      ['toString', [mark]],
    ])
  })
})
