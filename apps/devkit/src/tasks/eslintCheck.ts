import { defineTask } from '@bemoje/tasks/defineTask'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runScriptForTask } from '../lib/runForTask'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * `yarn eslint-check:no-cache --quiet`: lints the files that a change affects, the changed files and every file that
 * imports one (ESLint lints with types, so a file's result depends on what it imports). Errors only: a warning does
 * not fail. Without ESLint's own cache, which skips a file whose own content is as it was, also when the file is named:
 * the record of the run decides what is linted.
 */
export const eslintCheck = defineTask({
  name: 'eslint-check',
  description:
    'Lint with ESLint, errors only (yarn eslint-check --quiet), the changed files and what imports them.',
  inputFiles: ({ root }) => repoGlobsOf(root).eslint.files,
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).eslint.config),
  granularity: 'related',
  isSafeToKill: true,
  timeoutMs: 15 * 60_000,
  run: (context) =>
    runScriptForTask(
      ['eslint-check:no-cache', '--quiet'],
      context,
      context.isEverything ? undefined : context.files
    ),
})
