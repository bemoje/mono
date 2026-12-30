// @reads dev/work/site/**
import { describe } from 'vitest'
import { it } from 'vitest'
import { useBrowserSite } from '../helpers/browserSite'
import { vi } from 'vitest'

vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 })

describe('a change', () => {
  useBrowserSite()

  it.todo('should show an event written while the page is open, without a reload')
})
