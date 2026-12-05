import { Command } from '@bemoje/cli/Command'
import { commandLineNeedsTheTasks } from './commandLineNeedsTheTasks'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

const cli = new Command('dk')
  .setVersion('1.0.0')
  .addCommand('run', (cmd) => cmd.addArgument('[names...]', { description: 'names' }))
  .addCommand('count-lines-of-code', (cmd) => cmd)
const needs = (argv: string[]) => commandLineNeedsTheTasks(cli, argv)

describe(commandLineNeedsTheTasks.name, () => {
  it('should need them for a command of a task, run, the help that lists the commands and the prompt', () => {
    expect(needs(['eslint', '--plan'])).toBe(true)
    expect(needs(['--debug', 'eslint'])).toBe(true)
    expect(needs(['run', 'eslint'])).toBe(true)
    expect(needs(['--help'])).toBe(true)
    expect(needs([])).toBe(true)
  })

  it('should not need them for a command written by hand, alias too, or the version', () => {
    expect(needs(['count-lines-of-code', '--help'])).toBe(false)
    expect(needs(['cloc'])).toBe(false)
    expect(needs(['--version'])).toBe(false)
    expect(needs(['-V'])).toBe(false)
  })
})
