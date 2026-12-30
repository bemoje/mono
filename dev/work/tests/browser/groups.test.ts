// @reads dev/work/site/**
import { describe } from 'vitest'
import { it } from 'vitest'
import { useBrowserSite } from '../helpers/browserSite'
import { vi } from 'vitest'

vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 })

describe('where each item stands', () => {
  useBrowserSite()

  it.todo('should show each item under its group, and record the owner asking to start a held one')
})
