import type { Browser } from 'puppeteer'
import type { CliOptions } from '../types/CliOptions'
import type { Logger } from '@bemoje/node/Logger'
import type { ResumeWork } from '../types/Resume'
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

/**
 * Scrape LinkedIn experience section.
 */
export async function scrapeExperience(browser: Browser, options: CliOptions, logger: Logger): Promise<void> {
  // eslint-disable-next-line complexity
  await scrapeSection('experience', { browser, options, logger }, async (page) => {
    const experiences: ResumeWork[] = []

    const username = userConfigFile.load().username
    await page.goto(getPageUrl(username, 'experience'), { waitUntil: 'domcontentloaded', timeout: 20_000 })

    // Wait for the experience list to appear
    await waitForSection(page)

    // Scroll to load all lazy-loaded entries
    await autoScroll(page)
    await patchEsbuildHelpers(page)
    await injectBrowserHelpers(page)
    // Extract visible spans from each top-level experience entry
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
        mutedTexts: string[]
      }

      return topLevelItems.map((li) => {
        const { mediaLinks, contentTexts: spans, mutedTexts } = extractMedia(li)
        return { spans, mutedTexts, logoUrl: li.querySelector('img')?.src ?? '', mediaLinks }
      })
    })
    if (!rawEntries.length) {
      throw new SectionNotFoundError()
    }

    // Detect whether entry is grouped (multi-role) or single-role, then parse
    const DURATION_ONLY_RE = /^\d+\s*(yrs?|mos?)\b/
    const WORK_TYPE_RE =
      /^(full-time|part-time|self-employed|contract|freelance|internship|apprenticeship|seasonal)$/i
    const ARRANGEMENT_RE = /^(hybrid|remote|on-site|on site)$/i
    const ENDS_IN_ARRANGEMENT_RE = /(^|·)\s*(hybrid|remote|on-site|on site)$/i

    for (const { spans, mutedTexts, logoUrl, mediaLinks } of rawEntries) {
      if (spans.length < 3) {
        continue
      }

      // Grouped: line[0]=company, line[1]=total duration (e.g. "2 yrs"), then
      // repeating role blocks
      if (DURATION_ONLY_RE.test(spans[1])) {
        const companyName = spans[0]
        // Find where role blocks start (skip company, duration, optional
        // arrangement)
        let start = 2
        if (ARRANGEMENT_RE.test(spans[start])) {
          start++
        }

        // Each role block: [title, (type?), date range, location, (summary?),
        // (skills?)]
        let i = start
        while (i < spans.length) {
          const position = spans[i++]
          // Skip employment type if present
          if (i < spans.length && WORK_TYPE_RE.test(spans[i])) {
            i++
          }
          const dateStr = i < spans.length ? spans[i++] : ''
          const location = isLocation(spans[i], mutedTexts) ? spans[i++] : ''
          // Collect summary/description lines until Skills: or next role block
          const contentLines: string[] = []
          while (i < spans.length && !spans[i]?.startsWith('Skills:') && !isNextRoleTitle(spans, i)) {
            contentLines.push(spans[i++])
          }
          const skillsStr = i < spans.length && spans[i]?.startsWith('Skills:') ? spans[i++] : ''

          const role = buildEntry(position, companyName, dateStr, location, contentLines, skillsStr, logoUrl, [])
          // The page's media is read from the whole entry of the company, so it
          // cannot be told which role it is of
          experiences.push(mediaLinks.length ? { ...role, companyMediaLinks: mediaLinks } : role)
        }
      } else {
        // Single-role: [position, company · type, date range, location?,
        // summary?, skills?]
        const position = spans[0]
        const companyRaw = spans[1] ?? ''
        const companyName = companyRaw
          .replace(
            /\s*·\s*(self-employed|full-time|part-time|contract|freelance|internship|apprenticeship|seasonal)$/i,
            ''
          )
          .trim()
        const dateStr = spans[2] ?? ''
        const location = isLocation(spans[3], mutedTexts) ? spans[3] : ''
        const contentLines: string[] = []
        let skillsStr = ''
        for (let i = location ? 4 : 3; i < spans.length; i++) {
          if (spans[i]?.startsWith('Skills:')) {
            skillsStr = spans[i]
          } else {
            contentLines.push(spans[i])
          }
        }
        experiences.push(
          buildEntry(position, companyName, dateStr, location, contentLines, skillsStr, logoUrl, mediaLinks)
        )
      }
    }

    // The page greys a location out; one with a work arrangement is told by
    // that too
    function isLocation(text: string | undefined, mutedTexts: readonly string[]): boolean {
      return text === undefined || text.startsWith('Skills:')
        ? false
        : mutedTexts.includes(text) || ENDS_IN_ARRANGEMENT_RE.test(text)
    }

    function isNextRoleTitle(spans: string[], idx: number): boolean {
      // A role title is followed by either a work type or a date range
      if (idx + 1 >= spans.length) {
        return false
      }
      // the dates of a role are followed by its duration
      const [dates, duration] = spans[idx + 1].split('·')
      return WORK_TYPE_RE.test(spans[idx + 1]) || (duration !== undefined && isDateRange(dates.trim()))
    }

    // eslint-disable-next-line @typescript-eslint/max-params
    function buildEntry(
      position: string,
      name: string,
      dateStr: string,
      locationRaw: string,
      contentLines: string[],
      skillsStr: string,
      logoUrl: string,
      mediaLinks: { title: string; url: string }[]
    ): ResumeWork {
      const location = locationRaw.replace(/\s*·\s*(hybrid|remote|on-site|on site)$/i, '').trim()

      // Parse date range: "Mon YYYY - Mon YYYY · X yrs Y mos"
      const timeInfoParts = dateStr.split(/\s*·\s*/g).map((s) => {
        return s.trim()
      })
      const { startDate, endDate } = parseDateRange(timeInfoParts[0] ?? '')
      const duration = timeInfoParts[1]

      // Skills
      const skills =
        skillsStr
          ?.replace(/^Skills:\s*/, '')
          .split(' · ')
          .map((s) => {
            return s.trim()
          })
          .filter(Boolean) ?? []
      if (!skillsStr) {
        skills.length = 0
      }

      // Summary / highlights
      const filtered = contentLines.filter((l) => {
        return !ARRANGEMENT_RE.test(l)
      })
      const fullText = filtered.join('\n')

      let summary: string
      let highlights: string[] = []

      if (fullText.includes('\n\n')) {
        // Multi-paragraph: keep full text as summary to preserve structure
        summary = fullText.trim()
      } else {
        // Single paragraph: split into summary + bullet highlights
        const startsWithSummary = filtered.length > 0 && !fullText.trimStart().startsWith('-')
        const parts = fullText
          .split(/(?:^|\n)\s*-\s*/)
          .map((s) => {
            return s.trim()
          })
          .filter(Boolean)
        summary = startsWithSummary ? (parts.shift() ?? '') : ''
        highlights = parts
      }

      return {
        name,
        location,
        position,
        startDate,
        endDate,
        duration,
        summary,
        highlights,
        skills,
        mediaLinks,
        logoUrl,
      }
    }

    return { experience: experiences }
  })
}
