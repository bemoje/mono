import { afterEach } from 'vitest'
import cp from 'node:child_process'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getPublishedVersion } from './getPublishedVersion'
import { it } from 'vitest'
import { vi } from 'vitest'

const npmFails = (stderr: string) =>
  vi.spyOn(cp, 'execSync').mockImplementation(() => {
    throw Object.assign(new Error('npm failed'), { stderr })
  })

describe(getPublishedVersion.name, () => {
  afterEach(() => vi.restoreAllMocks())

  it('should ask npm for the latest version of a package', () => {
    vi.spyOn(cp, 'execSync').mockReturnValue('1.2.3\n' as never)
    expect(getPublishedVersion('@fix/a')).toBe('1.2.3')
    expect(vi.mocked(cp.execSync).mock.calls[0][0]).toBe('npm view @fix/a version --workspaces=false')
  })

  it('should ask npm for one version, and give nothing when npm does not have it', () => {
    vi.spyOn(cp, 'execSync')
      .mockReturnValueOnce('1.0.0\n' as never)
      .mockReturnValueOnce('' as never)
    expect(getPublishedVersion('@fix/a', '1.0.0')).toBe('1.0.0')
    expect(getPublishedVersion('@fix/a', '9.9.9')).toBeUndefined()
    expect(vi.mocked(cp.execSync).mock.calls[1][0]).toBe('npm view @fix/a@9.9.9 version --workspaces=false')
  })

  it('should give nothing when npm has no package of that name', () => {
    npmFails('npm error code E404')
    expect(getPublishedVersion('@fix/never-published')).toBeUndefined()
  })

  it('should throw when npm cannot be asked', () => {
    npmFails('npm error code ENOTFOUND')
    expect(() => getPublishedVersion('@fix/a')).toThrow('Could not ask npm which version of @fix/a is published.')
  })

  it('should throw when npm fails without saying why', () => {
    vi.spyOn(cp, 'execSync').mockImplementation(() => {
      throw new Error('spawn npm ENOENT')
    })
    expect(() => getPublishedVersion('@fix/a')).toThrow('Could not ask npm')
  })
})
