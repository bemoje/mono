import type { Options } from 'execa'
import type { SyncOptions } from 'execa'

const NAMES = ['stdin', 'stdout', 'stderr'] as const

/**
 * Which standard streams of this process the child gets as its own (`'inherit'`, a file descriptor, `process.stdout`):
 * its `input` (stdin) or its `output` (stdout or stderr). A list of more than one value is piped by execa.
 */
export default function findWhichStandardStreamsAreInherited(options: Options | SyncOptions): {
  input: boolean
  output: boolean
} {
  const [input, ...output] = NAMES.map((name, fd) => {
    const value: unknown = options[name] ?? (Array.isArray(options.stdio) ? options.stdio[fd] : options.stdio)
    const single: unknown = Array.isArray(value) && value.length === 1 ? value[0] : value
    return (
      single === 'inherit' ||
      typeof single === 'number' ||
      ([process.stdin, process.stdout, process.stderr] as unknown[]).includes(single)
    )
  })
  return { input, output: output.includes(true) }
}
