import type { RunResult } from '@bemoje/run/RunResult'
import repo from '../../../../../repo.config.ts'
import { runFile } from '@bemoje/run/runFile'

/** Runs a TypeScript file with node, tsx and the pretty stack trace, and `.env` when there is one, in the root. */
export async function runTsFile(
  filepath: string,
  args: readonly string[] = [],
  options: Parameters<typeof runFile>[2] = {}
): Promise<RunResult> {
  return await runFile(filepath, args, {
    ...options, //
    nodeOptions: [
      `--env-file-if-exists=${repo.root.env}`,
      '--import',
      '@bemoje/stacktrace/enable',
      ...(options.nodeOptions ?? []), //
    ],
  })
}
