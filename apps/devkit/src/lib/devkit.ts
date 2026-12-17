import type { runFile } from '@bemoje/run/runFile'
import { ts } from './ts'

/** Runs devkit itself (`dk`) in a child process, in the root. */
export async function devkit(args: string[] = [], options: Parameters<typeof runFile>[2] = {}) {
  return await ts('apps/devkit/src/main.ts', args, options)
}
