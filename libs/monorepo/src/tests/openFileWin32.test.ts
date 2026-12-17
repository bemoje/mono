import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoRootDirpath } from '../getRepoRootDirpath'
import { it } from 'vitest'
import { openFileWin32 } from '../openFileWin32'
import { runPwshCommand } from '@bemoje/run/runPwshCommand'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runPwshCommand', () => {
  return {
    runPwshCommand: vi.fn(async () => {
      return { exitCode: 0 }
    }),
  }
})

describe(openFileWin32.name, () => {
  it('should open the file with Start-Process, in the repo root by default', async () => {
    await openFileWin32('.dist/coverage/index.html')
    expect(runPwshCommand).toHaveBeenLastCalledWith('Start-Process $args[0]', ['.dist/coverage/index.html'], {
      cwd: getRepoRootDirpath(),
    })
  })

  it('should run in the cwd given, and pass the other options on', async () => {
    await openFileWin32('http://127.0.0.1:5917/', { cwd: 'elsewhere', timeout: 5 })
    expect(runPwshCommand).toHaveBeenLastCalledWith('Start-Process $args[0]', ['http://127.0.0.1:5917/'], {
      cwd: 'elsewhere',
      timeout: 5,
    })
  })
})
