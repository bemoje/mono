import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import { renderAppCommands } from '../../../src/lib/readme/renderAppCommands'
import { runProgram } from '@bemoje/run/runProgram'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { mkdtemp: vi.fn() } }
})
vi.mock('@bemoje/fs/removeWhenFree')
vi.mock('@bemoje/run/runProgram')
vi.mock('../../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})

describe(renderAppCommands.name, () => {
  beforeEach(() => {
    vi.mocked(fs.mkdtemp).mockResolvedValue('/tmp/empty' as never)
  })
  afterEach(() => {
    vi.resetAllMocks()
    vi.unstubAllEnvs()
  })

  it('should hand the app the empty directory for its data and home, and remove it', async () => {
    vi.mocked(runProgram).mockResolvedValue({ stdout: 'the help' } as never)

    await expect(renderAppCommands('apps/tool')).resolves.toBe('the help')

    expect(runProgram).toHaveBeenCalledExactlyOnceWith(
      process.execPath,
      ['--import', 'tsx', expect.stringContaining('printCommandsHelp.ts'), 'apps/tool/src/cli.ts'],
      expect.objectContaining({
        env: expect.objectContaining({ APPDATA: '/tmp/empty', HOME: '/tmp/empty', USERPROFILE: '/tmp/empty' }),
      })
    )
    expect(removeWhenFree).toHaveBeenCalledWith('/tmp/empty')
  })

  it('should hand the app no variable of this process but those node needs', async () => {
    vi.stubEnv('SystemRoot', 'the root')
    for (const name of ['TOOL_DEBUG', 'FORCE_COLOR', 'XDG_CONFIG_HOME', 'NODE_OPTIONS']) {
      vi.stubEnv(name, '1')
    }
    vi.mocked(runProgram).mockResolvedValue({ stdout: '' } as never)

    await renderAppCommands('apps/tool')

    const { env, extendEnv } = vi.mocked(runProgram).mock.calls[0][2]!
    expect(extendEnv).toBe(false)
    expect(env).toHaveProperty('SystemRoot', 'the root')
    expect(['APPDATA', 'HOME', 'USERPROFILE', 'SystemRoot', 'TEMP', 'TMP', 'TMPDIR']).toEqual(
      expect.arrayContaining(Object.keys(env!))
    )
  })

  it('should remove the directory also when the app fails', async () => {
    vi.mocked(runProgram).mockRejectedValue(new Error('no cli'))

    await expect(renderAppCommands('apps/tool')).rejects.toThrow('no cli')
    expect(removeWhenFree).toHaveBeenCalledWith('/tmp/empty')
  })
})
