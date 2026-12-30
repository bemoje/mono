import type { Browser } from 'puppeteer'
import type { CliOptions } from '../types/CliOptions'
import type { Logger } from '@bemoje/node/Logger'
import type { ResumeEducation } from '../types/Resume'
import { autoScroll } from './utils/autoScroll'
import { getPageUrl } from './utils/getPageUrl'
import { injectBrowserHelpers } from './utils/injectBrowserHelpers'
import { isDateRange } from './utils/isDateRange'
import { parseDateRange } from './utils/parseDateRange'
import { patchEsbuildHelpers } from './utils/patchEsbuildHelpers'
import { SectionNotFoundError } from './utils/SectionNotFoundError'
import { scrapeSection } from './utils/scrapeSection'
import { userConfigFile } from '../userConfigFile'
import { waitForSection } from './utils/waitForSection'

export async function scrapeEducation(browser: Browser, options: CliOptions, logger: Logger): Promise<void> {
  await scrapeSection('education', { browser, options, logger }, async (page) => {
    const entries: ResumeEducation[] = []

    const username = userConfigFile.load().username
    await page.goto(getPageUrl(username, 'education'), { waitUntil: 'domcontentloaded', timeout: 20_000 })

    await waitForSection(page)
    await autoScroll(page)
    await patchEsbuildHelpers(page)
    await injectBrowserHelpers(page)

    const rawEntries = await page.evaluate(() => {
      const container = document.querySelector('.scaffold-finite-scroll__content')
      if (!container) {
        return []
      }
      const topLevelItems = Array.from(container.querySelector('ul')?.children ?? [])

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const extractMedia = (globalThis as any).__extractMedia as (el: Element) => {
        mediaLinks: { title: string; url: string }[]
        contentTexts: string[]
      }

      return topLevelItems.map((li) => {
        const { mediaLinks, contentTexts: spans } = extractMedia(li)
        return { spans, logoUrl: li.querySelector('img')?.src ?? '', mediaLinks }
      })
    })
    if (!rawEntries.length) {
      throw new SectionNotFoundError()
    }

    for (const { spans, logoUrl, mediaLinks } of rawEntries) {
      if (spans.length < 2) {
        continue
      }

      const name = spans[0]
      let area = ''
      let dateStr = ''
      let idx = 1

      // Line 1 could be degree/area or date range
      if (isDateRange(spans[idx])) {
        dateStr = spans[idx++]
      } else {
        area = spans[idx++]
        // Line 2 should be dates
        if (idx < spans.length && isDateRange(spans[idx])) {
          dateStr = spans[idx++]
        }
      }

      // Remaining lines: could be grade, activities, description, skills
      const contentLines: string[] = []
      let skillsStr = ''
      while (idx < spans.length) {
        if (spans[idx]?.startsWith('Skills:')) {
          skillsStr = spans[idx++]
        } else {
          contentLines.push(spans[idx++])
        }
      }

      const { startDate, endDate } = parseDateRange(dateStr)

      // Skills
      const skills = skillsStr
        ? skillsStr
            .replace(/^Skills:\s*/, '')
            .split(' · ')
            .map((s) => {
              return s.trim()
            })
            .filter(Boolean)
        : []

      // Lines of "Completed Courses:" are courses, the rest is the type of
      // study
      const courses: string[] = []
      const otherLines: string[] = []
      for (const line of contentLines) {
        if (line.startsWith('Completed Courses:')) {
          const courseStr = line.replace(/^Completed Courses:\s*/, '').replace(/\.$/, '')
          courses.push(...courseStr.split(/\s*,\s*/).filter(Boolean))
        } else {
          otherLines.push(line)
        }
      }

      const studyType = otherLines.join('\n').trim()

      const entry: ResumeEducation = {
        name,
        area,
        studyType,
        startDate,
        endDate,
        courses,
        skills,
        mediaLinks,
        logoUrl,
      }

      entries.push(entry)
    }

    return { education: entries }
  })
}
