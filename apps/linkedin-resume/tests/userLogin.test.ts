import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import type { Logger } from '@bemoje/node/Logger'
import { userLogin } from '../src/userLogin'
import { vi } from 'vitest'

const launches = vi.hoisted((): unknown[] => {
  return []
})
const session = vi.hoisted(() => {
  return { isLoggedIn: true }
})

vi.mock('../src/constants', () => {
  return { CHROME_PROFILE_PATH: '' }
})
vi.mock('puppeteer', () => {
  const page = {
    goto: vi.fn(),
    url: () => {
      return session.isLoggedIn ? 'https://www.linkedin.com/feed/' : 'https://www.linkedin.com/authwall'
    },
    waitForFunction: vi.fn(),
  }
  const browser = {
    newPage: async () => {
      return page
    },
    pages: async () => {
      return []
    },
    close: vi.fn(),
  }
  return {
    default: {
      launch: async (options: { headless: unknown }) => {
        launches.push(options.headless)
        return browser
      },
    },
  }
})

const logger = { info: vi.fn(), error: vi.fn() } as unknown as Logger
const NOT_LOGGED_IN = 'You are not logged in to LinkedIn.'

beforeEach(() => {
  launches.length = 0
  vi.clearAllMocks()
})

describe(userLogin.name, () => {
  describe.each([
    ['headless', true, 'shell'],
    ['not headless', false, false],
  ])('when %s', (_, headless, checkedIn) => {
    it('should say that a logged in user is, and open no window to log in', async () => {
      session.isLoggedIn = true
      await userLogin({ headless }, logger)
      expect(logger.info).toHaveBeenCalledExactlyOnceWith('Already logged in to LinkedIn.')
      expect(launches).toStrictEqual([checkedIn])
    })

    it('should ask a user who is not to log in, in a window', async () => {
      session.isLoggedIn = false
      await userLogin({ headless }, logger)
      expect(logger.info).toHaveBeenCalledWith(NOT_LOGGED_IN)
      expect(launches).toStrictEqual([checkedIn, false])
    })
  })
})
