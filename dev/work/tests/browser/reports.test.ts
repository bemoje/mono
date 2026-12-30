// @reads dev/work/site/**
import { describe } from 'vitest'
import { it } from 'vitest'
import { useBrowserSite } from '../helpers/browserSite'
import { vi } from 'vitest'

vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 })

describe('a report', () => {
  useBrowserSite()

  it.todo('should sort the rows of a stored report by the column clicked')
})
