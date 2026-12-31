import { describe } from 'vitest'
import { expect } from 'vitest'
import { fingerprint } from '../../src/server/stamps'
import fs from 'node:fs'
import { it } from 'vitest'
import path from 'node:path'
import { refsStamp } from '../../src/server/stamps'
import { useTempRepo } from '../helpers/tempRepo'
import { writeFileIn } from '../helpers/tempRepo'

const repo = useTempRepo()

describe(refsStamp.name, () => {
  it('should give another stamp when a branch moves, also with the refs packed', () => {
    writeFileIn(repo.path, '.git/HEAD', 'ref: refs/heads/dev\n')
    writeFileIn(repo.path, '.git/refs/heads/dev', `${'a'.repeat(40)}\n`)
    const atFirst = refsStamp(repo.path)
    expect(refsStamp(repo.path)).toBe(atFirst)

    writeFileIn(repo.path, '.git/refs/heads/dev', `${'b'.repeat(40)}\n`)
    const moved = refsStamp(repo.path)
    expect(moved).not.toBe(atFirst)

    fs.rmSync(path.join(repo.path, '.git/refs/heads/dev'))
    writeFileIn(repo.path, '.git/packed-refs', `${'b'.repeat(40)} refs/heads/dev\n`)
    const packed = refsStamp(repo.path)
    writeFileIn(repo.path, '.git/packed-refs', `${'c'.repeat(40)} refs/heads/dev\n`)
    expect(refsStamp(repo.path)).not.toBe(packed)
  })
})

describe(fingerprint.name, () => {
  it('should be another once a file is replaced by one of the same size and time', () => {
    const written = new Date('2026-12-01T10:00:00Z')
    const write = (name: string, text: string) => {
      writeFileIn(repo.path, name, text)
      fs.utimesSync(path.join(repo.path, name), written, written)
    }
    write('paper.md', 'one')
    const before = fingerprint(repo.path, ['paper.md'])

    write('other.md', 'two')
    fs.renameSync(path.join(repo.path, 'other.md'), path.join(repo.path, 'paper.md'))

    expect(fingerprint(repo.path, ['paper.md'])).not.toBe(before)
  })
})
