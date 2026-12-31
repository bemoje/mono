// @reads dev/work/site/**
import { SEEDED } from '../helpers/browserSite'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { saveGateStartAndPrune } from '../../src/database/gateRunsTable'
import { useBrowserSite } from '../helpers/browserSite'
import { vi } from 'vitest'
import { writeFileIn } from '../helpers/tempRepo'

vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 })

describe('Watch gate log', () => {
  const site = useBrowserSite()

  it('should show the log of the gate that runs under its work, and say so when none runs', async () => {
    await site.open('#/works')
    await site.page.getByRole('button', { name: 'Watch gate log' }).click()
    const dialog = site.page.getByRole('dialog')
    await dialog.getByText('No gate runs now').waitFor()

    const startedAt = new Date().toISOString()
    const { handle, title } = SEEDED.work
    const start = {
      gate: 'precommit',
      branch: handle,
      checkout: site.checkout,
      pid: process.pid,
      startedAt,
    } as const
    saveGateStartAndPrune(site.checkout, start, () => {
      return true
    })
    writeFileIn(site.checkout, `.work/gates/${Date.parse(startedAt)}-precommit.log`, 'the seeded gate line\n')

    await dialog.getByText('the seeded gate line').waitFor()
    await dialog.getByRole('link', { name: title }).waitFor()
    expect(site.faults).toEqual([])
  })
})
