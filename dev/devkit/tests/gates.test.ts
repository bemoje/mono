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

function partsOf(gate: string) {
  const lines = linesOf(gate)
  const start = lines.findIndex((line) => {
    return line.startsWith('held yarn dk run')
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
    const checks = ['eslint', 'prettier', 'changeset check', 'typecheck']
    expect(partsOf('precommit').steps).toEqual([...cleanChecks, ...checks, 'vitest precommit'])
    expect(partsOf('prepush').steps).toEqual([
      ...cleanChecks,
      'run-examples --since-push',
      'readme',
      ...checks,
      'knip',
      'dead-files',
      'platform-check',
      'todo-tests',
      'vitest prepush',
    ])
    expect(partsOf('prepublish').steps).toEqual([
      'clear-caches',
      ...cleanChecks,
      'run-examples',
      'readme',
      ...checks,
      'knip',
      'dead-files',
      'platform-check',
      'todo-tests',
      'vitest prepublish',
    ])
  })

  it('should make each step of a gate a command of cli', () => {
    for (const gate of GATES) {
      for (const step of partsOf(gate).steps) {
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
      const { lines, start } = partsOf(gate)
      expect(lines[start], gate).toBe('held yarn dk run $debug \\')
    }
  })

  it('should take the flags of flags.sh, hold the output of the install and of the steps, and not hold gate-passed', () => {
    for (const gate of GATES) {
      const { lines } = partsOf(gate)
      expect(lines[1], gate).toBe('source "$(dirname "$0")/flags.sh" "$@"')
      expect(
        lines.filter((line) => {
          return line.startsWith('yarn ')
        }),
        gate
      ).toEqual([`yarn work gate-passed ${gate}`])
      expect(lines.includes('held yarn install') || lines.includes('held yarn install --check-cache'), gate).toBe(
        gate !== 'precommit'
      )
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

  it('should make prepublish cover the steps of prepush, all the examples too', () => {
    const steps = stepsWithoutVitest('prepush').map((step) => {
      return step.replace(' --since-push', '')
    })
    expect(
      stepsWithoutVitest('prepublish').filter((step) => {
        return steps.includes(step)
      })
    ).toEqual(steps)
  })
})

describe('scripts/flags.sh', () => {
  const run = (args: string[], command: string, env: Record<string, string> = {}) => {
    const script = `set -euo pipefail; source "${root}/scripts/flags.sh" "$@"; ${command}`
    const result = spawnSync('bash', ['-c', script, 'gate.sh', ...args], {
      encoding: 'utf8',
      env: { ...process.env, NO_COLOR: '', FORCE_COLOR: '', ...env },
    })
    return { stdout: result.stdout, stderr: result.stderr, code: result.status }
  }
  const noisy = `held bash -c 'echo out; echo err >&2; exit "$0"' `

  it('should hold nothing without a flag', () => {
    expect(run([], `${noisy}0`)).toEqual({ stdout: 'out\n', stderr: 'err\n', code: 0 })
    expect(run([], `${noisy}3`)).toEqual({ stdout: 'out\n', stderr: 'err\n', code: 3 })
  })

  it.each(['-q', '--quiet'])(
    'should with %s drop the stdout of a command that passes, and keep its stderr',
    (flag) => {
      expect(run([flag], `${noisy}0; echo after`)).toEqual({ stdout: 'after\n', stderr: 'err\n', code: 0 })
    }
  )

  it('should with -q print the stdout it held when a command fails, and exit with its code, and no further', () => {
    expect(run(['-q'], `${noisy}3; echo after`)).toEqual({ stdout: 'out\n', stderr: 'err\n', code: 3 })
  })

  it('should fail with a usage line on an argument it does not know', () => {
    expect(run(['-x'], 'echo after')).toEqual({
      stdout: '',
      stderr: 'usage: yarn gate [-q | --quiet] [--no-color] [--debug]\n',
      code: 2,
    })
  })

  it.each([
    [[], ''],
    [['--debug'], '--debug'],
    [['-q', '--debug', '--no-color'], '--debug'],
    [['--no-color', '-q'], ''],
  ])('should with %j set debug to "%s"', (flags, expected) => {
    expect(run(flags, 'echo "[$debug]"').stdout).toBe(`[${expected}]\n`)
  })

  it('should with -q and --debug still hold what the command prints', () => {
    expect(run(['--debug', '-q'], `${noisy}0; echo "[$debug]"`)).toEqual({
      stdout: '[--debug]\n',
      stderr: 'err\n',
      code: 0,
    })
  })

  it.each([[['--no-color']], [['--no-color', '-q']], [['-q', '--no-color']]])(
    'should with %s set NO_COLOR and clear FORCE_COLOR for the command',
    (flags) => {
      const colors = `held bash -c 'echo "NO_COLOR=\${NO_COLOR-unset} FORCE_COLOR=\${FORCE_COLOR-unset}" >&2'`
      const { stderr } = run(flags, colors, { FORCE_COLOR: '1' })
      expect(stderr).toContain('NO_COLOR=1 FORCE_COLOR=unset')
      expect(run([], colors, { FORCE_COLOR: '1' }).stderr).toContain('NO_COLOR= FORCE_COLOR=1')
    }
  )
})
