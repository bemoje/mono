import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getPublishedVersion } from './getPublishedVersion'
import { it } from 'vitest'
import { runChild } from '../run/runChild'
import { vi } from 'vitest'

vi.mock('../run/runChild', () => ({ runChild: vi.fn() }))

const npmSays = (stdout: string, exitCode = 0, stderr = '') =>
  vi.mocked(runChild).mockResolvedValueOnce({ exitCode, stdout, stderr, output: `${stdout}${stderr}` })

describe(getPublishedVersion.name, () => {
  afterEach(() => vi.mocked(runChild).mockReset())

  it('should ask npm for the latest version of a package', async () => {
    npmSays('1.2.3\n')
    expect(await getPublishedVersion('@fix/a')).toBe('1.2.3')
    expect(vi.mocked(runChild).mock.calls[0].slice(0, 2)).toEqual([
      'npm',
      ['view', '@fix/a', 'version', '--workspaces=false'],
    ])
  })

  it('should ask npm for one version, and give nothing when npm does not have it', async () => {
    npmSays('1.0.0\n')
    npmSays('')
    expect(await getPublishedVersion('@fix/a', '1.0.0')).toBe('1.0.0')
    expect(await getPublishedVersion('@fix/a', '9.9.9')).toBeUndefined()
    expect(vi.mocked(runChild).mock.calls[1][1]).toEqual(['view', '@fix/a@9.9.9', 'version', '--workspaces=false'])
  })

  it('should give nothing when npm has no package of that name', async () => {
    npmSays('', 1, 'npm error code E404')
    expect(await getPublishedVersion('@fix/never-published')).toBeUndefined()
  })

  it('should throw when npm cannot be asked', async () => {
    npmSays('', 1, 'npm error code ENOTFOUND')
    await expect(getPublishedVersion('@fix/a')).rejects.toThrow(
      'Could not ask npm which version of @fix/a is published.\nnpm error code ENOTFOUND'
    )
  })

  it('should throw when npm cannot be started', async () => {
    vi.mocked(runChild).mockRejectedValueOnce(new Error('spawn npm ENOENT'))
    await expect(getPublishedVersion('@fix/a')).rejects.toThrow('Could not ask npm')
  })
})
