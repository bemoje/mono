import { cli } from '../cli'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { findCommand } from '@bemoje/cli/findCommand'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import upath from 'upath'

const GATES = ['precommit', 'prepush', 'prepublish'] as const

const scripts: Record<string, string> = fs.readJsonSync(upath.join(getRepoRootDirpath(), 'package.json')).scripts

function partsOf(gate: string) {
  const parts = scripts[gate].split(' && ')
  const passes = parts.at(-1)
  const run = parts.at(-2)!
  const steps = run
    .replace('yarn dk run ', '')
    .match(/'[^']*'|\S+/g)!
    .map((step) => {
      return step.replaceAll("'", '')
    })
  return { steps, passes }
}

function stepsWithoutVitest(gate: string) {
  return partsOf(gate).steps.filter((step) => {
    return !step.startsWith('vitest ')
  })
}

describe('the gates of package.json', () => {
  it('should name the steps of precommit, prepush and prepublish in order', () => {
    const cleanChecks = ['cleanup', 'missing-dependencies', 'constraints']
    const checks = ['eslint', 'prettier', 'typecheck']
    expect(partsOf('precommit').steps).toEqual([...cleanChecks, ...checks, 'vitest precommit'])
    expect(partsOf('prepush').steps).toEqual([
      ...cleanChecks,
      'readme',
      ...checks,
      'knip',
      'platform-check',
      'todo-tests',
      'vitest prepush',
    ])
    expect(partsOf('prepublish').steps).toEqual([
      ...cleanChecks,
      'readme',
      'clear-caches',
      ...checks,
      'knip',
      'platform-check',
      'todo-tests',
      'vitest prepublish',
    ])
  })

  it('should make each step of a gate a command of cli', () => {
    for (const gate of GATES) {
      for (const step of partsOf(gate).steps) {
        const [name, subcommand] = step.split(' ')
        const command = findCommand(cli, name)
        expect(command, `${gate}: ${step}`).toBeDefined()
        expect(!subcommand || findCommand(command!, subcommand), `${gate}: ${step}`).toBeTruthy()
      }
    }
  })

  it('should end each gate with yarn work gate-passed and its own name', () => {
    for (const gate of GATES) {
      expect(partsOf(gate).passes).toBe(`yarn work gate-passed ${gate}`)
    }
  })

  it('should make prepush cover the steps of precommit', () => {
    expect(
      stepsWithoutVitest('prepush').filter((step) => {
        return stepsWithoutVitest('precommit').includes(step)
      })
    ).toEqual(stepsWithoutVitest('precommit'))
  })

  it('should make prepublish cover the steps of prepush', () => {
    expect(
      stepsWithoutVitest('prepublish').filter((step) => {
        return stepsWithoutVitest('prepush').includes(step)
      })
    ).toEqual(stepsWithoutVitest('prepush'))
  })
})
