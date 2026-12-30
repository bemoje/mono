// @reads dev/work/site/**
import { describe } from 'vitest'
import { it } from 'vitest'
import { useBrowserSite } from '../helpers/browserSite'
import { vi } from 'vitest'

vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 })

describe('an answer', () => {
  useBrowserSite()

  it.todo('should record the answer to a question of the Inbox as the owner')
})
