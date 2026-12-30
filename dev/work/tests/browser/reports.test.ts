// @reads dev/work/site/**
import { SEEDED } from '../helpers/browserSite'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { useBrowserSite } from '../helpers/browserSite'
import { vi } from 'vitest'

vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 })

describe('a report', () => {
  const site = useBrowserSite()

  it('should sort the rows of a stored report by the column clicked', async () => {
    const stored = SEEDED.report.rows.map(({ filepath }) => {
      return filepath
    })
    const filepaths = site.page.locator('table.data td:first-child')
    await site.open(`#/reports/${SEEDED.report.name}`)
    await filepaths.first().filter({ hasText: stored[0] }).waitFor()
    expect(await filepaths.allInnerTexts()).toEqual(stored)

    await site.page.getByRole('button', { name: 'filepath' }).click()

    await filepaths.first().filter({ hasText: stored[1] }).waitFor()
    expect(await filepaths.allInnerTexts()).toEqual(stored.toSorted())
  })
})
