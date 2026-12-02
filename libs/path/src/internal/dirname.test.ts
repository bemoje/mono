import { describe } from 'vitest'
import dirname from './dirname'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(dirname.name, () => {
  it('returns the parent directory', () => {
    expect(dirname('a/b')).toBe('a')
    expect(dirname('a/b/')).toBe('a')
    expect(dirname('/a/b')).toBe('/a')
    expect(dirname('C:\\a\\b')).toBe('C:/a')
  })

  it('returns "." for a path without a directory', () => {
    expect(dirname('a')).toBe('.')
    expect(dirname('')).toBe('.')
  })

  it('makes a run of slashes one slash', () => {
    expect(dirname('a//b')).toBe('a')
  })

  it('returns a root as it is', () => {
    expect(dirname('/')).toBe('/')
    expect(dirname('C:/')).toBe('C:/')
    expect(dirname('C:')).toBe('C:')
    expect(dirname('//server/share')).toBe('//server/share')
  })

  it('returns the root as the parent of a path just below it', () => {
    expect(dirname('/a')).toBe('/')
    expect(dirname('C:/a')).toBe('C:/')
    expect(dirname('C:a')).toBe('C:')
    expect(dirname('//server/share/x')).toBe('//server/share/')
  })

  it('keeps the case of the drive letter', () => {
    expect(dirname('c:/a/b')).toBe('c:/a')
    expect(dirname('c:/')).toBe('c:/')
  })
})
