import { CheckFailedError } from './CheckFailedError'
import { afterEach } from 'vitest'
import { checkFailureToExitCode } from './checkFailureToExitCode'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(checkFailureToExitCode.name, () => {
  afterEach(() => {
    process.exitCode = undefined
  })

  it('should leave the exit code alone when the check passes', async () => {
    await checkFailureToExitCode(async () => {})
    expect(process.exitCode).toBeUndefined()
  })

  it('should set the exit code to 1 when the check failed, and throw nothing', async () => {
    await expect(
      checkFailureToExitCode(async () => {
        throw new CheckFailedError('it failed')
      })
    ).resolves.toBeUndefined()
    expect(process.exitCode).toBe(1)
  })

  it('should set the exit code that the error has', async () => {
    await checkFailureToExitCode(async () => {
      throw new CheckFailedError('it failed', 2)
    })
    expect(process.exitCode).toBe(2)
  })

  it('should give the failure to onFailure before it sets the exit code, but not any other error', async () => {
    const seen: unknown[] = []
    const onFailure = (error: CheckFailedError) => seen.push(error.message, process.exitCode)
    await checkFailureToExitCode(async () => {
      throw new CheckFailedError('it failed')
    }, onFailure)
    await expect(
      checkFailureToExitCode(async () => {
        throw new Error('it crashed')
      }, onFailure)
    ).rejects.toThrow('it crashed')
    await checkFailureToExitCode(async () => {}, onFailure)
    expect(seen).toEqual(['it failed', undefined])
  })

  it('should throw on any other error, and leave the exit code alone', async () => {
    await expect(
      checkFailureToExitCode(async () => {
        throw new Error('it crashed')
      })
    ).rejects.toThrow('it crashed')
    expect(process.exitCode).toBeUndefined()
  })
})

describe(CheckFailedError.name, () => {
  it('should be an Error with a name of its own', () => {
    const error = new CheckFailedError('it failed')
    expect(error).toBeInstanceOf(Error)
    expect(error.name).toBe('CheckFailedError')
    expect(error.message).toBe('it failed')
    expect(error.exitCode).toBe(1)
    expect(new CheckFailedError('it failed', 2).exitCode).toBe(2)
  })
})
