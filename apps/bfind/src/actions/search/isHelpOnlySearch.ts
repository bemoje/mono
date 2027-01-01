/** Whether a search only prints the help: nothing is on its command line, and the prompt is not asked for. */
export function isHelpOnlySearch({
  argv,
  opts,
}: {
  argv: readonly string[]
  opts: { interactive?: unknown }
}): boolean {
  return !argv.length && !opts.interactive
}
