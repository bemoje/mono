import type { RunContext } from '@bemoje/cli/RunContext'

/**
 * Prints a report: its JSON (`toJson`, the data as it is by default), indented by two spaces, when `isJson`, else its
 * text. Both go to stdout, in one piece.
 */
export function printReport<Data>(
  logger: Pick<RunContext['logger'], 'log'>,
  report: {
    data: Data
    isJson?: boolean
    toText: (data: Data) => string
    toJson?: (data: Data) => unknown
  }
): void {
  const { data, isJson, toText, toJson = asItIs } = report
  logger.log(isJson ? JSON.stringify(toJson(data), null, 2) : toText(data))
}

function asItIs(data: unknown): unknown {
  return data
}
