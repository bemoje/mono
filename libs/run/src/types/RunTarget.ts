/**
 * What `run` and `runSync` start.
 *
 * - a string: a program, by its name on the PATH or a path, as execa takes it.
 * - `node`: a JavaScript file, by execa's `node` option.
 * - `ts`: a TypeScript file, by node with tsx loaded: the tsx installed where it runs or in a folder above.
 * - `bin`: the bin of an installed package (`of`, by default the package named as the bin). A node script is run by
 *   node, a native executable is started itself. Unlike execa's `preferLocal`, which starts the .cmd shim through
 *   cmd.exe on Windows with its command line of 8,191 characters at most, no shim and no shell is between.
 * - `dlx`: a package that is not installed, fetched for the run by the package manager of the repo (`bin`: which of
 *   its bins, by default the one named as the package).
 * - `script`: a script of the package.json where it runs, by the package manager of the repo.
 * - `shell`: a command line, run by the shell of the system, or by the one the `shell` option names. It takes no `args`.
 */
export type RunTarget =
  | string
  | { node: string }
  | { ts: string }
  | { bin: string; of?: string }
  | { dlx: string; bin?: string }
  | { script: string }
  | { shell: string }
