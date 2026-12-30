import type { Browser } from 'puppeteer'
import type { CliOptions } from '../types/CliOptions'
import type { Logger } from '@bemoje/node/Logger'
import type { ResumeEducation } from '../types/Resume'
import { autoScroll } from './utils/autoScroll'
import { getPageUrl } from './utils/getPageUrl'
import { injectBrowserHelpers } from './utils/injectBrowserHelpers'
import { parseDate } from './utils/parseDate'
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
      const getVisibleSpans = (globalThis as any).__getVisibleSpans as (el: Element) => string[]
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const extractMedia = (globalThis as any).__extractMedia as (el: Element) => {
        mediaLinks: { title: string; url: string }[]
        mediaTexts: string[]
      }

      return topLevelItems.map((li) => {
        const { mediaLinks, mediaTexts } = extractMedia(li)
        const mediaTextSet = new Set(mediaTexts)
        const spans = getVisibleSpans(li).filter((text) => {
          return !mediaTextSet.has(text)
        })
        return { spans, logoUrl: li.querySelector('img')?.src ?? '', mediaLinks }
      })
    })
    if (!rawEntries.length) {
      throw new SectionNotFoundError()
    }

    // Date pattern: "2022 - 2024" or "Sep 2022 - Oct 2024" or just "2022"
    const EDU_DATE_RE =
      /^\d{4}$|^[A-Z][a-z]{2}\s+\d{4}$|^\d{4}\s*-\s*\d{4}$|^[A-Z][a-z]{2}\s+\d{4}\s*-\s*[A-Z][a-z]{2}\s+\d{4}$/

    for (const { spans, logoUrl, mediaLinks } of rawEntries) {
      if (spans.length < 2) {
        continue
      }

      const name = spans[0]
      let area = ''
      let dateStr = ''
      let idx = 1

      // Line 1 could be degree/area or date range
      if (EDU_DATE_RE.test(spans[idx])) {
        dateStr = spans[idx++]
      } else {
        area = spans[idx++]
        // Line 2 should be dates
        if (idx < spans.length && EDU_DATE_RE.test(spans[idx])) {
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

      // Parse dates - education dates append day precision
      function parseEducationDate(d: string): string {
        if (!d) {
          return ''
        }
        if (/^\d{4}$/.test(d)) {
          return `${d}-01`
        }
        const parsed = parseDate(d)
        return parsed && parsed !== d ? parsed : d
      }

      const dateParts = dateStr.split(/\s*-\s*/)
      const startDate = parseEducationDate(dateParts[0]?.trim())
      const endDate = parseEducationDate(dateParts[1]?.trim())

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

      // Extract courses from "Completed Courses:" lines, rest goes to studyType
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
