import type { Browser } from 'puppeteer'
import type { CliOptions } from '../types/CliOptions'
import type { Logger } from '@bemoje/node/Logger'
import type { ResumeSkill } from '../types/Resume'
import { autoScroll } from './utils/autoScroll'
import { getPageUrl } from './utils/getPageUrl'
import { injectBrowserHelpers } from './utils/injectBrowserHelpers'
import { patchEsbuildHelpers } from './utils/patchEsbuildHelpers'
import { SectionNotFoundError } from './utils/SectionNotFoundError'
import { scrapeSection } from './utils/scrapeSection'
import { setTimeout } from 'timers/promises'
import { userConfigFile } from '../userConfigFile'
import { waitForSection } from './utils/waitForSection'

export async function scrapeSkills(browser: Browser, options: CliOptions, logger: Logger): Promise<void> {
  await scrapeSection('skills', { browser, options, logger }, async (page) => {
    const skills: ResumeSkill[] = []

    const username = userConfigFile.load().username
    await page.goto(getPageUrl(username, 'skills'), { waitUntil: 'domcontentloaded', timeout: 20_000 })

    await setTimeout(2500)

    await patchEsbuildHelpers(page)
    await injectBrowserHelpers(page)

    await waitForSection(page)

    await autoScroll(page)

    const rawEntries = await page.evaluate(() => {
      const container = document.querySelector('.scaffold-finite-scroll__content')
      if (!container) {
        return []
      }
      const topLevelItems = Array.from(container.querySelector('ul')?.children ?? [])

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const getVisibleSpans = (globalThis as any).__getVisibleSpans as (el: Element) => string[]

      return topLevelItems.map((li) => {
        return {
          spans: getVisibleSpans(li),
          logoUrl: li.querySelector('img')?.src ?? '',
        }
      })
    })
    if (!rawEntries.length) {
      throw new SectionNotFoundError()
    }

    // Each skill entry typically has spans:
    // [0] = skill name
    // [1..] = endorsement info, associated experiences, etc.
    for (const { spans } of rawEntries) {
      if (spans.length < 1) {
        continue
      }

      const name = spans[0]
      if (!name) {
        continue
      }

      const associations = spans.slice(1).filter((s) => {
        return s !== name
      })

      skills.push({ name, associations })
    }

    return { skills }
  })
}
