import { defineTask } from '@bemoje/tasks/defineTask'
import { fixDashChars } from './fixDashChars'
import { fixEmptyFiles } from './fixEmptyFiles'
import { fixIndexTs } from './fixIndexTs'
import { fixMissingDependencies } from './fixMissingDependencies'
import { fixWorkspaceImports } from './fixWorkspaceImports'
import { install } from './install'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runScriptForTask } from '../lib/runForTask'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * `yarn eslint-check:no-cache --quiet`: lints the files that a change affects, the changed files and every file that
 * imports one (ESLint lints with types, so a file's result depends on what it imports). Errors only: a warning does
 * not fail. With fix, `yarn eslint-fix:no-cache`: it fixes what it can, and fails when an error is left. Without
 * ESLint's own cache, which skips a file whose own content is as it was, also when the file is named: the record of
 * the run decides what is linted.
 */
export const eslint = defineTask({
  name: 'eslint',
  description:
    'Lint with ESLint, errors only (yarn eslint-check --quiet), the changed files and what imports them; with --fix, fix what it can (yarn eslint-fix).',
  // TODO: this is no good way to define CLI args/opts
  inputFiles: ({ root }) => repoGlobsOf(root).eslint.files,
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).eslint.config),
  fixable: {
    outputFiles: ({ root }) => repoGlobsOf(root).eslint.files,
    after: [install, fixEmptyFiles, fixDashChars, fixIndexTs, fixWorkspaceImports, fixMissingDependencies],
  },
  granularity: 'related',
  isSafeToKill: true,
  timeoutMs: 15 * 60_000,
  run: (context) =>
    runScriptForTask(
      context.isFix ? ['eslint-fix:no-cache'] : ['eslint-check:no-cache', '--quiet'],
      context,
      context.isEverything ? undefined : context.files
    ),
})
