/**
 * What `run` and `runSync` start. `args` reach it as they are: nothing is escaped by the caller.
 *
 * - a string: a program, by its name on the PATH or a path.
 * - `file`: a script or an executable, by its extension: `.js .mjs .cjs` by node, `.ts .mts .cts` by node with tsx,
 *   `.sh .bash` by bash, `.ps1` by PowerShell 7 (`-File`); anything else is started itself.
 * - `bin`: the bin of an installed package (`of`: its package, by default the one named as the bin). A node script is
 *   run by node: no .cmd shim and no cmd.exe, whose command line holds 8,191 characters at most.
 * - `dlx`: a package that is not installed, by the package manager of the repo (`bin`: which of its bins).
 * - `script`: a script of the package.json, by the package manager of the repo.
 * - `packageManager`: yarn, pnpm or npm itself, `args` its own; by corepack where corepack started this process.
 * - `bash`, `sh`: code, strict (`-e`, and `-o pipefail` for bash); `args` are `"$@"`. On Windows the bash of Git.
 * - `pwsh`: PowerShell 7 code, strict (errors and failing programs stop it), output in UTF-8; `args` are `$args`.
 * - `cmd`: cmd.exe code, Windows only; it has no strict mode, and takes no `args`.
 * - `node`: JavaScript code; `args` are `process.argv.slice(1)`.
 */
export type RunTarget =
  | string
  | { file: string }
  | { bin: string; of?: string }
  | { dlx: string; bin?: string }
  | { script: string }
  | { packageManager: 'yarn' | 'pnpm' | 'npm' }
  | { bash: string }
  | { sh: string }
  | { pwsh: string }
  | { cmd: string }
  | { node: string }
