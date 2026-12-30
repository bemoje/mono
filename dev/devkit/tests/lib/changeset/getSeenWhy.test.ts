import { describe } from 'vitest'
import { expect } from 'vitest'
import { getSeenWhy } from '../../../src/lib/changeset/getSeenWhy'
import { it } from 'vitest'

const hashes: Record<string, string> = { 'a.ts': 'h1', 'b.ts': 'h2' }
const hashOf = (file: string) => {
  return hashes[file] ?? 'deleted'
}

describe(getSeenWhy.name, () => {
  it('should give the reason when every changed file has the content of its mark', () => {
    const marks = [{ since: 'r1', files: { 'a.ts': 'h1' }, why: 'same build' }]
    expect(getSeenWhy(['a.ts'], marks, 'r1', hashOf)).toBe('same build')
    const two = [...marks, { since: 'r1', files: { 'b.ts': 'h2' }, why: 'only a comment' }]
    expect(getSeenWhy(['a.ts', 'b.ts'], two, 'r1', hashOf)).toBe('same build; only a comment')
  })

  it('should give none when a marked file changed again, a changed file is not marked, or the mark is of an older release', () => {
    const marks = [{ since: 'r1', files: { 'a.ts': 'h1', 'b.ts': 'old' }, why: 'same build' }]
    expect(getSeenWhy(['a.ts', 'b.ts'], marks, 'r1', hashOf)).toBeUndefined()
    expect(getSeenWhy(['a.ts', 'c.ts'], marks, 'r1', hashOf)).toBeUndefined()
    expect(getSeenWhy(['a.ts'], marks, 'r2', hashOf)).toBeUndefined()
    expect(getSeenWhy([], marks, 'r1', hashOf)).toBeUndefined()
  })
})
