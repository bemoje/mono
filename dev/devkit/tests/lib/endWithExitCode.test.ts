import { CheckFailedError } from '../../src/lib/CheckFailedError'
import { ExecaError } from '@bemoje/run/ExecaError'
import type { RunContext } from '@bemoje/cli/RunContext'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { endWithExitCode } from '../../src/lib/endWithExitCode'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

describe(endWithExitCode.name, () => {
  const logger = { error: vi.fn() }
  const ctx = { logger } as unknown as RunContext
  afterEach(() => {
    vi.clearAllMocks()
    process.exitCode = undefined
  })

  it('should set the exit code of a CheckFailedError', async () => {
    await endWithExitCode(ctx, () => {
      return Promise.reject(new CheckFailedError('2 files are not covered', 4))
    })
    expect(process.exitCode).toBe(4)
    await endWithExitCode(ctx, () => {
      return Promise.reject(new CheckFailedError('plain'))
    })
    expect(process.exitCode).toBe(1)
  })

  it('should take the exit code of a tool that failed', async () => {
    // A run that failed has this shape: what is under test is how a middleware reads it, not execa
    const failed = Object.assign(Object.create(ExecaError.prototype) as ExecaError, {
      command: 'eslint .',
      exitCode: 2,
      failed: true,
    })
    await endWithExitCode(ctx, () => {
      return Promise.reject(failed)
    })
    expect(process.exitCode).toBe(2)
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
