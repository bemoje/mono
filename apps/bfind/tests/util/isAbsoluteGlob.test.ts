import { describe } from 'vitest'
import { expect } from 'vitest'
import { isAbsoluteGlob } from '../../src/util/isAbsoluteGlob'
import { isWindows } from '@bemoje/os/isWindows'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('@bemoje/os/isWindows', () => {
  return { isWindows: vi.fn() }
})

describe(isAbsoluteGlob.name, () => {
  it.each([
    ['C:/repos', true],
    ['c:\\repos\\*', true],
    ['{C,D}:/repos', true],
    ['[CD]:/repos', true],
    ['?:/Recovery', true],
    ['*:/repos', true],
    ['//server/share', true],
    // of the current drive
    ['/repos', false],
    ['C:repos', false],
    ['{C:/a,b}', false],
    ['repos', false],
    ['**/repos', false],
    ['~/repos', false],
    ['', false],
  ])('should say of %j on Windows: %j', (glob, isAbsolute) => {
    vi.mocked(isWindows).mockReturnValue(true)
    expect(isAbsoluteGlob(glob)).toBe(isAbsolute)
  })

  it.each([
    ['/repos/*', true],
    ['repos', false],
    ['C:/repos', false],
    ['{/a,/b}', false],
  ])('should say of %j elsewhere: %j', (glob, isAbsolute) => {
    vi.mocked(isWindows).mockReturnValue(false)
    expect(isAbsoluteGlob(glob)).toBe(isAbsolute)
  })
})
