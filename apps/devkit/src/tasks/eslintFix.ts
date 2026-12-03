import { defineTask } from '@bemoje/tasks/defineTask'
import { fixMissingDependencies } from './fixMissingDependencies'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runScriptForTask } from '../lib/runForTask'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * `yarn eslint-fix:no-cache`: lints and fixes the files that a change affects, the changed files and every file that
 * imports one (ESLint lints with types, so a file's result depends on what it imports). It fails when an error is left
 * that it could not fix. Without ESLint's own cache, which skips a file whose own content is as it was: the record of
 * the run decides what is linted.
 */
export const eslintFix = defineTask({
  name: 'eslint-fix',
  description: 'Lint with ESLint and fix what it can (yarn eslint-fix), the changed files and what imports them.',
  dependsOn: [fixMissingDependencies],
  inputFiles: ({ root }) => repoGlobsOf(root).eslint.files,
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).eslint.config),
  outputFiles: ({ root }) => repoGlobsOf(root).eslint.files,
  granularity: 'related',
  timeoutMs: 15 * 60_000,
  run: (context) =>
    runScriptForTask(['eslint-fix:no-cache'], context, context.isEverything ? undefined : context.files),
})
