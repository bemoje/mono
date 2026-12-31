import type { Browser } from 'puppeteer'
import { closeBrowserPages } from '../../src/utils/closeBrowserPages'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

describe(closeBrowserPages.name, () => {
  it('should close every page, and resolve when one cannot be closed, so that the browser is closed next', async () => {
    const failing = {
      close: vi.fn(async () => {
        throw new Error('cannot close')
      }),
    }
    const open = {
      close: vi.fn(async () => {}),
    }
    const browser = {
      pages: async () => {
        return [failing, open]
      },
    } as unknown as Browser
    await expect(closeBrowserPages(browser)).resolves.toBeUndefined()
    expect(open.close).toHaveBeenCalledOnce()
  })
})
