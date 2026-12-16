import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runChangesetCli } from '../lib/runChangesetCli'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runNpmBin', () => {
  return {
    runNpmBin: vi.fn(() => {
      return 'the child'
    }),
  }
})

describe(runChangesetCli.name, () => {
  it('should start the bin changeset of the package @changesets/cli, with the arguments and the options given', () => {
    const options = { cwd: '/repo', reject: false, all: true }
    expect(runChangesetCli(['status', '--output=a.json'], options)).toBe('the child')
    expect(runNpmBin).toHaveBeenCalledExactlyOnceWith('changeset', ['status', '--output=a.json'], {
      cwd: '/repo',
      reject: false,
      all: true,
      of: '@changesets/cli',
    })
    expect(options).toEqual({ cwd: '/repo', reject: false, all: true })
  })
})
