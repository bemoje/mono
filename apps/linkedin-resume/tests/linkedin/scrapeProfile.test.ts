import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import type { Browser } from 'puppeteer'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import type { Logger } from '@bemoje/node/Logger'
import { scrapeProfile } from '../../src/linkedin/scrapeProfile'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const APP_PATH = await vi.hoisted(async () => {
  const { mkdtempSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  return mkdtempSync(`${tmpdir()}/linkedin-resume-`)
})

vi.mock('../../src/constants', () => {
  return { DIST_PATH: `${APP_PATH}/dist`, SCRAPE_PATH: `${APP_PATH}/scrape` }
})
vi.mock('../../src/userConfigFile', () => {
  return {
    userConfigFile: {
      load: () => {
        return { username: 'jane-doe', social: [] }
      },
    },
  }
})
// What runs in a real page only
vi.mock('../../src/linkedin/utils/autoScroll', () => {
  return { autoScroll: vi.fn() }
})
vi.mock('../../src/linkedin/utils/injectBrowserHelpers', () => {
  return { injectBrowserHelpers: vi.fn() }
})

const logger = { log: vi.fn(), debug: vi.fn(), error: vi.fn() } as unknown as Logger
const PROFILE_PATH = `${APP_PATH}/scrape/profile-scraped.json`
const LANGUAGES_PATH = `${APP_PATH}/scrape/languages-scraped.json`
const LOCATION_SELECTOR = '.text-body-small.inline.t-black--light.break-words'
const CONTACT_SELECTOR = '.pv-contact-info__contact-type'

/** A profile page that holds a name and a location, and may fail when its contact info is read. */
function stubProfilePage({ name = 'Jane Doe', location = '', isContactBroken = false }): void {
  const texts: Record<string, string> = { h1: name, [LOCATION_SELECTOR]: location }
  vi.stubGlobal('document', {
    querySelector: (selector: string) => {
      return selector in texts ? { textContent: texts[selector] } : null
    },
    querySelectorAll: (selector: string) => {
      if (isContactBroken && selector.startsWith(CONTACT_SELECTOR)) {
        throw new Error('no contact info')
      }
      return []
    },
  })
}

function scrape(goto = vi.fn()): Promise<void> {
  const page = {
    goto,
    close: vi.fn(),
    evaluate: async (script: unknown) => {
      return typeof script === 'function' ? script() : undefined
    },
  }
  const browser = {
    newPage: async () => {
      return page
    },
  } as unknown as Browser
  return scrapeProfile(browser, {}, logger)
}

beforeEach(async () => {
  await removeWhenFree(APP_PATH)
  // the waits for the page are not waited for
  vi.stubGlobal('setTimeout', (resolve: () => void) => {
    queueMicrotask(resolve)
  })
})
afterEach(() => {
  vi.unstubAllGlobals()
})
afterAll(async () => {
  await removeWhenFree(APP_PATH)
})

describe(scrapeProfile.name, () => {
  describe('a failed scrape', () => {
    it('should write nothing when the page does not load', async () => {
      stubProfilePage({})
      await expect(scrape(vi.fn().mockRejectedValue(new Error('timeout')))).rejects.toThrow('timeout')
      expect(await fs.pathExists(PROFILE_PATH)).toBe(false)
      expect(await fs.pathExists(LANGUAGES_PATH)).toBe(false)
    })

    it('should keep the earlier profile when the contact info cannot be read', async () => {
      await fs.outputJson(PROFILE_PATH, { name: 'Earlier' })
      stubProfilePage({ isContactBroken: true })
      await expect(scrape()).rejects.toThrow('no contact info')
      expect(await fs.readJson(PROFILE_PATH)).toStrictEqual({ name: 'Earlier' })
    })

    it('should fail when the page shows no name', async () => {
      stubProfilePage({ name: '' })
      await expect(scrape()).rejects.toThrow(/no name/i)
      expect(await fs.pathExists(PROFILE_PATH)).toBe(false)
    })
  })

  describe('the location', () => {
    it.each([
      ['Aarhus, Central Denmark Region, Denmark', 'Aarhus', 'Central Denmark Region', 'Denmark'],
      ['Aarhus, Denmark', 'Aarhus', '', 'Denmark'],
      ['Denmark', '', '', 'Denmark'],
      ['Greater Aarhus Area', 'Greater Aarhus Area', '', ''],
      ['', '', '', ''],
    ])('should put the parts of "%s" in their fields', async (location, city, region, countryCode) => {
      stubProfilePage({ location })
      await scrape()
      expect((await fs.readJson(PROFILE_PATH)).location).toStrictEqual({ city, region, countryCode })
    })
  })
})
