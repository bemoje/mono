// @reads dev/work/site/**
import { SEEDED } from '../helpers/browserSite'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { readEvents } from '../../src/database/eventsTable'
import { useBrowserSite } from '../helpers/browserSite'
import { vi } from 'vitest'

vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 })

describe('the page of a work', () => {
  const site = useBrowserSite()

  it('should open from a click on a work or on an agent, at its subtask, and show subtasks, files and links', async () => {
    const { work, question } = SEEDED
    await site.open('#/')
    await site.page.locator('.works-table').getByText(work.title).click()
    await site.page.waitForURL(new RegExp(`#/${work.name}$`))
    await site.page.locator('.subtask-table').getByText(work.subtask).waitFor()
    await site.page.locator('.files-card').getByText(work.file).waitFor()
    const links = site.page.locator('.links')
    for (const link of [work.handle, `.claude/worktrees/${work.handle}`, question.name]) {
      await links.getByText(link).first().waitFor()
    }

    await site.open('#/')
    await site.page.getByRole('link', { name: work.step }).click()

    await site.page.waitForURL(new RegExp(`#/${work.name}/subtask-1$`))
    await site.page.getByRole('button', { name: 'Subtask 1', expanded: true }).waitFor()
    await site.page.locator('.agent-now').getByText(work.step).waitFor()
  })

  it('should record the owner asking to start a held work', async () => {
    const { name, handle } = SEEDED.held
    await site.open(`#/${name}`)

    await site.page.getByRole('button', { name: /^Start/ }).click()
    await site.page.getByRole('button', { name: `Ask to start ${name}` }).click()
    await site.page.getByText('You asked').waitFor()

    expect(readEvents(site.checkout)).toContainEqual(
      expect.objectContaining({ type: 'start-asked', by: 'owner', work: handle })
    )
  })
})
