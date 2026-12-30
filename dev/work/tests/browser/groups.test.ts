// @reads dev/work/site/**
import { SEEDED } from '../helpers/browserSite'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { readEvents } from '../../src/database/eventsTable'
import { useBrowserSite } from '../helpers/browserSite'
import { vi } from 'vitest'

vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 })

describe('where each item stands', () => {
  const site = useBrowserSite()

  it('should show each item under its group, and record the owner asking to start a held one', async () => {
    const { backlog, inProgress, paused, waiting, done } = SEEDED.items
    const groups = [
      { heading: 'Backlog', item: backlog },
      { heading: 'In progress', item: inProgress },
      { heading: 'Paused', item: paused },
      { heading: 'Waiting on you', item: waiting },
      { heading: 'Done', item: done },
    ]
    await site.open(`#/tasks/${paused.name}`)
    for (const { heading, item } of groups) {
      await site.page.locator('.gh', { hasText: heading }).locator('+ table').getByText(item.title).waitFor()
    }

    await site.page.getByRole('button', { name: /^Start/ }).click()
    await site.page.getByRole('button', { name: `Ask to start ${paused.name}` }).click()
    await site.page.getByText('You asked').waitFor()

    expect(readEvents(site.checkout)).toContainEqual(
      expect.objectContaining({ type: 'start-asked', by: 'owner', task: paused.handle })
    )
  })
})
