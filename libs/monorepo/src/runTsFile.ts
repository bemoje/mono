import { runFile } from '@bemoje/run/runFile'

/** Runs a TypeScript file with node, tsx and the pretty stack trace, and `.env` when there is one, in the root. */
export async function runTsFile(
  filepath: string,
  args: string[] = [],
  options: Parameters<typeof runFile>[2] = {}
) {
  return await runFile(filepath, args, {
    ...options, //
    nodeOptions: [
      '--env-file-if-exists=.env',
      '--import',
      '@bemoje/stacktrace/enable',
      ...(options.nodeOptions ?? []), //
    ],
  })
}
