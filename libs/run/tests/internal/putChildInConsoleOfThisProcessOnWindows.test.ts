import type { Options } from 'execa'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { platform } from '../../src/internal/platform'
import { putChildInConsoleOfThisProcessOnWindows } from '../../src/internal/putChildInConsoleOfThisProcessOnWindows'
import { vi } from 'vitest'

const NUL = 42

describe(putChildInConsoleOfThisProcessOnWindows.name, () => {
  beforeEach(() => {
    vi.spyOn(fs, 'openSync').mockReturnValue(NUL)
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
  })
  afterEach(() => {
    return vi.restoreAllMocks()
  })

  it('should leave the options off Windows, where neither ctrlC nor the caller asks, detached, and in the console already', () => {
    const put = putChildInConsoleOfThisProcessOnWindows
    const left: [Options, Parameters<typeof put>[1], boolean][] = [
      [{}, undefined, false],
      [{}, 'parent', false],
      [{ detached: true }, 'both', true],
      [{ stdout: 'inherit' }, 'child', true],
      [{ windowsHide: false }, 'both', true],
      [{ stdio: ['ignore', 'pipe', 'pipe', 'inherit'] }, 'both', true],
    ]
    for (const [options, asked, isPutWhateverCtrlCAsks] of left) {
      expect(put(options, asked, { isPutWhateverCtrlCAsks })).toBe(options)
    }
    vi.mocked(platform.isWindows).mockReturnValue(false)
    const options = {}
    expect(put(options, 'both', { isPutWhateverCtrlCAsks: true })).toBe(options)
    expect(fs.openSync).not.toHaveBeenCalled()
  })

  it('should give the child a handle of NUL, opened once, after the stdio given, into which stdin, stdout and stderr go', () => {
    const put = putChildInConsoleOfThisProcessOnWindows
    const transform = function* (line: unknown) {
      yield line
    }
    expect(
      put({ stdin: 'ignore', stdout: ['pipe', transform], cwd: 'x' }, 'child', { isPutWhateverCtrlCAsks: false })
    ).toEqual({
      stdio: ['ignore', ['pipe', transform], undefined, NUL],
      cwd: 'x',
    })
    expect(put({ input: 'typed' }, undefined, { isPutWhateverCtrlCAsks: true })).toEqual({
      input: 'typed',
      stdio: [undefined, undefined, undefined, NUL],
    })
    expect(put({ stdio: 'pipe' }, 'both', { isPutWhateverCtrlCAsks: false })).toEqual({
      stdio: ['pipe', 'pipe', 'pipe', NUL],
    })
    expect(put({ stdio: ['ignore'] } as never, 'both', { isPutWhateverCtrlCAsks: false })).toEqual({
      stdio: ['ignore', undefined, undefined, NUL],
    })
    expect(put({ stdio: ['ignore', 'pipe', 'pipe', 'pipe'] }, 'both', { isPutWhateverCtrlCAsks: false })).toEqual({
      stdio: ['ignore', 'pipe', 'pipe', 'pipe', NUL],
    })
    // Both given: left to execa to throw for
    expect(put({ stdio: 'pipe', stdout: 'ignore' }, 'both', { isPutWhateverCtrlCAsks: false })).toEqual({
      stdio: ['pipe', 'pipe', 'pipe', NUL],
      stdout: 'ignore',
    })
    expect(fs.openSync).toHaveBeenCalledExactlyOnceWith('\\\\.\\NUL', 'r')
  })
})
