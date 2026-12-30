import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { isHeldInHiddenConsoleOnWindows } from '../../src/internal/isHeldInHiddenConsoleOnWindows'
import { it } from 'vitest'
import { platform } from '../../src/internal/platform'
import { vi } from 'vitest'

describe(isHeldInHiddenConsoleOnWindows.name, () => {
  const { execPath } = process
  afterEach(() => {
    process.execPath = execPath
    vi.restoreAllMocks()
  })

  it('should hold a detached child, not one with a window or an IPC channel', () => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    process.execPath = 'C:\\nodejs\\Node.exe'
    for (const [options, isHeld] of [
      [{ detached: true }, true],
      [{ detached: true, ipc: false }, true],
      [{ detached: true, windowsHide: true }, true],
      [{}, false],
      [{ detached: false }, false],
      [{ detached: true, windowsHide: false }, false],
      [{ detached: true, ipc: true }, false],
      [{ detached: true, ipcInput: 'x' }, false],
      [{ detached: true, gracefulCancel: true }, false],
    ] as const) {
      expect([options, isHeldInHiddenConsoleOnWindows(options)]).toEqual([options, isHeld])
    }
  })

  it('should hold none off Windows, or by a program that is not node, which would run itself', () => {
    const isWindows = vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    process.execPath = 'C:\\app\\app.exe'
    expect(isHeldInHiddenConsoleOnWindows({ detached: true })).toBe(false)
    process.execPath = 'C:\\nodejs\\node.exe'
    isWindows.mockReturnValue(false)
    expect(isHeldInHiddenConsoleOnWindows({ detached: true })).toBe(false)
  })
})
