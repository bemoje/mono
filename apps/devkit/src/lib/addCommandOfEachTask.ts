import type { Command } from '@bemoje/cli/Command'
import type { Task } from '@bemoje/tasks/Task'

/**
 * Adds to the command line a command for each task, named and described as the task: `dk <task> [globs...]` is
 * `dk run <task> [globs...]`, with the same options (`runAction`), and the words from the first option that is none of
 * these go to the task's tool (`insertDoubleDashBeforeToolArguments`).
 * `--fix` is offered only where the task, or one it reaches, can repair what it checks.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function addCommandOfEachTask(cli: Command<[], any, any, any>, tasks: readonly Task[]): void {
  for (const task of tasks) {
    const cmd = cli.command(task.name, (sub) =>
      sub
        .setGroup('Task Commands')
        .setDescription(task.description ?? '')
        .addArgument('[globs...]', {
          description: [
            'Globs from the root that narrow the run to their files (a folder too).',
            ...(task.takesToolArgs
              ? [
                  `The first option that is none of these, and every word after it, go to the tool of ${task.name}: dk ${task.name} src <tool options>.`,
                ]
              : []),
          ].join(' '),
        })
        .addOption('-p, --plan', { description: 'Print what would run and why, and run nothing.' })
        .addOption('-f, --force', {
          description: 'Run in full: the record of what passed is not looked at.',
        })
    )
    if (reachesFixableTask(task)) {
      cmd.addOption('-x, --fix', {
        description:
          'Let each task of the run that can repair what it checks do so. Without it, each only checks.',
      })
    }
    cmd
      .addOption('-c, --concurrency <n>', { description: 'How many tasks run at once.', defaultValue: '4' })
      .setAction(
        async (globs, opts, ctx) =>
          await (await import('../commands/run')).runAction([task.name, ...globs], opts, ctx)
      )
  }
}

/** The task, or one it reaches through `dependsOn` or `teardown`, can repair what it checks. */
function reachesFixableTask(task: Task): boolean {
  return task.fixable !== undefined || [...task.dependsOn, ...task.teardown].some(reachesFixableTask)
}
