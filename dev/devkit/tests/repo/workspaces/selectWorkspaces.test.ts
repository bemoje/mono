import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getWorkspaces } from '../../../src/repo/workspaces/getWorkspaces'
import { it } from 'vitest'
import { selectWorkspaces } from '../../../src/repo/workspaces/selectWorkspaces'
import { vi } from 'vitest'

const array = createTestWorkspace('@fix/array', 'libs/array')
const string = createTestWorkspace('@fix/string', 'libs/string')
const strings = createTestWorkspace('@fix/strings', 'libs/strings')
const devkit = createTestWorkspace('@fix/devkit', 'dev/devkit')
const runner = createTestWorkspace('pkg-runner', 'apps/pkg-runner')
const workspaces = [devkit, runner, array, string, strings]
vi.mock('../../../src/repo/workspaces/getWorkspaces')
vi.mocked(getWorkspaces).mockReturnValue(workspaces)

describe(selectWorkspaces.name, () => {
  it('should select a workspace by its directory name, its path from the repo root or its package name', () => {
    expect(selectWorkspaces(['string'])).toEqual([string])
    expect(selectWorkspaces(['libs/string'])).toEqual([string])
    expect(selectWorkspaces(['./libs/string/'])).toEqual([string])
    expect(selectWorkspaces(['@fix/string'])).toEqual([string])
    expect(selectWorkspaces(['pkg-runner'])).toEqual([runner])
  })

  it('should select by a glob over any of those', () => {
    expect(selectWorkspaces(['libs/*'])).toEqual([array, string, strings])
    expect(selectWorkspaces(['@fix/st*'])).toEqual([string, strings])
    expect(selectWorkspaces(['@fix/{string,array}'])).toEqual([array, string])
    expect(selectWorkspaces(['str*'])).toEqual([string, strings])
  })

  it('should take several selectors, as words or separated by commas, but not split a glob on the commas inside its braces', () => {
    expect(selectWorkspaces(['string', 'devkit'])).toEqual([devkit, string])
    expect(selectWorkspaces(['string,devkit'])).toEqual([devkit, string])
    expect(selectWorkspaces(['libs/{array,string},dev/devkit'])).toEqual([devkit, array, string])
  })

  it('should give each workspace once, in the order of the workspaces', () => {
    expect(selectWorkspaces(['strings', 'libs/*', '@fix/array'])).toEqual([array, string, strings])
  })

  it('should throw when nothing is selected', () => {
    for (const selectors of [[], [''], [',', ' , ,']]) {
      expect(() => {
        return selectWorkspaces(selectors)
      }).toThrow(`No workspace is selected by "${selectors.join(' ')}".`)
    }
  })

  it('should throw when a selector matches no workspace, and name it', () => {
    expect(() => {
      return selectWorkspaces(['string,nothing'])
    }).toThrow('No workspace matches "nothing".')
    expect(() => {
      return selectWorkspaces(['libs/x*'])
    }).toThrow('No workspace matches "libs/x*".')
  })
})
