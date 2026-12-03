import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import getTaskkillFile from './getTaskkillFile'
import { it } from 'vitest'
import { vi } from 'vitest'

describe(getTaskkillFile.name, () => {
  afterEach(() => vi.unstubAllEnvs())

  it('should give the full path in the Windows folder, when it is known', () => {
    vi.stubEnv('SystemRoot', 'C:\\Windows')
    expect(getTaskkillFile()).toBe('C:\\Windows\\System32\\taskkill.exe')
  })

  it('should give the name alone, to be found on the PATH, when it is not', () => {
    vi.stubEnv('SystemRoot', undefined)
    expect(getTaskkillFile()).toBe('taskkill.exe')
  })
})
