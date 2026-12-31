import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { printConfigHistory } from '../../src/internal/printConfigHistory'
import { vi } from 'vitest'

describe(printConfigHistory.name, () => {
  it('should throw what is no failure to read the config, and print nothing', () => {
    const configFile = {
      filepath: 'config.json',
      load: () => {
        throw new TypeError('broken')
      },
    }
    const history = {
      filepaths: () => {
        return []
      },
    }
    const logger = { log: vi.fn() }
    expect(() => {
      printConfigHistory(configFile as never, history as never, 'app restore', logger as never)
    }).toThrow('broken')
    expect(logger.log).not.toHaveBeenCalled()
  })
})
