import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getAppDataPath } from '../src/getAppDataPath'
import { getOS } from '../src/getOS'
import { it } from 'vitest'
import os from 'os'
import { vi } from 'vitest'

vi.mock('../src/getOS', () => {
  return {
    getOS: vi.fn(() => {
      return 'windows'
    }),
  }
})
const getOSMock = vi.mocked(getOS)

describe(getAppDataPath.name, () => {
  const originalAppData = process.env.APPDATA

  afterEach(() => {
    process.env.APPDATA = originalAppData
    getOSMock.mockReturnValue('windows')
    vi.restoreAllMocks()
  })

  it('returns an appdata path', () => {
    expect(typeof getAppDataPath()).toBe('string')
    expect(getAppDataPath('myapp').endsWith('myapp')).toBe(true)
    expect(getAppDataPath('myapp', 'dir').endsWith('dir')).toBe(true)
  })

  describe('when APPDATA env is not set', () => {
    it('should resolve windows path', () => {
      delete process.env.APPDATA
      getOSMock.mockReturnValue('windows')
      const result = getAppDataPath()
      expect(result).toContain('AppData')
    })

    it('should resolve osx path', () => {
      delete process.env.APPDATA
      getOSMock.mockReturnValue('osx')
      const result = getAppDataPath()
      expect(result).toContain('Application Support')
    })

    it('should resolve linux path', () => {
      delete process.env.APPDATA
      getOSMock.mockReturnValue('linux')
      const result = getAppDataPath()
      expect(result).toContain('.config')
    })

    it('should throw for unknown OS', () => {
      delete process.env.APPDATA
      getOSMock.mockReturnValue('unknown')
      expect(() => {
        return getAppDataPath()
      }).toThrow('Could not find an appropriate app data path')
    })
  })

  it('should handle paths[0] equal to homedir', () => {
    vi.spyOn(os, 'homedir').mockReturnValue('/home/me')
    process.env.APPDATA = '/data'
    expect(getAppDataPath('/home/me', 'sub')).toBe('/data/home/me/sub')
  })
})
