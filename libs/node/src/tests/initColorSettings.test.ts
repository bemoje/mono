import { afterEach } from 'vitest'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { inspect } from 'util'
import { it } from 'vitest'
import { vi } from 'vitest'

describe('initColorSettings', () => {
  const colorsEnabled = colors.enabled
  const inspectColors = inspect.defaultOptions.colors

  afterEach(() => {
    colors.enabled = colorsEnabled
    inspect.defaultOptions.colors = inspectColors
    vi.doUnmock('../isTerminalColorSupported')
    vi.resetModules()
  })

  it.each([true, false])(
    'should set the colors of ansi-colors and of inspect to whether the terminal supports them (%s)',
    async (supported) => {
      vi.resetModules()
      vi.doMock('../isTerminalColorSupported', () => {
        return {
          isTerminalColorSupported: () => {
            return supported
          },
        }
      })
      const { initColorSettings } = await import('../initColorSettings')
      expect(initColorSettings()).toBe(supported)
      expect(colors.enabled).toBe(supported)
      expect(inspect.defaultOptions.colors).toBe(supported)
    }
  )

  it('should do its work only once', async () => {
    vi.resetModules()
    const isTerminalColorSupported = vi.fn(() => {
      return false
    })
    vi.doMock('../isTerminalColorSupported', () => {
      return { isTerminalColorSupported }
    })
    const { initColorSettings } = await import('../initColorSettings')
    initColorSettings()
    initColorSettings()
    expect(isTerminalColorSupported).toHaveBeenCalledTimes(1)
  })
})
