import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { printConfigHistory } from '../../../src/internal/command/printConfigHistory'
import { vi } from 'vitest'

describe(printConfigHistory.name, () => {
  it('should throw what is no failure to read the config, and print nothing', () => {
    const configFile = {
      loadOrDefaults: () => {
        throw new TypeError('broken')
      },
    }
    const kept = {
      historyDirpath: 'history',
      history: {
        entries: () => {
          return []
        },
      },
    }
    const logger = { log: vi.fn() }
    expect(() => {
      printConfigHistory(configFile as never, kept as never, 'app restore', logger as never)
    }).toThrow('broken')
    expect(logger.log).not.toHaveBeenCalled()
  })
})
