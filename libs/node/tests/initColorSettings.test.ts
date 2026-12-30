import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { inspect } from 'util'
import { it } from 'vitest'
import { vi } from 'vitest'

describe('initColorSettings', () => {
  const colorsEnabled = colors.enabled
  const inspectColors = inspect.defaultOptions.colors

  beforeEach(() => {
    colors.enabled = true
  })

  afterEach(() => {
    colors.enabled = colorsEnabled
    inspect.defaultOptions.colors = inspectColors
    vi.doUnmock('../src/isTerminalColorSupported')
    vi.resetModules()
  })

  it.each([true, false])(
    'should set the colors of ansi-colors and of inspect to whether the terminal supports them (%s)',
    async (supported) => {
      vi.resetModules()
      vi.doMock('../src/isTerminalColorSupported', () => {
        return {
          isTerminalColorSupported: () => {
            return supported
          },
        }
      })
      const { initColorSettings } = await import('../src/initColorSettings')
      expect(initColorSettings()).toBe(supported)
      expect(colors.enabled).toBe(supported)
      expect(inspect.defaultOptions.colors).toBe(supported)
    }
  )

  it('should leave the colors off that the program has turned off', async () => {
    colors.enabled = false
    vi.doMock('../src/isTerminalColorSupported', () => {
      return {
        isTerminalColorSupported: () => {
          return true
        },
      }
    })
    const { initColorSettings } = await import('../src/initColorSettings')
    expect(initColorSettings()).toBe(false)
    expect(colors.enabled).toBe(false)
    expect(inspect.defaultOptions.colors).toBe(false)
  })

  it('should do its work only once', async () => {
    vi.resetModules()
    const isTerminalColorSupported = vi.fn(() => {
      return false
    })
    vi.doMock('../src/isTerminalColorSupported', () => {
      return { isTerminalColorSupported }
    })
    const { initColorSettings } = await import('../src/initColorSettings')
    initColorSettings()
    initColorSettings()
    expect(isTerminalColorSupported).toHaveBeenCalledTimes(1)
  })
})
