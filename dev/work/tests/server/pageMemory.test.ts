import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { minutesToMs } from '@bemoje/date/minutesToMs'
import { onTestFinished } from 'vitest'
import { pageMemory } from '../../src/server/pageMemory'
import { vi } from 'vitest'

/** A memory on a clock of the test's own, with a maker that gives 1, then 2, and so on. */
function memoryOnFakeClock() {
  vi.useFakeTimers()
  const memory = pageMemory(() => {})
  onTestFinished(() => {
    memory.close()
    vi.useRealTimers()
  })
  let made = 0
  const recall = (stamp: string | undefined) => {
    return memory.recall('key', stamp, async () => {
      return ++made
    })
  }
  return { memory, recall }
}

describe(pageMemory.name, () => {
  it('should give what it kept while the stamp is the same, and make it anew for another or for none', async () => {
    const { recall } = memoryOnFakeClock()

    expect([await recall('a'), await recall('a'), await recall('b'), await recall('b')]).toEqual([1, 1, 2, 2])
    // With none it is not kept, and what was kept before is let go
    expect([await recall(undefined), await recall(undefined), await recall('b')]).toEqual([3, 4, 5])
  })

  it('should keep nothing that was rejected, and nothing longer than ten minutes', async () => {
    const { memory, recall } = memoryOnFakeClock()
    const failing = () => {
      return memory.recall('failing', 'a', () => {
        return Promise.reject(new Error('git failed'))
      })
    }

    await expect(failing()).rejects.toThrow('git failed')
    await expect(
      memory.recall('failing', 'a', async () => {
        return 'made'
      })
    ).resolves.toBe('made')

    await expect(recall('a')).resolves.toBe(1)
    vi.advanceTimersByTime(minutesToMs(10) - 1)
    await expect(recall('a')).resolves.toBe(1)
    vi.advanceTimersByTime(1)
    await expect(recall('a')).resolves.toBe(2)
  })
})
