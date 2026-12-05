import { Command } from '@bemoje/cli/Command'
import { addCommandOfEachTask } from './addCommandOfEachTask'
import { defineTask } from '@bemoje/tasks/defineTask'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { insertDoubleDashBeforeToolArguments } from './insertDoubleDashBeforeToolArguments'
import { it } from 'vitest'

const run = () => {}
const lint = defineTask({ name: 'lint', run, takesToolArgs: true, fixable: {} })
const format = defineTask({ name: 'format', run, takesToolArgs: true })
const readme = defineTask({ name: 'readme', run })
const tasks = [lint, format, readme]

const cli = new Command('dk').addCommand('run', (cmd) =>
  cmd
    .addArgument('[names...]', { description: 'names' })
    .addOption('-p, --plan', { description: 'plan' })
    .addOption('-c, --concurrency <n>', { description: 'concurrency' })
    .addOption('-l, --list', { description: 'list' })
)
addCommandOfEachTask(cli, tasks)
const insert = (argv: string[]) => insertDoubleDashBeforeToolArguments(cli, argv, tasks)

describe(insertDoubleDashBeforeToolArguments.name, () => {
  it('should put -- before the first option that is not one of the command of a task that takes tool arguments', () => {
    expect(insert(['lint', '--max-warnings', '0'])).toEqual(['lint', '--', '--max-warnings', '0'])
    expect(insert(['lint', 'src', '--force', '-t', 'a name', '--plan'])).toEqual([
      'lint',
      'src',
      '--force',
      '--',
      '-t',
      'a name',
      '--plan',
    ])
    expect(insert(['--debug', 'lint', '--zz'])).toEqual(['--debug', 'lint', '--', '--zz'])
  })

  it('should take the options of the command for its own, the value of --concurrency and --help too', () => {
    for (const argv of [
      ['lint', '--force', '-c', '2', '--plan', '-x'],
      ['lint', '-c', '2'],
      ['lint', '--help'],
    ]) {
      expect(insert(argv)).toEqual(argv)
    }
  })

  it('should leave an explicit -- where it is', () => {
    expect(insert(['lint', '--zz', '--', '-t', 'x'])).toEqual(['lint', '--zz', '--', '-t', 'x'])
  })

  it('should leave the words of a task that takes no tool arguments, and of a run of several tasks', () => {
    expect(insert(['readme', '--bogus'])).toEqual(['readme', '--bogus'])
    expect(insert(['run', 'lint', 'format', '--bogus'])).toEqual(['run', 'lint', 'format', '--bogus'])
    expect(insert(['run', 'lint', 'readme', '--bogus'])).toEqual(['run', 'lint', 'readme', '--bogus'])
  })

  it('should put -- in a run that names one task that takes them, a name after the tool option not counting', () => {
    expect(insert(['run', 'lint', 'src', '-c', '2', '--zz'])).toEqual([
      'run',
      'lint',
      'src',
      '-c',
      '2',
      '--',
      '--zz',
    ])
    expect(insert(['run', 'lint', 'lint', '--zz'])).toEqual(['run', 'lint', 'lint', '--', '--zz'])
    expect(insert(['run', 'lint', '-t', 'format'])).toEqual(['run', 'lint', '--', '-t', 'format'])
  })

  it('should leave a command line that names no command of a task', () => {
    for (const argv of [[], ['--version'], ['wat', '--zz'], ['run', '--zz']]) {
      expect(insert(argv)).toEqual(argv)
    }
  })
})
