import { cli } from '../src/cli'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { findCommand } from '@bemoje/cli/findCommand'
import { getRepoRootDirpath } from '../src/repo/workspaces/getRepoRootDirpath'
import { it } from 'vitest'
import { spawnSync } from 'node:child_process'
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

const RUN_STEPS = 'yarn dk run $debug \\'
const INSTALL_STEP = 'yarn work gate-install'
const TAKE_FIRST_TREE = 'before=$(yarn work gate-tree)'
const TAKE_TREE = 'tree=$(yarn work gate-tree)'
const SAY_REWRITTEN = 'yarn work gate-rewrote "$before" "$tree"'

/** The steps a gate runs before it takes the tree, which may rewrite files, and after, which only check. */
function partsOf(gate: string) {
  const lines = linesOf(gate)
  const taken = lines.indexOf(TAKE_TREE)
  const stepsOf = (part: readonly string[]) => {
    return part
      .filter((line) => {
        return line.startsWith('  ') || line.startsWith(INSTALL_STEP)
      })
      .map((line) => {
        return line.replace('yarn work gate-', '').trim().replace(/ \\$/, '').replaceAll("'", '')
      })
  }
  const writing = stepsOf(lines.slice(0, taken))
  const checking = stepsOf(lines.slice(taken))
  return { writing, checking, steps: [...writing, ...checking], passes: lines.at(-1), lines, taken }
}

function stepsWithoutVitest(gate: string) {
  return partsOf(gate).steps.filter((step) => {
    return !step.startsWith('vitest ')
  })
}

describe('the gates of scripts/', () => {
  it('should name the steps of precommit, prepush and prepublish in order, the tree taken after the last that rewrites', () => {
    const cleaning = ['cleanup', 'missing-dependencies', 'constraints']
    const fixing = ['eslint', 'prettier']
    const checking = ['changeset check', 'typecheck']
    const further = ['knip', 'dead-files', 'platform-check', 'todo-tests']
    expect(partsOf('precommit')).toMatchObject({
      writing: [...cleaning, ...fixing],
      checking: [...checking, 'vitest precommit'],
    })
    expect(partsOf('prepush')).toMatchObject({
      writing: ['install', ...cleaning, 'run-examples --since-push', 'readme', ...fixing],
      checking: [...checking, ...further, 'vitest prepush'],
    })
    expect(partsOf('prepublish')).toMatchObject({
      writing: ['install --check-cache', 'clear-caches', ...cleaning, 'run-examples', 'readme', ...fixing],
      checking: [...checking, ...further, 'vitest prepublish'],
    })
    for (const gate of GATES) {
      const { lines, taken } = partsOf(gate)
      expect(lines.slice(taken + 1, taken + 3), gate).toEqual([SAY_REWRITTEN, RUN_STEPS])
    }
  })

  it('should make each step of a gate a command of cli', () => {
    for (const gate of GATES) {
      // The install is a command of yarn work
      const ofCli = partsOf(gate).steps.filter((step) => {
        return !step.startsWith('install')
      })
      for (const step of ofCli) {
        const [name, subcommand] = step.split(' ').filter((word) => {
          return !word.startsWith('--')
        })
        const command = findCommand(cli, name)
        expect(command, `${gate}: ${step}`).toBeDefined()
        expect(!subcommand || findCommand(command!, subcommand), `${gate}: ${step}`).toBeTruthy()
      }
    }
  })

  it('should be run by the script of the same name in package.json, through yarn work gate', () => {
    for (const gate of GATES) {
      expect(scripts[gate]).toBe(`yarn work gate ${gate}`)
    }
    expect(scripts.work).toBe('node --import tsx dev/work/src/main.ts')
  })

  it('should stop at a failing step, and not have a step on the line of yarn dk run', () => {
    for (const gate of GATES) {
      expect(linesOf(gate)[0], gate).toBe('set -euo pipefail')
      const runs = linesOf(gate).filter((line) => {
        return line.startsWith('yarn dk ')
      })
      expect([...new Set(runs)], gate).toEqual([RUN_STEPS])
    }
  })

  it('should take the flags of flags.sh, and the tree before the first step', () => {
    for (const gate of GATES) {
      const { lines } = partsOf(gate)
      expect(lines.slice(1, 3), gate).toEqual(['source "$(dirname "$0")/flags.sh" "$@"', TAKE_FIRST_TREE])
    }
  })

  it('should end each gate with yarn work gate-passed, its own name and the tree', () => {
    for (const gate of GATES) {
      expect(partsOf(gate).passes).toBe(`yarn work gate-passed ${gate} "$tree"`)
    }
  })

  it('should make prepush cover the steps of precommit', () => {
    expect(
      stepsWithoutVitest('prepush').filter((step) => {
        return stepsWithoutVitest('precommit').includes(step)
      })
    ).toEqual(stepsWithoutVitest('precommit'))
  })

  it('should make prepublish cover the steps of prepush, all the examples and the cache too', () => {
    const steps = stepsWithoutVitest('prepush').map((step) => {
      return step.replace(' --since-push', '')
    })
    expect(
      stepsWithoutVitest('prepublish')
        .map((step) => {
          return step.replace(' --check-cache', '')
        })
        .filter((step) => {
          return steps.includes(step)
        })
    ).toEqual(steps)
  })
})

describe('scripts/flags.sh', () => {
  const run = (args: string[], command: string) => {
    const script = `set -euo pipefail; source "${root}/scripts/flags.sh" "$@"; ${command}`
    const result = spawnSync('bash', ['-c', script, 'gate.sh', ...args], { encoding: 'utf8' })
    return { stdout: result.stdout, stderr: result.stderr, code: result.status }
  }

  it.each(['-q', '--quiet', '--no-color', '-x'])('should fail with a usage line on %s', (flag) => {
    expect(run([flag], 'echo after')).toEqual({
      stdout: '',
      stderr: 'usage: yarn gate [--debug]\n',
      code: 2,
    })
  })

  it.each([
    [[], ''],
    [['--debug'], '--debug'],
  ])('should with %j set debug to "%s"', (flags, expected) => {
    expect(run(flags, 'echo "[$debug]"').stdout).toBe(`[${expected}]\n`)
  })
})
