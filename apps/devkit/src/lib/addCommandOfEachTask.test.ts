import { Command } from '@bemoje/cli/Command'
import { addCommandOfEachTask } from './addCommandOfEachTask'
import { defineTask } from '@bemoje/tasks/defineTask'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runAction } from '../commands/run'
import { vi } from 'vitest'

vi.mock('../commands/run', () => {
  return { runAction: vi.fn() }
})

const run = () => {}
const fixer = defineTask({ name: 'fixer', description: 'Fix it.', run, fixable: {} })
const lint = defineTask({ name: 'lint', description: 'Lint it.', run, takesToolArgs: true })
const gate = defineTask({ name: 'gate', description: 'All of it.', dependsOn: [lint, fixer] })

describe(addCommandOfEachTask.name, () => {
  const cli = new Command('dk')
  addCommandOfEachTask(cli, [gate, fixer, lint])
  const commandOf = (name: string) => (cli.commands as Record<string, Command>)[name]
  const optionsOf = (name: string) => commandOf(name).options.map(({ long }) => long)

  it('should add a command for each task, named and described as the task, among the task commands', () => {
    expect(Object.keys(cli.commands)).toEqual(['gate', 'fixer', 'lint'])
    expect(commandOf('lint')).toMatchObject({ description: 'Lint it.', group: 'Task Commands' })
  })

  it('should offer --fix only where the task, or one it reaches, can repair what it checks', () => {
    expect(optionsOf('gate')).toEqual(['plan', 'force', 'fix', 'concurrency'])
    expect(optionsOf('fixer')).toEqual(['plan', 'force', 'fix', 'concurrency'])
    expect(optionsOf('lint')).toEqual(['plan', 'force', 'concurrency'])
  })

  it('should say how arguments are given to the tool in the help of a task that takes them, and only there', () => {
    const helpOfGlobs = (name: string) => commandOf(name).arguments[0].description
    expect(helpOfGlobs('lint')).toContain(
      'The first option that is none of these, and every word after it, go to the tool of lint: dk lint src <tool options>.'
    )
    expect(helpOfGlobs('fixer')).not.toContain('tool')
  })

  it('should run the task as `run` does, with the globs, the options and the words after -- for its tool', async () => {
    await cli.parseArgv(['lint', 'src', '--force', '--', '--max-warnings', '0']).execute()
    const [args, opts, ctx] = vi.mocked(runAction).mock.lastCall!
    expect(args).toEqual(['lint', 'src', '--max-warnings', '0'])
    expect(opts).toMatchObject({ force: true, concurrency: '4' })
    expect(ctx.argv).toEqual(['src', '--force', '--', '--max-warnings', '0'])
  })
})
