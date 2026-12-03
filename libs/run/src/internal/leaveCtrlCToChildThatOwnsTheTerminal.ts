import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import doesChildOwnTheTerminal from './doesChildOwnTheTerminal'

// It does nothing: what Ctrl+C ends is the child's to decide (vitest in watch mode), not this process
const leaveSigintToChild = () => {}

/**
 * Ctrl+C reaches a child that owns the terminal as well: this process does not end on it before the child does,
 * until the returned function is called. Execa has no such option.
 */
export default function leaveCtrlCToChildThatOwnsTheTerminal(options: Options | SyncOptions): () => void {
  if (!doesChildOwnTheTerminal(options)) {
    return () => {}
  }
  process.on('SIGINT', leaveSigintToChild)
  return () => process.off('SIGINT', leaveSigintToChild)
}
