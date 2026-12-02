import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { onTestFinished } from 'vitest'
import { toCwdRelative } from './toCwdRelative'
import { vi } from 'vitest'

describe(toCwdRelative.name, () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('examples', () => {
    expect(() => {
      // Mock process.cwd() for consistent testing
      const mockCwd = '/home/user/project'
      vi.spyOn(process, 'cwd').mockReturnValue(mockCwd)

      const result = toCwdRelative('/home/user/project/src/file.ts')
      // Should return relative path from cwd to the file
      expect(result).toBe('src/file.ts')

      vi.restoreAllMocks()
    }).not.toThrow()
  })

  it('should return relative path from process.cwd() to given path', () => {
    vi.spyOn(process, 'cwd').mockReturnValue('/home/user/project')
    expect(toCwdRelative('/home/user/project/src/components/Button.tsx')).toBe('src/components/Button.tsx')
  })

  it('should handle paths outside the current directory', () => {
    vi.spyOn(process, 'cwd').mockReturnValue('/home/user/project')
    expect(toCwdRelative('/home/user/other-project/file.ts')).toBe('../other-project/file.ts')
  })

  it('should handle same directory paths', () => {
    vi.spyOn(process, 'cwd').mockReturnValue('/home/user/project')
    expect(toCwdRelative('/home/user/project')).toBe('')
  })

  describe('on Windows', () => {
    const onWindows = () => setPlatform('win32')

    it('should not tell paths apart by the case of their letters', () => {
      onWindows()
      vi.spyOn(process, 'cwd').mockReturnValue('C:\\Users\\Me')
      expect(toCwdRelative('c:/users/me/x')).toBe('x')
      expect(toCwdRelative('C:/USERS/other')).toBe('../other')
      expect(toCwdRelative('C:/Users/Me')).toBe('')
    })

    it('should take a path from the root to be on the drive of the working directory', () => {
      onWindows()
      vi.spyOn(process, 'cwd').mockReturnValue('C:\\Users\\Me')
      expect(toCwdRelative('/x')).toBe('../../x')
      expect(toCwdRelative('C:/')).toBe('../..')
    })

    it('should resolve a relative path against the working directory', () => {
      onWindows()
      vi.spyOn(process, 'cwd').mockReturnValue('C:\\Users\\Me')
      expect(toCwdRelative('x')).toBe('x')
      expect(toCwdRelative('../y')).toBe('../y')
    })

    it('should return the whole path when it is on another drive or a UNC path', () => {
      onWindows()
      vi.spyOn(process, 'cwd').mockReturnValue('C:\\Users\\Me')
      expect(toCwdRelative('D:/y')).toBe('D:/y')
      expect(toCwdRelative('d:/y')).toBe('d:/y')
      expect(toCwdRelative('//server/share/x')).toBe('//server/share/x')
    })

    it('should resolve a path relative to a drive against the working directory on that drive, or the root of another', () => {
      onWindows()
      vi.spyOn(process, 'cwd').mockReturnValue('C:\\Users\\Me')
      expect(toCwdRelative('C:a')).toBe('a')
      expect(toCwdRelative('c:a/b')).toBe('a/b')
      expect(toCwdRelative('D:y')).toBe('D:/y')
      vi.spyOn(process, 'cwd').mockReturnValue('/home/user/project')
      expect(toCwdRelative('C:a')).toBe('C:/a')
    })

    it('should work from the root of a drive', () => {
      onWindows()
      vi.spyOn(process, 'cwd').mockReturnValue('C:\\')
      expect(toCwdRelative('C:/a')).toBe('a')
      expect(toCwdRelative('c:/a/b')).toBe('a/b')
      expect(toCwdRelative('/a')).toBe('a')
    })
  })

  describe('on other platforms', () => {
    it('should tell paths apart by the case of their letters', () => {
      setPlatform('linux')
      vi.spyOn(process, 'cwd').mockReturnValue('/home/Me')
      expect(toCwdRelative('/home/me/x')).toBe('../me/x')
    })
  })
})

function setPlatform(platform: NodeJS.Platform) {
  const descriptor = Object.getOwnPropertyDescriptor(process, 'platform')!
  Object.defineProperty(process, 'platform', { ...descriptor, value: platform })
  onTestFinished(() => {
    Object.defineProperty(process, 'platform', descriptor)
  })
}
