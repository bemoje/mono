import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { renderAppCommands } from '../../../src/lib/readme/renderAppCommands'
import { runProgram } from '@bemoje/run/runProgram'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { mkdtemp: vi.fn(), rm: vi.fn() } }
})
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
  })

  it('should hand the app the empty directory for its data and home, and remove it', async () => {
    vi.mocked(runProgram).mockResolvedValue({ stdout: 'the help' } as never)

    await expect(renderAppCommands('apps/tool')).resolves.toBe('the help')

    expect(runProgram).toHaveBeenCalledExactlyOnceWith(
      process.execPath,
      ['--import', 'tsx', expect.stringContaining('printCommandsHelp.ts'), 'apps/tool/src/cli.ts'],
      expect.objectContaining({ env: { APPDATA: '/tmp/empty', HOME: '/tmp/empty', USERPROFILE: '/tmp/empty' } })
    )
    expect(fs.rm).toHaveBeenCalledWith('/tmp/empty', { recursive: true, force: true })
  })

  it('should remove the directory also when the app fails', async () => {
    vi.mocked(runProgram).mockRejectedValue(new Error('no cli'))

    await expect(renderAppCommands('apps/tool')).rejects.toThrow('no cli')
    expect(fs.rm).toHaveBeenCalledWith('/tmp/empty', { recursive: true, force: true })
  })
})
