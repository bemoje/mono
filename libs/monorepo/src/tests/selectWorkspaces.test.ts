import { createTestWorkspace } from '../internal/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { selectWorkspaces } from '../selectWorkspaces'

const array = createTestWorkspace('@fix/array', 'libs/array')
const string = createTestWorkspace('@fix/string', 'libs/string')
const strings = createTestWorkspace('@fix/strings', 'libs/strings')
const devkit = createTestWorkspace('@fix/devkit', 'apps/devkit')
const runner = createTestWorkspace('pkg-runner', 'apps/pkg-runner')
const workspaces = [devkit, runner, array, string, strings]

describe(selectWorkspaces.name, () => {
  it('should select a workspace by its directory name, its path from the repo root or its package name', () => {
    expect(selectWorkspaces(['string'], workspaces)).toEqual([string])
    expect(selectWorkspaces(['libs/string'], workspaces)).toEqual([string])
    expect(selectWorkspaces(['./libs/string/'], workspaces)).toEqual([string])
    expect(selectWorkspaces(['@fix/string'], workspaces)).toEqual([string])
    expect(selectWorkspaces(['pkg-runner'], workspaces)).toEqual([runner])
  })

  it('should select by a glob over any of those', () => {
    expect(selectWorkspaces(['libs/*'], workspaces)).toEqual([array, string, strings])
    expect(selectWorkspaces(['@fix/st*'], workspaces)).toEqual([string, strings])
    expect(selectWorkspaces(['@fix/{string,array}'], workspaces)).toEqual([array, string])
    expect(selectWorkspaces(['str*'], workspaces)).toEqual([string, strings])
  })

  it('should take several selectors, as words or separated by commas, but not split a glob on the commas inside its braces', () => {
    expect(selectWorkspaces(['string', 'devkit'], workspaces)).toEqual([devkit, string])
    expect(selectWorkspaces(['string,devkit'], workspaces)).toEqual([devkit, string])
    expect(selectWorkspaces(['libs/{array,string},apps/devkit'], workspaces)).toEqual([devkit, array, string])
  })

  it('should give each workspace once, in the order of the workspaces', () => {
    expect(selectWorkspaces(['strings', 'libs/*', '@fix/array'], workspaces)).toEqual([array, string, strings])
  })

  it('should throw when nothing is selected', () => {
    for (const selectors of [[], [''], [',', ' , ,']]) {
      expect(() => {
        return selectWorkspaces(selectors, workspaces)
      }).toThrow(`No workspace is selected by "${selectors.join(' ')}".`)
    }
  })

  it('should throw when a selector matches no workspace, and name it', () => {
    expect(() => {
      return selectWorkspaces(['string,nothing'], workspaces)
    }).toThrow('No workspace matches "nothing".')
    expect(() => {
      return selectWorkspaces(['libs/x*'], workspaces)
    }).toThrow('No workspace matches "libs/x*".')
  })
})
