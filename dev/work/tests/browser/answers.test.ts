// @reads dev/work/site/**
import { SEEDED } from '../helpers/browserSite'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { readEvents } from '../../src/database/eventsTable'
import { useBrowserSite } from '../helpers/browserSite'
import { vi } from 'vitest'

vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 })

describe('an answer', () => {
  const site = useBrowserSite()

  it('should record the answer to a question of the Inbox as the owner', async () => {
    await site.open(`#/inbox/${SEEDED.question.name}`)
    const written = site.page.waitForResponse(/\/api\/answer$/)

    await site.page.getByRole('button', { name: /It is not/ }).click()
    await site.page.getByRole('button', { name: /^Answer/ }).click()
    await written

    const events = readEvents(site.checkout)
    const asked = events.find(({ type }) => {
      return type === 'awaiting-owner'
    })
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'settled', by: 'owner', event: asked?.id, answer: SEEDED.question.says[1] })
    )
  })
})
