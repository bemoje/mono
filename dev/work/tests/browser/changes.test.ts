// @reads dev/work/site/**
import type { Route } from 'playwright-core'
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
    // The page reads at its start, and again once the server listens: only after both is the stream what tells
    let reads = 0
    const readAgain = site.page.waitForResponse((response) => {
      return response.url().endsWith('/api/site') && ++reads === 2
    })
    await site.open('#/activity')
    await readAgain
    await site.page.locator('tr', { hasText: SEEDED.note }).waitFor()

    writeEvents(site.checkout, new Date().toISOString(), newEvent('note', { text }))

    await site.page.locator('tr', { hasText: text }).waitFor()
    expect(loads).toBe(1)
  })

  it('should show an event written before the server listens to the page', async () => {
    const text = 'Written before the server listens'
    const held = Promise.withResolvers<Route>()
    await site.page.route(/\/api\/changes$/, held.resolve)
    await site.open('#/activity')
    await site.page.locator('tr', { hasText: SEEDED.note }).waitFor()
    const stream = await held.promise

    writeEvents(site.checkout, new Date().toISOString(), newEvent('note', { text }))
    await stream.continue()

    await site.page.locator('tr', { hasText: text }).waitFor()
  })
})
