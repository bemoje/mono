import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runFile } from '@bemoje/run/runFile'
import { ts } from '../lib/ts'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runFile', () => {
  return {
    runFile: vi.fn(async () => {
      return { exitCode: 0 }
    }),
  }
})

describe(ts.name, () => {
  it('should run the file with the env file, the pretty stack trace and the options given', async () => {
    await ts('some/file.ts', ['one', 'two'], { stdout: 'inherit', nodeOptions: ['--inspect'] })
    expect(runFile).toHaveBeenLastCalledWith('some/file.ts', ['one', 'two'], {
      stdout: 'inherit',
      nodeOptions: [
        '--env-file-if-exists=.env',
        '--import',
        './apps/devkit/enablePrettyStackTrace.ts',
        '--inspect',
      ],
    })
  })

  it('should run with no arguments and no options of its own', async () => {
    await ts('some/file.ts')
    expect(runFile).toHaveBeenLastCalledWith('some/file.ts', [], {
      nodeOptions: ['--env-file-if-exists=.env', '--import', './apps/devkit/enablePrettyStackTrace.ts'],
    })
  })
})
