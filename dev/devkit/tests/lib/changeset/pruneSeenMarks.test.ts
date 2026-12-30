import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { pruneSeenMarks } from '../../../src/lib/changeset/pruneSeenMarks'

describe(pruneSeenMarks.name, () => {
  it('should keep the marks of the release a workspace is at, and drop those of an older one or of a release in the making', () => {
    const mark = (since: string) => {
      return { since, files: { 'a.ts': 'h1' }, why: 'same build' }
    }
    const marks = { a: [mark('r2')], b: [mark('r1')], c: [mark('r2')], gone: [mark('r2')] }
    expect(pruneSeenMarks(marks, { a: 'r2', b: 'r2', c: 'r2' }, ['c'])).toEqual({ a: [mark('r2')] })
  })
})
