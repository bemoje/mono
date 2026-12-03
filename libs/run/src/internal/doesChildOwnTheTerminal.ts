import type { Options } from 'execa'
import type { SyncOptions } from 'execa'

/** Whether the child reads the terminal of this process: its stdin is inherited, so Ctrl+C is its to handle. */
export default function doesChildOwnTheTerminal(options: Options | SyncOptions): boolean {
  const { stdin, stdio } = options
  return stdin === 'inherit' || stdio === 'inherit' || (Array.isArray(stdio) && stdio[0] === 'inherit')
}
