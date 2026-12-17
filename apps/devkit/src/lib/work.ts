import type { runFile } from '@bemoje/run/runFile'
import { ts } from './ts'

/** Runs the work app (`yarn work`) in a child process, in the root. */
export async function work(args: string[] = [], options: Parameters<typeof runFile>[2] = {}) {
  return await ts('apps/work/src/main.ts', args, options)
}
