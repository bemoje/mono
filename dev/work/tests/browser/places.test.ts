// @reads dev/work/site/**
import { SEEDED } from '../helpers/browserSite'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { useBrowserSite } from '../helpers/browserSite'
import { vi } from 'vitest'

vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 })

describe('places', () => {
  const site = useBrowserSite()

  it.each([
    { address: '#/inbox', row: SEEDED.question.text },
    { address: '#/tasks', row: SEEDED.items.inProgress.title },
    { address: '#/works', row: SEEDED.work.title },
    { address: '#/activity', row: SEEDED.note },
    { address: '#/laws', row: SEEDED.law },
    { address: `#/reports/${SEEDED.report.name}`, row: SEEDED.report.rows[0].name },
  ])('should show the seeded row of $address, with no error and no failed request', async ({ address, row }) => {
    await site.open(address)

    await site.page.locator('tr', { hasText: row }).waitFor()

    expect(site.faults).toEqual([])
  })
})
