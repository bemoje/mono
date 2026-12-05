/**
 * How a program that the repo starts is started, by which function of `@bemoje/run` (`runRepoProgram`). `args` are
 * given before those of each run.
 *
 * - `program`: a program, by its name on the PATH or a path (`runProgram`): `command`, by default the name it is
 *   declared by.
 * - `bin`: the bin of an installed package (`runNpmBin`), named as it is declared, of the package `package`, by default
 *   of that name.
 * - `package`: a package that is not installed, fetched for the run (`runDlx`): its bin named as it is declared, of the
 *   package `package` (a version may follow), by default of that name.
 * - `ts`: a TypeScript file, a path from the repo root, run with tsx (`runFile`).
 */
export type RepoProgram =
  | { readonly run: 'program'; readonly command?: string; readonly args?: readonly string[] }
  | { readonly run: 'bin'; readonly package?: string; readonly args?: readonly string[] }
  | { readonly run: 'package'; readonly package?: string; readonly args?: readonly string[] }
  | { readonly run: 'ts'; readonly file: string; readonly args?: readonly string[] }
