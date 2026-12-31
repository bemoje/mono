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

  it('should show the front page, a work, Laws and a report with what was seeded and no error', async () => {
    const { question, work, held, done, queued, leftOpen, law, report } = SEEDED
    const parts = ['Waiting for you', 'Work items', 'Agents', 'Other things']
    const places = [
      {
        address: '#/',
        texts: [question.text, work.title, held.title, queued.title, done.title, work.step, leftOpen],
      },
      { address: `#/${work.name}`, texts: [work.subtask, work.step, work.file, question.text] },
      { address: '#/laws', texts: [law] },
      { address: `#/reports/${report.name}`, texts: [report.rows[0].name] },
    ]

    for (const { address, texts } of places) {
      await site.open(address)
      for (const text of texts) {
        await site.page.getByText(text).first().waitFor()
      }
      if (address === '#/') {
        for (const part of parts) {
          await site.page.getByRole('heading', { name: new RegExp(`^${part}`) }).waitFor()
        }
      }
    }

    expect(site.faults).toEqual([])
  })
})
