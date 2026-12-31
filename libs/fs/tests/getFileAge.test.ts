import { beforeEach } from 'vitest'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getFileAge } from '../src/getFileAge'
import { it } from 'vitest'
import { vi } from 'vitest'

const mockStat = vi.fn()

const NOW = 1_000_000

vi.mock('fs-extra', () => {
  return {
    default: {
      stat: (...args: any[]) => {
        return mockStat(...args)
      },
    },
    stat: (...args: any[]) => {
      return mockStat(...args)
    },
  }
})

describe(getFileAge.name, () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('should return the age of a file in milliseconds using ctimeMs', async () => {
    mockStat.mockResolvedValueOnce({ ctimeMs: NOW - 100, birthtimeMs: NOW - 200, mtimeMs: NOW - 300 })
    const age = await getFileAge('test-file')
    expect(age).toBe(100)
  })

  it('should fall back to birthtimeMs when ctimeMs is 0', async () => {
    mockStat.mockResolvedValueOnce({ ctimeMs: 0, birthtimeMs: NOW - 100, mtimeMs: NOW - 200 })
    const age = await getFileAge('any')
    expect(age).toBe(100)
  })

  it('should fall back to mtimeMs when ctimeMs and birthtimeMs are 0', async () => {
    mockStat.mockResolvedValueOnce({ ctimeMs: 0, birthtimeMs: 0, mtimeMs: NOW - 100 })
    const age = await getFileAge('any')
    expect(age).toBe(100)
  })
})
