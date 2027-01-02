import { describe } from 'vitest'
import { expect } from 'vitest'
import { ignoreGlobOfBefore } from '../src/ignoreGlobOfBefore'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('@bemoje/os/isWindows', () => {
  return {
    isWindows: () => {
      return true
    },
  }
})

describe(ignoreGlobOfBefore.name, () => {
  it.each([
    ['tmp/', 'tmp/'],
    ['a\\b', 'a\\b'],
    ['!a|b (1)/', '!a[|]b [(]1[)]/'],
    ['!*.log|e', '!*.log|e'],
    // the library read the bar of some names as the character
    ['out*|work/', 'out*[|]work/'],
    // the slash at the end was of the whole
    ['*.a|b/', '*.a/|b/'],
    // after the first, a path was of the whole path
    ['src/*|lib|', 'src/*'],
    ['src/*|C:/lib', 'src/*|C:/lib'],
    // where a `**` at the start took no slash
    ['src/*|**/lib', 'src/*|?:/lib'],
    // plain parentheses were a group, and `[!a]` one of its characters
    ['Files (x86)/*', 'Files x86/*'],
    ['[!a]*', '[a!]*'],
    ['x[a|b]', 'x[ab]'],
  ])('should write %j as %j', (before, now) => {
    expect(ignoreGlobOfBefore(before)).toBe(now)
  })
})
