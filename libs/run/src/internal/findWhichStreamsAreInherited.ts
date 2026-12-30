import type { Options } from 'execa'
import type { SyncOptions } from 'execa'

const NAMES = ['stdin', 'stdout', 'stderr'] as const

/**
 * Which streams of this process the child gets as its own (`'inherit'`, a file descriptor, `process.stdout`). A list
 * of more than one value is piped by execa.
 */
export function findWhichStreamsAreInherited(options: Options | SyncOptions): {
  /** Its stdin. */
  input: boolean
  /** Its stdout or stderr. */
  output: boolean
  /** An entry of stdio from fd 3 on. */
  other: boolean
} {
  const stdio: readonly unknown[] = Array.isArray(options.stdio) ? options.stdio : []
  const [input, ...output] = NAMES.map((name, fd) => {
    return isInherited(options[name] ?? (Array.isArray(options.stdio) ? stdio[fd] : options.stdio))
  })
  return { input, output: output.includes(true), other: stdio.slice(3).some(isInherited) }
}

function isInherited(value: unknown): boolean {
  const single: unknown = Array.isArray(value) && value.length === 1 ? value[0] : value
  return (
    single === 'inherit' ||
    typeof single === 'number' ||
    ([process.stdin, process.stdout, process.stderr] as unknown[]).includes(single)
  )
}
