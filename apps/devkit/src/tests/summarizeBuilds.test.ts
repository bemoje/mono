import type { BuildOutcome } from '../lib/build/BuildOutcome'
import { Workspace } from '@bemoje/monorepo/Workspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runWorkspaceTasks } from '@bemoje/monorepo/runWorkspaceTasks'
import { summarizeBuilds } from '../lib/build/summarizeBuilds'

const workspace = (name: string, relativePath: string) => {
  return new Workspace({ path: relativePath, root: '/repo', packageJson: { name } })
}
const array = workspace('@fix/array', 'libs/array')
const string = workspace('@fix/string', 'libs/string')
const cli = workspace('@fix/cli', 'libs/cli')
const devkit = workspace('@fix/devkit', 'apps/devkit')

describe(summarizeBuilds.name, () => {
  it('should name what was built, skipped and why, and what failed, when one build among several fails', async () => {
    const outcomes: Record<string, BuildOutcome> = {
      '@fix/array': { status: 'built' },
      '@fix/string': { status: 'failed' },
      '@fix/cli': { status: 'skipped', reason: 'dist is current' },
      '@fix/devkit': { status: 'built' },
    }
    const reports = await runWorkspaceTasks(
      [array, string, cli, devkit],
      async (ws) => {
        return outcomes[ws.name]
      },
      {
        isFailure: (outcome) => {
          return outcome.status === 'failed'
        },
      }
    )
    expect(summarizeBuilds(reports)).toEqual([
      'built (2): @fix/array, @fix/devkit',
      'skipped, dist is current (1): @fix/cli',
      'failed (1): @fix/string',
    ])
  })
})
