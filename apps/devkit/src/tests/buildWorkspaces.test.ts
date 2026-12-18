import type { BuildOutcome } from '../lib/buildWorkspaces'
import { Workspace } from '@bemoje/monorepo/Workspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { parseConcurrency } from '../lib/buildWorkspaces'
import { selectBuilds } from '../lib/buildWorkspaces'
import { runWorkspaceTasks } from '@bemoje/monorepo/runWorkspaceTasks'
import { summarizeBuilds } from '../lib/buildWorkspaces'

const workspace = (name: string, relativePath: string) => {
  return new Workspace({ path: relativePath, root: '/repo', packageJson: { name } })
}
const array = workspace('@fix/array', 'libs/array')
const string = workspace('@fix/string', 'libs/string')
const cli = workspace('@fix/cli', 'libs/cli')
const devkit = workspace('@fix/devkit', 'apps/devkit')
const scripts = workspace('scripts', 'scripts')

const NOTHING = 'Nothing is selected to build: pass workspaces, or --all, --all-libs or --all-apps.'
const every = [array, cli, string, devkit, scripts]

describe(selectBuilds.name, () => {
  it('should select the workspaces that were named, in the order of all of them, whatever their kind', () => {
    expect(selectBuilds(every, [devkit, array], {})).toEqual([array, devkit])
  })

  it('should select every lib and app with all, and not a workspace that is neither', () => {
    expect(selectBuilds(every, [], { all: true })).toEqual([array, cli, string, devkit])
  })

  it('should select every lib with allLibs, and every app with allApps', () => {
    expect(selectBuilds(every, [], { allLibs: true })).toEqual([array, cli, string])
    expect(selectBuilds(every, [], { allApps: true })).toEqual([devkit])
    expect(selectBuilds(every, [], { allLibs: true, allApps: true })).toEqual([array, cli, string, devkit])
  })

  it('should add the options to the named workspaces, each once', () => {
    expect(selectBuilds(every, [devkit, scripts, array], { allLibs: true })).toEqual([
      array,
      cli,
      string,
      devkit,
      scripts,
    ])
    expect(selectBuilds(every, [array], { all: true, allLibs: true })).toEqual([array, cli, string, devkit])
  })

  it('should refuse a selection of nothing, and say what to pass', () => {
    expect(() => {
      return selectBuilds(every, [], {})
    }).toThrow(NOTHING)
    expect(() => {
      return selectBuilds([devkit], [], { allLibs: true })
    }).toThrow(NOTHING)
  })
})

describe(parseConcurrency.name, () => {
  it('should give 10 by default, or the whole number given', () => {
    expect(parseConcurrency(undefined)).toBe(10)
    expect(parseConcurrency('3')).toBe(3)
  })

  it('should refuse anything but a whole number from 1', () => {
    for (const value of ['0', '-1', '1.5', 'many']) {
      expect(() => {
        return parseConcurrency(value)
      }).toThrow(`--concurrency has to be a whole number from 1, not "${value}"`)
    }
  })
})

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

  it('should name a build that threw, and each reason to skip', async () => {
    const reports = await runWorkspaceTasks([array, string, cli], async (ws): Promise<BuildOutcome> => {
      if (ws === array) {
        throw new Error('broke')
      }
      return { status: 'skipped', reason: ws === string ? 'private' : 'version already on npm' }
    })
    expect(summarizeBuilds(reports)).toEqual([
      'skipped, private (1): @fix/string',
      'skipped, version already on npm (1): @fix/cli',
      'failed (1): @fix/array',
    ])
    expect(
      summarizeBuilds([{ workspace: array, state: 'not started', reason: 'the run stopped: @fix/b failed' }])
    ).toEqual(['not started (1): @fix/array'])
  })
})
