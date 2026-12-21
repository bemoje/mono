/**
 * Prints a report: its JSON (`toJson`, the data as it is by default), indented by two spaces, when `opts.json`, else
 * its text. Both go to stdout, in one piece.
 */
export function printReport<Data>(
  { opts, logger }: { opts: { json?: boolean }; logger: Pick<Console, 'log'> },
  data: Data,
  toText: (data: Data) => string,
  toJson: (data: Data) => unknown = (data) => {
    return data
  }
): void {
  logger.log(opts.json ? JSON.stringify(toJson(data), null, 2) : toText(data))
}
