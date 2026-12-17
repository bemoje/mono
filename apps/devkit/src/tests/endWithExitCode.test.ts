import { CheckFailedError } from '../lib/CheckFailedError'
import type { RunContext } from '@bemoje/cli/RunContext'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { endWithExitCode } from '../lib/endWithExitCode'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runProgram } from '@bemoje/run/runProgram'
import { vi } from 'vitest'

describe(endWithExitCode.name, () => {
  const logger = { error: vi.fn() }
  const ctx = { logger } as unknown as RunContext
  afterEach(() => {
    vi.clearAllMocks()
    process.exitCode = undefined
  })

  /** What a tool that exits with `code` makes `await` throw; `padding` makes its command line longer. */
  const failureOfTool = async (code: number, padding = ''): Promise<unknown> => {
    try {
      await runProgram('node', ['-e', `process.exit(${code})`, ...(padding ? [padding] : [])])
    } catch (error) {
      return error
    }
    throw new Error('the tool did not fail')
  }

  it('should set the exit code of a tool that failed and print one line of its command and how it failed', async () => {
    const failure = await failureOfTool(3)
    await endWithExitCode(ctx, () => {
      return Promise.reject(failure)
    })
    expect(process.exitCode).toBe(3)
    expect(logger.error).toHaveBeenCalledTimes(1)
    expect(logger.error).toHaveBeenCalledWith('node -e process.exit(3) failed with exit code 3')
  })

  it('should cut the command of a tool that failed where it is longer than 100 characters', async () => {
    const failure = await failureOfTool(2, 'x'.repeat(200))
    await endWithExitCode(ctx, () => {
      return Promise.reject(failure)
    })
    const [line] = logger.error.mock.lastCall as [string]
    expect(line).toBe(
      `node -e process.exit(2) ${'x'.repeat(100 - 'node -e process.exit(2) '.length)}... failed with exit code 2`
    )
    expect(process.exitCode).toBe(2)
  })

  it('should set the exit code of a CheckFailedError and print its message', async () => {
    await endWithExitCode(ctx, () => {
      return Promise.reject(new CheckFailedError('2 files are not covered', 4))
    })
    expect(process.exitCode).toBe(4)
    expect(logger.error).toHaveBeenCalledWith('2 files are not covered')
    await endWithExitCode(ctx, () => {
      return Promise.reject(new CheckFailedError('plain'))
    })
    expect(process.exitCode).toBe(1)
  })

  it('should pass on any other error, as an Error, and leave the exit code alone', async () => {
    const boom = new TypeError('boom')
    await expect(
      endWithExitCode(ctx, () => {
        return Promise.reject(boom)
      })
    ).rejects.toBe(boom)
    await expect(
      endWithExitCode(ctx, () => {
        // What is under test is a rejection that is no Error
        // eslint-disable-next-line prefer-promise-reject-errors
        return Promise.reject('not an error')
      })
    ).rejects.toThrow('not an error')
    expect(process.exitCode).toBeUndefined()
    expect(logger.error).not.toHaveBeenCalled()
  })

  it('should leave the exit code as it is when the command passes', async () => {
    const next = vi.fn(async () => {})
    await endWithExitCode(ctx, next)
    expect(next).toHaveBeenCalledTimes(1)
    expect(process.exitCode).toBeUndefined()
    expect(logger.error).not.toHaveBeenCalled()
  })
})
