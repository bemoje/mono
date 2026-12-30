// @reads dev/work/site/**
import { SEEDED } from '../helpers/browserSite'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { newEvent } from '../helpers/fixtures'
import { useBrowserSite } from '../helpers/browserSite'
import { vi } from 'vitest'
import { writeEvents } from '../helpers/tempRepo'

vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 })

describe('a change', () => {
  const site = useBrowserSite()

  it('should show an event written while the page is open, without a reload', async () => {
    const text = 'Written while the page is open'
    let loads = 0
    site.page.on('load', () => {
      loads += 1
    })
    // A change written before the server listens is not told of
    const listening = site.page.waitForResponse(/\/api\/changes$/)
    await site.open('#/activity')
    await listening
    await site.page.locator('tr', { hasText: SEEDED.note }).waitFor()

    writeEvents(site.checkout, new Date().toISOString(), newEvent('note', { text }))

    await site.page.locator('tr', { hasText: text }).waitFor()
    expect(loads).toBe(1)
  })
})
