import type { Options } from 'execa'
import type { RunProgramOptions } from '../types/RunProgramOptions'

const STREAMS = [
  { name: 'stdout', fd: 1 },
  { name: 'stderr', fd: 2 },
] as const
const ENCODINGS_IN_BYTES = new Set(['buffer', 'hex', 'base64', 'base64url', 'latin1', 'ascii'])

/**
 * The options with a transform first on stdout and on stderr, where it is piped, that tells `onLine` each line without
 * its line break and passes it on as it is. It is put where the caller set the stream: `stdout`, `stderr` or `stdio`.
 *
 * @throws {Error} For an encoding in which execa gives a transform bytes, or when neither stream is piped.
 */
export default function tellEachLineOfPipedOutputToOnLine(
  options: Options,
  onLine: RunProgramOptions['onLine']
): Options {
  if (!onLine) {
    return options
  }
  if (options.encoding !== undefined && ENCODINGS_IN_BYTES.has(options.encoding)) {
    throw new Error(
      `onLine cannot be told lines with encoding: '${options.encoding}': execa gives bytes, not lines.`
    )
  }
  const { stdio } = options
  const stdioList: unknown[] | undefined =
    stdio === undefined ? undefined : Array.isArray(stdio) ? [...stdio] : [stdio, stdio, stdio]
  const told: Record<string, unknown> = {}
  for (const { name, fd } of STREAMS) {
    const value: unknown = options[name] ?? stdioList?.[fd] ?? 'pipe'
    const values: unknown[] = Array.isArray(value) ? value : [value]
    if (values.length === 1 && isHandedToTheChildAsItIs(values[0])) {
      continue
    }
    const transform = {
      *transform(line: string) {
        onLine(line.replace(/\r?\n$/, ''), name)
        yield line
      },
      preserveNewlines: true,
    }
    if (options[name] === undefined && stdioList) {
      stdioList[fd] = [transform, ...values]
      told.stdio = stdioList
    } else {
      told[name] = [transform, ...values]
    }
  }
  if (Object.keys(told).length === 0) {
    throw new Error('onLine is never told a line: neither stdout nor stderr is piped.')
  }
  return { ...options, ...told } as Options
}

/** Whether execa gives the child the value itself, not a pipe: no transform can see what is written there. */
function isHandedToTheChildAsItIs(value: unknown): boolean {
  return (
    value === 'inherit' ||
    value === 'ignore' ||
    typeof value === 'number' ||
    ([process.stdin, process.stdout, process.stderr] as unknown[]).includes(value)
  )
}
