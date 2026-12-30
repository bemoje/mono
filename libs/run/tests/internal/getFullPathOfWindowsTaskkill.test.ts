import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getFullPathOfWindowsTaskkill } from '../../src/internal/getFullPathOfWindowsTaskkill'
import { it } from 'vitest'
import { vi } from 'vitest'

describe(getFullPathOfWindowsTaskkill.name, () => {
  afterEach(() => {
    return vi.unstubAllEnvs()
  })

  it('should give the full path in the Windows directory, when it is known', () => {
    vi.stubEnv('SystemRoot', 'C:\\Windows')
    expect(getFullPathOfWindowsTaskkill()).toBe('C:\\Windows\\System32\\taskkill.exe')
  })

  it('should give the name alone, to be found on the PATH, when it is not', () => {
    vi.stubEnv('SystemRoot', undefined)
    expect(getFullPathOfWindowsTaskkill()).toBe('taskkill.exe')
  })
})
