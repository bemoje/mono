// @reads dev/work/site/**
import { SEEDED } from '../helpers/browserSite'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { newEvent } from '../helpers/fixtures'
import { readEvents } from '../../src/database/eventsTable'
import { useBrowserSite } from '../helpers/browserSite'
import { vi } from 'vitest'
import { writeEvents } from '../helpers/tempRepo'

vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 })

describe('an answer', () => {
  const site = useBrowserSite()

  it('should record the answer to a question of the front page as the owner', async () => {
    const { name, options, says } = SEEDED.question
    await site.open('#/')
    const card = site.page.locator(`#question-${name}`)
    await card.getByRole('button', { name: says[1], exact: true }).click()

    // Said anew with its options in another order: what was chosen is still that one
    const reworded = 'Is the seeded question answered by now?'
    const reordered = { options: options.toReversed(), says: says.toReversed() }
    const anew = newEvent('question-reworded', { of: name, question: reworded, ...reordered })
    writeEvents(site.checkout, new Date().toISOString(), anew)
    await card.getByText(reworded).waitFor()
    const third = card.locator('button[aria-pressed]').nth(2)
    expect([await third.innerText(), await third.getAttribute('aria-pressed')]).toEqual([says[1], 'true'])

    await card.getByRole('button', { name: /^Answer/ }).click()
    // An answered question leaves the front page
    await card.waitFor({ state: 'detached' })

    const events = readEvents(site.checkout)
    const asked = events.find(({ type }) => {
      return type === 'awaiting-owner'
    })
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'settled', by: 'owner', event: asked?.id, answer: says[1] })
    )
  })
})
