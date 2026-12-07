import { Command } from '@bemoje/cli/Command'
import { commandLineNeedsTheTasks } from './commandLineNeedsTheTasks'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

const cli = new Command('dk')
  .setVersion('1.0.0')
  .addCommand('run', (cmd) => cmd.addArgument('[names...]', { description: 'names' }))
  .addCommand('tasks', (cmd) => cmd.addAliases('t'))
  .addCommand('count-lines', (cmd) => cmd)
const needs = (argv: string[]) => commandLineNeedsTheTasks(cli, argv)

describe(commandLineNeedsTheTasks.name, () => {
  it('should need them for tasks, alias too, run and the prompt of --interactive', () => {
    expect(needs(['tasks', 'eslint', '--plan'])).toBe(true)
    expect(needs(['--debug', 't', 'eslint'])).toBe(true)
    expect(needs(['tasks', '--help'])).toBe(true)
    expect(needs(['run', 'eslint'])).toBe(true)
    expect(needs(['--interactive'])).toBe(true)
    expect(needs(['-i'])).toBe(true)
    expect(needs(['-Di'])).toBe(true)
    expect(needs(['count-lines', '-i'])).toBe(true)
  })

  it('should not need them for another command, alias too, a word that names none, no word, the help or the version', () => {
    expect(needs(['count-lines', '--help'])).toBe(false)
    expect(needs(['cl'])).toBe(false)
    expect(needs(['eslint'])).toBe(false)
    expect(needs([])).toBe(false)
    expect(needs(['--help'])).toBe(false)
    expect(needs(['--debug'])).toBe(false)
    expect(needs(['--version'])).toBe(false)
    expect(needs(['-V'])).toBe(false)
  })
})
