/** No `shell` and no `windowsVerbatimArguments`: the command line of code is built by run, which they break. */
export type WithoutCommandLineOptions = { shell?: never; windowsVerbatimArguments?: never }
