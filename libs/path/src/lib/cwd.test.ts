import { cwd } from './cwd'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

describe(cwd.name, () => {
  it('should join paths starting from process.cwd()', () => {
    const mockCwd = '/mocked/current/directory'
    const paths = ['folder', 'file.txt']
    vi.spyOn(process, 'cwd').mockReturnValue(mockCwd)
    const result = cwd(...paths)
    expect(result).toBe('/mocked/current/directory/folder/file.txt')
    vi.restoreAllMocks()
  })

  it('should handle no additional paths', () => {
    const mockCwd = '/mocked/current/directory'
    vi.spyOn(process, 'cwd').mockReturnValue(mockCwd)
    const result = cwd()
    expect(result).toBe(mockCwd)
    vi.restoreAllMocks()
  })

  it('should handle a single path', () => {
    const mockCwd = '/mocked/current/directory'
    const singlePath = 'folder'
    vi.spyOn(process, 'cwd').mockReturnValue(mockCwd)
    const result = cwd(singlePath)
    expect(result).toBe('/mocked/current/directory/folder')
    vi.restoreAllMocks()
  })

  it('should handle multiple paths', () => {
    const mockCwd = '/mocked/current/directory'
    const paths = ['folder1', 'folder2', 'file.txt']
    vi.spyOn(process, 'cwd').mockReturnValue(mockCwd)
    const result = cwd(...paths)
    expect(result).toBe('/mocked/current/directory/folder1/folder2/file.txt')
    vi.restoreAllMocks()
  })

  it('should keep the case of the drive letter, and not go above the root of the drive', () => {
    vi.spyOn(process, 'cwd').mockReturnValue('c:\\Users\\Me')
    expect(cwd('x')).toBe('c:/Users/Me/x')
    expect(cwd('..', '..', '..')).toBe('c:/')
    vi.restoreAllMocks()
  })
})
