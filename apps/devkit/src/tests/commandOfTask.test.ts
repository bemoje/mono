import { Command } from '@bemoje/cli/Command'
import { commandOfTask } from '../lib/commandOfTask'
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
const fixer = defineTask({ name: 'fixer', alias: 'fx', summary: 'Fix it.', run, fixable: {} })
const lint = defineTask({
  name: 'lint',
  summary: 'Lint it.',
  description: 'Errors only.',
  run,
  takesToolArgs: true,
})
const gate = defineTask({ name: 'gate', summary: 'All of it.', dependsOn: [lint, fixer] })

describe(commandOfTask.name, () => {
  const cli = new Command('dk')
  const tasksCommand = cli.addCommand('tasks').commands.tasks
  for (const task of [gate, fixer, lint]) {
    tasksCommand.addCommand(task.name, commandOfTask(task))
  }
  const commandOf = (name: string) => {
    return (tasksCommand.commands as Record<string, Command>)[name]
  }
  const optionsOf = (name: string) => {
    return commandOf(name).options.map(({ long }) => {
      return long
    })
  }

  it('should make the command of a task, with its summary and description', () => {
    expect(Object.keys(cli.commands)).toEqual(['tasks'])
    expect(Object.keys(tasksCommand.commands)).toEqual(['gate', 'fixer', 'lint'])
    expect(commandOf('lint')).toMatchObject({ summary: 'Lint it.', description: 'Errors only.' })
    expect(commandOf('fixer')).toMatchObject({ summary: 'Fix it.', description: '' })
  })

  it('should give the command the alias of its task, and none without one', async () => {
    expect(commandOf('fixer').aliases).toEqual(['fx'])
    expect(commandOf('lint').aliases).toEqual([])
    await cli.parseArgv(['tasks', 'fx', '--plan']).execute()
    expect(vi.mocked(runAction).mock.lastCall![0]).toEqual(['fixer'])
  })

  it('should offer --fix only where the task, or one it reaches, can repair what it checks', () => {
    expect(optionsOf('gate')).toEqual(['plan', 'force', 'fix', 'concurrency'])
    expect(optionsOf('fixer')).toEqual(['plan', 'force', 'fix', 'concurrency'])
    expect(optionsOf('lint')).toEqual(['plan', 'force', 'concurrency'])
  })

  it('should say how arguments are given to the tool in the help of a task that takes them, and only there', () => {
    const helpOfGlobs = (name: string) => {
      return commandOf(name).arguments[0].description
    }
    expect(helpOfGlobs('lint')).toContain(
      'The first option that is none of these, and every word after it, go to the tool of lint: dk tasks lint src <tool options>.'
    )
    expect(helpOfGlobs('fixer')).not.toContain('tool')
  })

  it('should run the task as `run` does, with the globs, the options and the words after -- for its tool', async () => {
    await cli.parseArgv(['tasks', 'lint', 'src', '--force', '--', '--max-warnings', '0']).execute()
    const [args, opts, ctx] = vi.mocked(runAction).mock.lastCall!
    expect(args).toEqual(['lint', 'src', '--max-warnings', '0'])
    expect(opts).toMatchObject({ force: true, concurrency: '4' })
    expect(ctx.argv).toEqual(['src', '--force', '--', '--max-warnings', '0'])
  })

  it('should take the first option that is none of the command for its tool, without --, where the task takes them', async () => {
    await cli.parseArgv(['tasks', 'lint', 'src', '--force', '-t', 'a name', '--plan']).execute()
    const [args, opts, ctx] = vi.mocked(runAction).mock.lastCall!
    expect(args).toEqual(['lint', 'src', '-t', 'a name', '--plan'])
    expect(opts).toMatchObject({ force: true })
    expect(opts).not.toHaveProperty('plan')
    expect(ctx.argv).toEqual(['src', '--force', '--', '-t', 'a name', '--plan'])
    // fixer takes none: the option is an error, and the task is not run
    vi.mocked(runAction).mockClear()
    const parsed = cli.parseArgv(['tasks', 'fixer', '--max-warnings', '0'])
    expect(parsed.errors).toBeDefined()
    expect(runAction).not.toHaveBeenCalled()
  })
})
