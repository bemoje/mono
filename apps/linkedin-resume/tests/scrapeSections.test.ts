import { afterAll } from 'vitest'
import { beforeEach } from 'vitest'
import type { Browser } from 'puppeteer'
import type { CliOptions } from '../src/types/CliOptions'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { formatDateRange } from '../src/utils/formatDateRange'
import fs from 'fs-extra'
import { it } from 'vitest'
import type { Logger } from '@bemoje/node/Logger'
import type { ResumeWork } from '../src/types/Resume'
import { renderResumeHtml } from '../src/renderResumeHtml'
import { scrapeEducation } from '../src/linkedin/scrapeEducation'
import { scrapeExperience } from '../src/linkedin/scrapeExperience'
import { scrapeProjects } from '../src/linkedin/scrapeProjects'
import { scrapeRecommendations } from '../src/linkedin/scrapeRecommendations'
import { scrapeSkills } from '../src/linkedin/scrapeSkills'
import { TimeoutError } from 'puppeteer'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const APP_PATH = await vi.hoisted(async () => {
  const { mkdtempSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  return mkdtempSync(`${tmpdir()}/linkedin-resume-`)
})

vi.mock('../src/constants', () => {
  return { DIST_PATH: `${APP_PATH}/dist`, SCRAPE_PATH: `${APP_PATH}/scrape` }
})
const CONFIG = vi.hoisted(() => {
  return { username: 'jane-doe', social: [], ignore: undefined as object | undefined }
})
vi.mock('../src/userConfigFile', () => {
  return {
    userConfigFile: {
      load: () => {
        return CONFIG
      },
    },
  }
})
// What runs in a real page only
vi.mock('../src/linkedin/utils/autoScroll', () => {
  return { autoScroll: vi.fn() }
})
vi.mock('../src/linkedin/utils/injectBrowserHelpers', () => {
  return { injectBrowserHelpers: vi.fn() }
})
vi.mock('timers/promises', () => {
  return { setTimeout: vi.fn() }
})

const logger = { log: vi.fn(), debug: vi.fn(), warn: vi.fn(), error: vi.fn() } as unknown as Logger
const EARLIER = [{ name: 'Earlier' }] as const

interface PageBehaviour {
  goto?: () => Promise<void>
  waitForSelector?: () => Promise<void>
  /** what the page lists, as the script that reads it returns it */
  listed?: unknown[]
}

type Scraper = (browser: Browser, options: CliOptions, logger: Logger) => Promise<void>

function scrape(scraper: Scraper, { listed = [], ...behaviour }: PageBehaviour): Promise<void> {
  const page = {
    goto: vi.fn(),
    waitForSelector: vi.fn(),
    close: vi.fn(),
    evaluate: async (script: unknown) => {
      return typeof script === 'function' ? listed : undefined
    },
    ...behaviour,
  }
  const browser = {
    newPage: async () => {
      return page
    },
  } as unknown as Browser
  return scraper(browser, {}, logger)
}

function pathOf(section: string): string {
  return `${APP_PATH}/scrape/${section}-scraped.json`
}

function rejectWith(error: Error): () => Promise<never> {
  return () => {
    return Promise.reject(error)
  }
}

const SPANS = ['Developer', 'Acme', 'Jan 2024 - Present · 1 yr', 'Aarhus'] as const

beforeEach(async () => {
  await removeWhenFree(APP_PATH)
  vi.clearAllMocks()
  CONFIG.ignore = undefined
})
afterAll(async () => {
  await removeWhenFree(APP_PATH)
})

describe.each([
  ['education', scrapeEducation],
  ['experience', scrapeExperience],
  ['projects', scrapeProjects],
  ['recommendations', scrapeRecommendations],
  ['skills', scrapeSkills],
] as const)('the %s scraper', (section, scraper) => {
  beforeEach(async () => {
    await fs.outputJson(pathOf(section), EARLIER)
  })

  it.each([
    ['the page does not load', { goto: rejectWith(new Error('net down')) }],
    ['the wait for the section breaks', { waitForSelector: rejectWith(new Error('page crashed')) }],
  ])('should fail and keep the earlier data when %s', async (_, behaviour) => {
    await expect(scrape(scraper, behaviour)).rejects.toThrow(`Error scraping ${section}`)
    expect(await fs.readJson(pathOf(section))).toStrictEqual(EARLIER)
  })

  it.each([
    ['the section does not show in time', { waitForSelector: rejectWith(new TimeoutError('slow')) }],
    ['the section lists nothing', { listed: [] }],
  ])('should warn and keep the earlier data when %s', async (_, behaviour) => {
    await scrape(scraper, behaviour)
    expect(await fs.readJson(pathOf(section))).toStrictEqual(EARLIER)
    expect(logger.warn).toHaveBeenCalledWith(expect.stringMatching(`No ${section} section.*is kept`))
  })

  it('should write what it read', async () => {
    await scrape(scraper, { listed: [{ spans: SPANS, mutedTexts: [], logoUrl: '', mediaLinks: [] }] })
    expect(await fs.readJson(pathOf(section))).toHaveLength(1)
  })
})

describe(scrapeExperience.name, () => {
  const LINKS = [{ title: 'deck.pdf', url: 'https://example.com/deck' }]

  async function scrapeCompany(): Promise<ResumeWork[]> {
    const spans = ['Acme', '3 yrs', 'Lead', 'Jan 2024 - Present · 1 yr', 'Aarhus']
    spans.push('Developer', 'Jan 2022 - Dec 2023 · 2 yrs', 'Aarhus')
    await scrape(scrapeExperience, {
      listed: [{ spans, mutedTexts: ['Aarhus'], logoUrl: '', mediaLinks: LINKS }],
    })
    return fs.readJson(pathOf('experience'))
  }

  it('should write the media links of a company with several roles on each of them, as its own', async () => {
    const roles = await scrapeCompany()
    expect(
      roles.map(({ mediaLinks, companyMediaLinks }) => {
        return [mediaLinks, companyMediaLinks]
      })
    ).toStrictEqual([
      [[], LINKS],
      [[], LINKS],
    ])
  })

  it.each(['Lead', 'Developer'])(
    'should render the media links of a company once when its role "%s" is ignored',
    async (position) => {
      const work = await scrapeCompany()
      CONFIG.ignore = { work: [{ position }] }
      await fs.outputJson(`${APP_PATH}/dist/resume.json`, { basics: { name: 'Jane', social: [] }, work })
      await renderResumeHtml(logger)
      const html = await fs.readFile(`${APP_PATH}/dist/resume.html`, 'utf8')
      expect(html.match(/href="https:\/\/example\.com\/deck"/g)).toHaveLength(1)
    }
  )

  it('should write the media links of a single role on the role', async () => {
    await scrape(scrapeExperience, {
      listed: [{ spans: SPANS, mutedTexts: [], logoUrl: '', mediaLinks: LINKS }],
    })
    const [role] = await fs.readJson(pathOf('experience'))
    expect(role.mediaLinks).toStrictEqual(LINKS)
    expect(role).not.toHaveProperty('companyMediaLinks')
  })
})

describe('the dates of a scraped entry', () => {
  async function scrapeDates(
    section: 'education' | 'experience' | 'projects',
    spans: string[]
  ): Promise<string[]> {
    const scraper = { education: scrapeEducation, experience: scrapeExperience, projects: scrapeProjects }[section]
    await scrape(scraper, { listed: [{ spans, mutedTexts: ['Aarhus'], logoUrl: '', mediaLinks: [] }] })
    return (await fs.readJson(pathOf(section))).map(
      ({ startDate, endDate }: { startDate: string; endDate: string }) => {
        return formatDateRange(startDate, endDate)
      }
    )
  }

  it.each([
    ['2022', '2022'],
    ['Sep 2022', 'Sep 2022'],
    ['2020 - 2022', '2020 - 2022'],
    ['Sep 2022 - Present', 'Sep 2022 - Present'],
    ['2022 - Present', '2022 - Present'],
  ])('should show an education dated "%s" as "%s"', async (dates, shown) => {
    expect(await scrapeDates('education', ['Uni', 'Computer Science', dates])).toStrictEqual([shown])
  })

  it.each([
    ['2022', '2022'],
    ['Sep 2022', 'Sep 2022'],
    ['2020 - 2022', '2020 - 2022'],
    ['2022 - Present', '2022 - Present'],
  ])('should show a project dated "%s" as "%s"', async (dates, shown) => {
    expect(await scrapeDates('projects', ['Tool', dates, 'Does a thing'])).toStrictEqual([shown])
  })

  it.each([
    ['2022 · 1 yr', '2022'],
    ['2020 - 2022 · 3 yrs', '2020 - 2022'],
    ['2022 - Present · 1 yr', '2022 - Present'],
  ])('should show a role dated "%s" as "%s"', async (dates, shown) => {
    expect(await scrapeDates('experience', ['Developer', 'Acme', dates, 'Aarhus'])).toStrictEqual([shown])
  })

  it('should part the roles of a company that are dated by the year', async () => {
    const spans = ['Acme', '5 yrs', 'Lead', '2022 - Present · 3 yrs', 'Aarhus', 'Led the team']
    spans.push('Developer', '2020 - 2022 · 2 yrs', 'Aarhus')
    expect(await scrapeDates('experience', spans)).toStrictEqual(['2022 - Present', '2020 - 2022'])
  })
})
