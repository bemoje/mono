/** No `shell` and no `windowsVerbatimArguments`: the command line of code is built by run, which they break. */
export type WithoutCommandLineOptions = {
  /** @deprecated Not taken: run builds the command line, which a shell would break. */
  shell?: never
  /** @deprecated Not taken: run builds the command line, which this would break. */
  windowsVerbatimArguments?: never
}
