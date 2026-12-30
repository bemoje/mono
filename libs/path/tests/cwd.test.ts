import { cwd } from '../src/cwd'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'

describe(cwd.name, () => {
  it('should join paths starting from process.cwd()', () => {
    const mockCwd = '/mocked/current/directory'
    const paths = ['directory', 'file.txt']
    vi.spyOn(process, 'cwd').mockReturnValue(mockCwd)
    const joinSafeSpy = vi.spyOn(upath, 'joinSafe')
    const result = cwd(...paths)
    expect(joinSafeSpy).toHaveBeenCalledWith(mockCwd, ...paths)
    expect(result).toBe(upath.joinSafe(mockCwd, ...paths))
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
    const singlePath = 'directory'
    vi.spyOn(process, 'cwd').mockReturnValue(mockCwd)
    const result = cwd(singlePath)
    expect(result).toBe(upath.joinSafe(mockCwd, singlePath))
    vi.restoreAllMocks()
  })

  it('should handle multiple paths', () => {
    const mockCwd = '/mocked/current/directory'
    const paths = ['directory1', 'directory2', 'file.txt']
    vi.spyOn(process, 'cwd').mockReturnValue(mockCwd)
    const result = cwd(...paths)
    expect(result).toBe(upath.joinSafe(mockCwd, ...paths))
    vi.restoreAllMocks()
  })
})
