import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getNpmPackageVersions } from '../../../src/lib/publish/getNpmPackageVersions'
import { it } from 'vitest'
import { vi } from 'vitest'
import { waitUntilNpmPublishUpdatesRegistry } from '../../../src/lib/publish/waitUntilNpmPublishUpdatesRegistry'

vi.mock('../../../src/lib/publish/getNpmPackageVersions')

describe(waitUntilNpmPublishUpdatesRegistry.name, () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.resetAllMocks()
  })

  it('should ask again at the interval until npm serves the version', async () => {
    vi.mocked(getNpmPackageVersions)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce(['1.0.0'])
      .mockResolvedValue(['1.0.0', '1.0.1'])
    const waiting = waitUntilNpmPublishUpdatesRegistry('@fix/a', '1.0.1', { intervalMs: 1000 })
    await vi.advanceTimersByTimeAsync(2000)
    await waiting
    expect(getNpmPackageVersions).toHaveBeenCalledTimes(3)
  })

  it('should throw naming the package, the version and the wait once the timeout has passed', async () => {
    vi.mocked(getNpmPackageVersions).mockResolvedValue(['1.0.0'])
    const waiting = waitUntilNpmPublishUpdatesRegistry('@fix/a', '1.0.1', { timeoutMs: 3000, intervalMs: 1000 })
    const rejection = expect(waiting).rejects.toThrow('@fix/a@1.0.1 was not served by npm after waiting 3 seconds')
    await vi.advanceTimersByTimeAsync(5000)
    await rejection
    expect(getNpmPackageVersions).toHaveBeenCalledTimes(4)
  })
})
