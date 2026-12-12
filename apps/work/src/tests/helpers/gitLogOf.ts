import { TASK_LOG_ARGS } from '../../pieces/taskState'

export type LoggedCommit = {
  readonly subject: string
  readonly body?: string
  readonly files: readonly string[]
  /** How many parents: 2 for a merge. */
  readonly parents?: number
  /** As git prints it with `%cI`. */
  readonly at?: string
}

/** The output of `git log` with TASK_LOG_ARGS, as git writes it: its record and field marks read from its own format. */
export function gitLogOf(commits: readonly LoggedCommit[]): string {
  const format = TASK_LOG_ARGS.at(-1)!.slice('--format='.length)
  const record = format.slice(0, format.indexOf('%H'))
  const field = format.slice(format.indexOf('%H') + 2, format.indexOf('%P'))
  return commits
    .map((one, i) => {
      const parents = Array.from({ length: one.parents ?? 1 }, () => {
        return 'p'.repeat(40)
      }).join(' ')
      const at = one.at ?? '2026-12-12T11:00:00+01:00'
      const head = [String(i).repeat(40), parents, at, one.subject, `${one.body ?? ''}\n`, ''].join(field)
      return `${record}${head}\n\n${one.files.join('\n')}\n`
    })
    .join('')
}
