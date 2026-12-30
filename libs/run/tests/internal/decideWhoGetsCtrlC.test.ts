import { afterEach } from 'vitest'
import { decideWhoGetsCtrlC } from '../../src/internal/decideWhoGetsCtrlC'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { platform } from '../../src/internal/platform'
import { vi } from 'vitest'

const READS = { stdin: 'inherit' } as const
const WRITES = { stdout: 'inherit' } as const
// A handle past the standard three, as the one of NUL that puts a hidden child in the console of this process
const INHERITS_OTHER = { stdio: ['ignore', 'pipe', 'pipe', 3] } as const

describe(decideWhoGetsCtrlC.name, () => {
  afterEach(() => {
    return vi.restoreAllMocks()
  })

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
    expect(decideWhoGetsCtrlC(undefined, INHERITS_OTHER, false)).toBe('both')
    expect(decideWhoGetsCtrlC(undefined, INHERITS_OTHER, true)).toBe('both')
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
    expect(decideWhoGetsCtrlC('child', INHERITS_OTHER, true)).toBe('child')
    vi.mocked(platform.isWindows).mockReturnValue(false)
    expect(decideWhoGetsCtrlC('parent', WRITES, false)).toBe('parent')
    expect(decideWhoGetsCtrlC('child', {}, false)).toBe('child')
    expect(decideWhoGetsCtrlC('both', {}, true)).toBe('both')
  })

  it('should throw for a value that cannot be kept, saying why', () => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    expect(() => {
      return decideWhoGetsCtrlC('parent', WRITES, false)
    }).toThrow(
      "ctrlC: 'parent' cannot be kept: on Windows a child that inherits a stream of this process or is not hidden is in its console."
    )
    expect(() => {
      return decideWhoGetsCtrlC('child', { detached: true }, false)
    }).toThrow("ctrlC: 'child' cannot be kept: on Windows a detached child is not in the console of this process.")
    const RUN_SYNC =
      "ctrlC: 'parent' cannot be kept: a synchronous run starts the child in the process group of this process"
    expect(() => {
      return decideWhoGetsCtrlC('parent', INHERITS_OTHER, true)
    }).toThrow(`${RUN_SYNC}, on Windows in its console.`)
    vi.mocked(platform.isWindows).mockReturnValue(false)
    expect(() => {
      return decideWhoGetsCtrlC('parent', {}, true)
    }).toThrow(RUN_SYNC)
    expect(() => {
      return decideWhoGetsCtrlC('parent', { killDescendants: false }, false)
    }).toThrow('killDescendants: false keeps the child in the process group of this process')
    expect(() => {
      return decideWhoGetsCtrlC('parent', READS, false)
    }).toThrow('is stopped (SIGTTIN)')
    expect(() => {
      return decideWhoGetsCtrlC('both', { detached: true }, false)
    }).toThrow('the child is in a process group of its own (detached, or killDescendants: true)')
  })
})
