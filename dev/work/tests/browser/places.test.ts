// @reads dev/work/site/**
import { describe } from 'vitest'
import { it } from 'vitest'
import { useBrowserSite } from '../helpers/browserSite'
import { vi } from 'vitest'

vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 })

describe('places', () => {
  useBrowserSite()

  it.todo('should show the seeded row of each place, with no error in the console and no request that failed')
})
