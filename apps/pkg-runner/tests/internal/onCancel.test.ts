import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'
import { createSelectionEnv } from '../../src/internal/createSelectionEnv'
import { onCancel } from '../../src/internal/onCancel'
import { runProgram } from '@bemoje/run/runProgram'

vi.mock('@bemoje/run/runProgram', () => {
  return { runProgram: vi.fn() }
})

describe(onCancel.name, () => {
  const argv = process.argv
  const exitCode = process.exitCode
  const prompt = { userInput: 'de', selectedValues: ['lint,fix'] } as never

  beforeEach(() => {
    process.argv = ['node', 'pkg-runner', '--watch', '']
    vi.spyOn(process, 'exit').mockImplementation(() => {
      return undefined as never
    })
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    process.argv = argv
    process.exitCode = exitCode
    vi.restoreAllMocks()
    vi.clearAllMocks()
  })

  it('should restart with the same arguments, and hand the selection on', async () => {
    vi.mocked(runProgram).mockResolvedValue({ exitCode: 0 } as never)
    await onCancel(prompt)
    expect(runProgram).toHaveBeenCalledWith(process.execPath, ['pkg-runner', '--watch', ''], {
      stdio: 'inherit',
      reject: false,
      env: createSelectionEnv(['lint,fix']),
    })
    expect(process.exit).toHaveBeenCalledWith(0)
  })

  it('should say why it could not restart', async () => {
    vi.mocked(runProgram).mockImplementation(() => {
      throw new Error('command line too long')
    })
    await onCancel(prompt)
    expect(console.error).toHaveBeenCalledWith('command line too long')
    expect(process.exit).toHaveBeenCalledWith(1)
  })
})
