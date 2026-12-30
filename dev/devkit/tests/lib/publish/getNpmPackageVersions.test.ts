import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getNpmPackageVersions } from '../../../src/lib/publish/getNpmPackageVersions'
import { it } from 'vitest'
import { runNpm } from '@bemoje/run/runNpm'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runNpm', () => {
  return { runNpm: vi.fn() }
})

const npmSays = (stdout: string, exitCode = 0, stderr = '') => {
  return vi.mocked(runNpm).mockResolvedValueOnce({ failed: exitCode !== 0, exitCode, stdout, stderr } as never)
}

describe(getNpmPackageVersions.name, () => {
  afterEach(() => {
    return vi.mocked(runNpm).mockReset()
  })

  it('should give every version npm has', async () => {
    npmSays('[\n  "1.0.0",\n  "1.0.1"\n]\n')
    expect(await getNpmPackageVersions('@fix/a')).toEqual(['1.0.0', '1.0.1'])
    expect(vi.mocked(runNpm).mock.calls[0]).toEqual([
      ['view', '@fix/a', 'versions', '--json', '--workspaces=false'],
      { reject: false },
    ])
  })

  it('should give no versions when npm has no package of that name', async () => {
    npmSays('{"error":{"code":"E404"}}', 1, 'npm error code E404')
    expect(await getNpmPackageVersions('@fix/never-published')).toEqual([])
  })

  it('should throw when npm cannot be asked', async () => {
    npmSays('', 1, 'npm error code ENOTFOUND')
    await expect(getNpmPackageVersions('@fix/a')).rejects.toThrow(
      'Could not ask npm which versions of @fix/a are published.\nnpm error code ENOTFOUND'
    )
  })
})
