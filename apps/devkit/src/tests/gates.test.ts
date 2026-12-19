import { cli } from '../cli'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { findCommand } from '@bemoje/cli/findCommand'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import upath from 'upath'

const GATES = ['precommit', 'prepush', 'prepublish'] as const

const root = getRepoRootDirpath()

const scripts: Record<string, string> = fs.readJsonSync(upath.join(root, 'package.json')).scripts

function linesOf(gate: string) {
  return fs
    .readFileSync(upath.join(root, 'scripts', `${gate}.sh`), 'utf8')
    .split('\n')
    .filter((line) => {
      return line.trim() && !line.startsWith('#')
    })
}

function partsOf(gate: string) {
  const lines = linesOf(gate)
  const start = lines.findIndex((line) => {
    return line.startsWith('yarn dk run')
  })
  const passes = lines.at(-1)
  const steps = lines
    .slice(start + 1, -1)
    .map((line) => {
      return line.trim().replace(/ \\$/, '')
    })
    .map((step) => {
      return step.replaceAll("'", '')
    })
  return { steps, passes, lines, start }
}

function stepsWithoutVitest(gate: string) {
  return partsOf(gate).steps.filter((step) => {
    return !step.startsWith('vitest ')
  })
}

describe('the gates of scripts/', () => {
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

  it('should be run by the script of the same name in package.json', () => {
    for (const gate of GATES) {
      expect(scripts[gate]).toBe(`bash scripts/${gate}.sh`)
    }
  })

  it('should stop at a failing step, and not have a step on the line of yarn dk run', () => {
    for (const gate of GATES) {
      expect(linesOf(gate)[0], gate).toBe('set -euo pipefail')
      const { lines, start } = partsOf(gate)
      expect(lines[start], gate).toBe('yarn dk run \\')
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
