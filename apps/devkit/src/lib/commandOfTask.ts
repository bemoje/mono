import type { Command } from '@bemoje/cli/Command'
import type { Task } from '@bemoje/tasks/Task'

/**
 * Makes the command of a task under `tasks`, with its alias, summary and description:
 * `dk tasks <task> [globs...]` is `dk run <task> [globs...]`, with the same options (`runAction`), and the words from
 * the first option that is none of these go to the task's tool, where it takes them (`takesToolArgs`): they need
 * no `--`, which yarn.ps1 drops in PowerShell before devkit sees it.
 * `--fix` is offered only where the task, or one it reaches, can repair what it checks.
 *
 * @returns What `addCommand` takes after the name of the task: `.addCommand(eslint.name, commandOfTask(eslint))`.
 */
export function commandOfTask(task: Task) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (cmd: Command<[], any, any>) => {
    const withRunOptions = cmd
      .setSummary(task.summary)
      .setDescription(task.description ?? '')
      .addArgument('[globs...]', {
        description: [
          'Globs from the root that narrow the run to their files (a folder too).',
          ...(task.takesToolArgs
            ? [
                `The first option that is none of these, and every word after it, go to the tool of ${task.name}: dk tasks ${task.name} src <tool options>. Such a run always runs, and leaves the record as it was.`,
              ]
            : []),
        ].join(' '),
      })
      .addOption('-p, --plan', { description: 'Print what would run and why, and run nothing.' })
      .addOption('-f, --force', {
        description:
          'Run in full: the record of what passed is not looked at, and eslint, prettier, knip and typecheck delete their caches first.',
      })
    if (task.alias !== undefined) {
      withRunOptions.setAliases(task.alias)
    }
    if (task.takesToolArgs) {
      withRunOptions.setUnknownOptionsAsArguments()
    }
    if (reachesFixableTask(task)) {
      withRunOptions.addOption('-x, --fix', {
        description:
          'Let each task of the run that can repair what it checks do so. Without it, each only checks.',
      })
    }
    return withRunOptions
      .addOption('-c, --concurrency <n>', { description: 'How many tasks run at once.', defaultValue: '4' })
      .setAction(async (globs, opts, ctx) => {
        return await (await import('../commands/run')).runAction([task.name, ...globs], opts, ctx)
      })
  }
}

/** The task, or one it reaches through `dependsOn` or `teardown`, can repair what it checks. */
function reachesFixableTask(task: Task): boolean {
  return task.fixable !== undefined || [...task.dependsOn, ...task.teardown].some(reachesFixableTask)
}
