import type { Readable } from 'stream'

/**
 * By default, prompts uses process.stdin for receiving input and process.stdout for writing output.
 * If you need to use different streams, for instance process.stderr, you can set these with the stdin and stdout properties.
 */
export type TStdin = Readable | undefined
