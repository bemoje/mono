import { describe } from 'vitest'
import { expandTagGlob } from '../../../src/repo/config/expandTagGlob'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(expandTagGlob.name, () => {
  const placeholders = { lib: ['libs/a', 'libs/b'], app: ['apps/one'], none: [] }

  it('should make a placeholder one glob of its directories, and leave a glob without one as it is', () => {
    expect(expandTagGlob('<lib>/src/**', placeholders)).toBe('{libs/a,libs/b}/src/**')
    expect(expandTagGlob('<app>/src/**', placeholders)).toBe('apps/one/src/**')
    expect(expandTagGlob('**/*.ts', placeholders)).toBe('**/*.ts')
  })

  it('should give none for a placeholder with no directory', () => {
    expect(expandTagGlob('<none>/src/**', placeholders)).toBeUndefined()
  })

  it('should give none for a placeholder that is not known, and name it to the callback when there is one', () => {
    const unknown: string[] = []
    expect(
      expandTagGlob('<nope>/<lib>/<other>', placeholders, (written) => {
        return unknown.push(written)
      })
    ).toBeUndefined()
    expect(unknown).toEqual(['<nope>', '<other>'])
    expect(expandTagGlob('<nope>/src', placeholders)).toBeUndefined()
  })
})
