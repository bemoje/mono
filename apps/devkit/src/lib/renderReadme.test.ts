import { afterEach } from 'vitest'
import { checkLibsTsDoc } from '@bemoje/monorepo/checkLibsTsDoc'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { outputFileIfChanged } from './outputFileIfChanged'
import { renderReadme } from './renderReadme'
import { vi } from 'vitest'

vi.mock('./outputFileIfChanged', () => ({ outputFileIfChanged: vi.fn() }))
vi.mock('@bemoje/monorepo/checkLibsTsDoc', () => ({ checkLibsTsDoc: vi.fn(() => ({ exports: [] })) }))

describe(renderReadme.name, () => {
  afterEach(() => vi.restoreAllMocks())

  it('should fail before it reads or writes the README of a lib when the coverage summary is missing', async () => {
    const existsSync = fs.existsSync
    vi.spyOn(fs, 'existsSync').mockImplementation(
      (path) => !String(path).endsWith('coverage-summary.json') && existsSync(path)
    )
    await expect(renderReadme()).rejects.toThrow(
      'Coverage summary not found. Please run "yarn test-coverage" first.'
    )
    expect(checkLibsTsDoc).not.toHaveBeenCalled()
    expect(outputFileIfChanged).not.toHaveBeenCalled()
  })
})
