import { Workspace } from '../../../src/repo/workspaces/Workspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { selectBuilds } from '../../../src/lib/build/selectBuilds'

const workspace = (name: string, relativePath: string) => {
  return new Workspace({ path: relativePath, root: '/repo', packageJson: { name } })
}
const array = workspace('@fix/array', 'libs/array')
const string = workspace('@fix/string', 'libs/string')
const cli = workspace('@fix/cli', 'libs/cli')
const tool = workspace('@fix/tool', 'apps/tool')
const scripts = workspace('scripts', 'scripts')
const devkit = workspace('devkit', 'dev/devkit')

const NOTHING = 'Nothing is selected to build: pass workspaces, or --all, --all-libs or --all-apps.'
const every = [array, cli, string, tool, scripts]

describe(selectBuilds.name, () => {
  it('should select the workspaces that were named, in the order of all of them, whatever their kind', () => {
    expect(selectBuilds(every, [tool, array], {})).toEqual([array, tool])
  })

  it('should select every lib and app with all, and not a workspace that is neither', () => {
    expect(selectBuilds(every, [], { all: true })).toEqual([array, cli, string, tool])
  })

  it('should select every lib with allLibs, and every app with allApps', () => {
    expect(selectBuilds(every, [], { allLibs: true })).toEqual([array, cli, string])
    expect(selectBuilds(every, [], { allApps: true })).toEqual([tool])
    expect(selectBuilds(every, [], { allLibs: true, allApps: true })).toEqual([array, cli, string, tool])
  })

  it('should add the options to the named workspaces, each once', () => {
    expect(selectBuilds(every, [tool, scripts, array], { allLibs: true })).toEqual([
      array,
      cli,
      string,
      tool,
      scripts,
    ])
    expect(selectBuilds(every, [array], { all: true, allLibs: true })).toEqual([array, cli, string, tool])
  })

  it('should reach no dev workspace with all, allLibs or allApps', () => {
    const withDev = [array, devkit, tool]
    expect(selectBuilds(withDev, [], { all: true })).toEqual([array, tool])
    expect(selectBuilds(withDev, [], { allLibs: true, allApps: true })).toEqual([array, tool])
    expect(() => {
      return selectBuilds([devkit], [], { all: true })
    }).toThrow(NOTHING)
  })

  it('should refuse a selection of nothing, and say what to pass', () => {
    expect(() => {
      return selectBuilds(every, [], {})
    }).toThrow(NOTHING)
    expect(() => {
      return selectBuilds([tool], [], { allLibs: true })
    }).toThrow(NOTHING)
  })
})
