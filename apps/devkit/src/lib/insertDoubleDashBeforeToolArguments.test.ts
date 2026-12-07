import { Command } from '@bemoje/cli/Command'
import { commandOfTask } from './commandOfTask'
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

const cli = new Command('dk')
  .addCommand('run', (cmd) =>
    cmd
      .addArgument('[names...]', { description: 'names' })
      .addOption('-p, --plan', { description: 'plan' })
      .addOption('-c, --concurrency <n>', { description: 'concurrency' })
      .addOption('-l, --list', { description: 'list' })
  )
  .addCommand('tasks', (cmd) =>
    cmd
      .addAliases('t')
      .addCommand(lint.name, commandOfTask(lint))
      .addCommand(format.name, commandOfTask(format))
      .addCommand(readme.name, commandOfTask(readme))
  )
const insert = (argv: string[]) => insertDoubleDashBeforeToolArguments(cli, argv, tasks)

describe(insertDoubleDashBeforeToolArguments.name, () => {
  it('should put -- before the first option that is not one of the command of a task that takes tool arguments', () => {
    expect(insert(['tasks', 'lint', '--max-warnings', '0'])).toEqual([
      'tasks',
      'lint',
      '--',
      '--max-warnings',
      '0',
    ])
    expect(insert(['t', 'lint', 'src', '--force', '-t', 'a name', '--plan'])).toEqual([
      't',
      'lint',
      'src',
      '--force',
      '--',
      '-t',
      'a name',
      '--plan',
    ])
    expect(insert(['--debug', 'tasks', 'lint', '--zz'])).toEqual(['--debug', 'tasks', 'lint', '--', '--zz'])
  })

  it('should take the options of the command for its own, the value of --concurrency and --help too', () => {
    for (const argv of [
      ['tasks', 'lint', '--force', '-c', '2', '--plan', '-x'],
      ['tasks', 'lint', '-c', '2'],
      ['tasks', 'lint', '--help'],
      ['tasks', '--help'],
    ]) {
      expect(insert(argv)).toEqual(argv)
    }
  })

  it('should leave an explicit -- where it is', () => {
    expect(insert(['tasks', 'lint', '--zz', '--', '-t', 'x'])).toEqual(['tasks', 'lint', '--zz', '--', '-t', 'x'])
  })

  it('should leave the words of a task that takes no tool arguments, and of a run of several tasks', () => {
    expect(insert(['tasks', 'readme', '--bogus'])).toEqual(['tasks', 'readme', '--bogus'])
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
    for (const argv of [
      [],
      ['--version'],
      ['wat', '--zz'],
      ['lint', '--zz'],
      ['tasks', 'wat', '--zz'],
      ['run', '--zz'],
    ]) {
      expect(insert(argv)).toEqual(argv)
    }
  })
})
