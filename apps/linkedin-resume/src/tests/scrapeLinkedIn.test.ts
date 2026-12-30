import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import type { Logger } from '@bemoje/node/Logger'
import { scrapeExperience } from '../linkedin/scrapeExperience'
import { scrapeLinkedIn } from '../scrapeLinkedIn'
import { scrapeSkills } from '../linkedin/scrapeSkills'
import { vi } from 'vitest'

const events = vi.hoisted((): string[] => {
  return []
})

vi.mock('../constants', () => {
  return { CHROME_PROFILE_PATH: '' }
})
vi.mock('puppeteer', () => {
  const browser = {
    pages: async () => {
      return []
    },
    close: async () => {
      events.push('browser closed')
    },
  }
  return {
    default: {
      launch: async () => {
        return browser
      },
    },
  }
})
vi.mock('../linkedin/scrapeEducation', () => {
  return { scrapeEducation: vi.fn() }
})
vi.mock('../linkedin/scrapeExperience', () => {
  return { scrapeExperience: vi.fn() }
})
vi.mock('../linkedin/scrapeProfile', () => {
  return { scrapeProfile: vi.fn() }
})
vi.mock('../linkedin/scrapeProjects', () => {
  return { scrapeProjects: vi.fn() }
})
vi.mock('../linkedin/scrapeRecommendations', () => {
  return { scrapeRecommendations: vi.fn() }
})
vi.mock('../linkedin/scrapeSkills', () => {
  return { scrapeSkills: vi.fn() }
})

const logger = {} as Logger

beforeEach(() => {
  events.length = 0
  vi.resetAllMocks()
})

describe(scrapeLinkedIn.name, () => {
  it('should let the others finish when one part fails, and then name the parts that failed', async () => {
    vi.mocked(scrapeSkills).mockRejectedValue(new Error('broken'))
    vi.mocked(scrapeExperience).mockImplementation(async () => {
      await new Promise(setImmediate)
      events.push('experience read')
    })
    await expect(scrapeLinkedIn({ headless: true }, logger)).rejects.toThrow(/failed for: skills\./)
    expect(events).toStrictEqual(['experience read', 'browser closed'])
  })

  it('should succeed when every part does', async () => {
    await scrapeLinkedIn({ headless: true }, logger)
    expect(events).toStrictEqual(['browser closed'])
  })
})
