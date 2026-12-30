import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { isGuiProgram } from '../../src/internal/isGuiProgram'
import { it } from 'vitest'
import { platform } from '../../src/internal/platform'
import { showWindowOfGuiProgramOnWindows } from '../../src/internal/showWindowOfGuiProgramOnWindows'
import { vi } from 'vitest'

vi.mock('../../src/internal/isGuiProgram')

describe(showWindowOfGuiProgramOnWindows.name, () => {
  beforeEach(() => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    vi.mocked(isGuiProgram).mockReturnValue(true)
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should not hide a GUI program, and leave the options given as they are', () => {
    const options = { detached: true }
    expect(showWindowOfGuiProgramOnWindows('C:\\app.exe', options)).toEqual({ detached: true, windowsHide: false })
    expect(showWindowOfGuiProgramOnWindows('C:\\APP.COM', {})).toEqual({ windowsHide: false })
    expect(options).toEqual({ detached: true })
  })

  it('should leave any other program hidden', () => {
    vi.mocked(isGuiProgram).mockReturnValue(false)
    expect(showWindowOfGuiProgramOnWindows('C:\\git.exe', {})).toEqual({})
  })

  it('should keep what the caller gave, and read no program for it', () => {
    vi.mocked(isGuiProgram).mockClear()
    for (const windowsHide of [true, false]) {
      expect(showWindowOfGuiProgramOnWindows('C:\\app.exe', { windowsHide })).toEqual({ windowsHide })
    }
    expect(isGuiProgram).not.toHaveBeenCalled()
  })

  it('should leave what cmd.exe starts hidden, as its console would show, and other systems as they are', () => {
    expect(showWindowOfGuiProgramOnWindows('C:\\app.cmd', {})).toEqual({})
    expect(showWindowOfGuiProgramOnWindows('C:\\saver.scr', {})).toEqual({})
    expect(showWindowOfGuiProgramOnWindows('app.exe', { shell: true })).toEqual({ shell: true })
    vi.mocked(platform.isWindows).mockReturnValue(false)
    expect(showWindowOfGuiProgramOnWindows('/app.exe', {})).toEqual({})
  })
})
