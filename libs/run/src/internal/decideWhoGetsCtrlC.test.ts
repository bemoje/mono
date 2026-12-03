import { afterEach } from 'vitest'
import decideWhoGetsCtrlC from './decideWhoGetsCtrlC'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import platform from './platform'
import { vi } from 'vitest'

const READS = { stdin: 'inherit' } as const
const WRITES = { stdout: 'inherit' } as const

describe(decideWhoGetsCtrlC.name, () => {
  afterEach(() => vi.restoreAllMocks())

  it('should by default give it by what the child does with the terminal, the same on every system', () => {
    for (const isWindows of [true, false]) {
      vi.spyOn(platform, 'isWindows').mockReturnValue(isWindows)
      expect(decideWhoGetsCtrlC(undefined, READS, false)).toBe('child')
      expect(decideWhoGetsCtrlC(undefined, WRITES, false)).toBe('both')
      expect(decideWhoGetsCtrlC(undefined, {}, false)).toBe('parent')
      expect(decideWhoGetsCtrlC(undefined, { ...READS, detached: true }, false)).toBe('parent')
    }
  })

  it('should by default on Windows give it to a child in the console of this process', () => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    expect(decideWhoGetsCtrlC(undefined, { windowsHide: false }, false)).toBe('both')
    expect(decideWhoGetsCtrlC(undefined, {}, true)).toBe('parent')
  })

  it('should by default elsewhere follow the process group that the options give the child', () => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(false)
    expect(decideWhoGetsCtrlC(undefined, { ...WRITES, killDescendants: true }, false)).toBe('parent')
    expect(decideWhoGetsCtrlC(undefined, { killDescendants: false }, false)).toBe('both')
    expect(decideWhoGetsCtrlC(undefined, {}, true)).toBe('both')
    expect(decideWhoGetsCtrlC(undefined, READS, true)).toBe('child')
  })

  it('should keep a value that can be kept', () => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    expect(decideWhoGetsCtrlC('parent', {}, false)).toBe('parent')
    expect(decideWhoGetsCtrlC('both', READS, false)).toBe('both')
    vi.mocked(platform.isWindows).mockReturnValue(false)
    expect(decideWhoGetsCtrlC('parent', WRITES, false)).toBe('parent')
    expect(decideWhoGetsCtrlC('child', {}, false)).toBe('child')
    expect(decideWhoGetsCtrlC('both', {}, true)).toBe('both')
  })

  it('should throw for a value that cannot be kept, saying why', () => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    expect(() => decideWhoGetsCtrlC('parent', WRITES, false)).toThrow(
      "ctrlC: 'parent' cannot be kept: on Windows a child that inherits a standard stream or is not hidden is in the console of this process."
    )
    expect(() => decideWhoGetsCtrlC('child', {}, false)).toThrow(
      "ctrlC: 'child' cannot be kept: on Windows a hidden child that inherits no standard stream, or a detached one, has no console of this process."
    )
    vi.mocked(platform.isWindows).mockReturnValue(false)
    expect(() => decideWhoGetsCtrlC('parent', {}, true)).toThrow('runSync cannot start a child in a process group')
    expect(() => decideWhoGetsCtrlC('parent', { killDescendants: false }, false)).toThrow(
      'killDescendants: false keeps the child in the process group of this process'
    )
    expect(() => decideWhoGetsCtrlC('parent', READS, false)).toThrow('is stopped (SIGTTIN)')
    expect(() => decideWhoGetsCtrlC('both', { detached: true }, false)).toThrow(
      'the child is in a process group of its own (detached, or killDescendants: true)'
    )
  })
})
