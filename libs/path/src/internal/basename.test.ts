import basename from './basename'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(basename.name, () => {
  it('returns the last part of the path', () => {
    expect(basename('a/b/c.txt')).toBe('c.txt')
    expect(basename('a\\b')).toBe('b')
    expect(basename('a/b/')).toBe('b')
    expect(basename('a//b')).toBe('b')
    expect(basename('//server/share')).toBe('share')
  })

  it('removes the given extension', () => {
    expect(basename('a/b.ts', '.ts')).toBe('b')
    expect(basename('.gitignore', '.gitignore')).toBe('')
  })

  it('does not count a drive as a part of the path', () => {
    expect(basename('C:')).toBe('')
    expect(basename('C:/')).toBe('')
    expect(basename('C:a')).toBe('a')
    expect(basename('c:/x/y.txt')).toBe('y.txt')
  })
})
