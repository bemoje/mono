- [@bemoje/run](#bemojerun)
  - [What it starts](#what-it-starts)
    - [A program](#a-program)
    - [The bin of a package](#the-bin-of-a-package)
    - [A package that is not installed, a script, a package manager](#a-package-that-is-not-installed-a-script-a-package-manager)
    - [A file](#a-file)
    - [Code](#code)
  - [Options](#options)
  - [Arguments](#arguments)
  - [Output](#output)
  - [Input](#input)
  - [When it fails](#when-it-fails)
  - [Stopping it](#stopping-it)
  - [Ctrl+C](#ctrlc)
  - [Modes](#modes)
  - [Messages with a node child](#messages-with-a-node-child)
  - [On Windows and on Linux](#on-windows-and-on-linux)
  - [Where it differs from execa](#where-it-differs-from-execa)
  - [Limits](#limits)
  - [Exports](#exports)

---

# @bemoje/run

One function for each kind of thing a child process starts: a program, a file, the bin of a package, a script, a package manager, or code. It is [execa](https://github.com/sindresorhus/execa) underneath, so the options, the returned subprocess, the result and the error are execa's. What it adds is arguments that never need escaping, options that are right for what is started, a whole process tree that ends when the child is stopped, and a say in who gets Ctrl+C.

```ts
import { runProgram } from '@bemoje/run'

const { stdout } = await runProgram('git', ['status', '--short'])
```

## What it starts

Each function has a synchronous twin, its name and `Sync` (`runProgramSync`).

| Function                                                          | First parameters                     | Starts                                                             |
| ----------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------ |
| `runProgram`                                                      | `program, args?`                     | a program on the PATH, or a path to one                            |
| `runNpmBin`                                                       | `bin, args?` (`options.of`)          | the bin of an installed package                                    |
| `runDlx`                                                          | `packageSpec, args?` (`options.bin`) | a package that is not installed, fetched for the run               |
| `runPkgScript`                                                    | `script, args?`                      | a script of package.json                                           |
| `runNpm` `runYarn` `runPnpm`                                      | `args?`                              | the package manager itself                                         |
| `runFile`                                                         | `file, args?`                        | a script or a program, by its extension or shebang                 |
| `runBashCommand` `runShCommand` `runPwshCommand` `runNodeCommand` | `code, args?`                        | code                                                               |
| `runCmdCommand`                                                   | `code`                               | cmd.exe code, which takes no args                                  |
| `runSelf`                                                         | `args?`                              | the program of this process again: its node, node flags and script |

### A program

```ts
await runProgram('git', ['commit', '-m', 'a message with spaces'])
await runProgram('C:/Program Files/Git/cmd/git.exe', ['--version'])
```

A name is looked for in the folders of the PATH only, never in `cwd` unless the PATH names it; a path is taken from `cwd`. A program that does not exist throws `The program x is not found on the PATH.` before anything starts, on every system.

### The bin of a package

```ts
await runNpmBin('vitest', ['--run', 'src/a.test.ts'])
await runNpmBin('tsc', ['--noEmit'], { of: 'typescript' }) // the bin tsc of the package typescript
```

A bin runs as a [file](#a-file) does: a node script by node itself, with no .cmd shim and no cmd.exe between, so a long list of files fits.

### A package that is not installed, a script, a package manager

By the package manager of the repo: yarn, pnpm or npm, found from the `packageManager` field of package.json or the lock file.

```ts
await runDlx('publint')
await runDlx('@arethetypeswrong/cli', ['--pack'], { bin: 'attw' })
await runPkgScript('build', ['--watch'])
await runYarn(['install', '--immutable'])
```

### A file

The extension picks what starts it.

```ts
await runFile('scripts/build.mjs', ['--prod']) // .js .mjs .cjs: node
await runFile('scripts/build.ts', ['--prod']) // .ts .mts .cts: node with tsx, which must be installed
await runFile('scripts/deploy.sh', ['staging']) // .sh .bash: bash
await runFile('scripts/setup.ps1', ['-Force']) // .ps1: PowerShell 7
await runFile('bin/tool', ['a b']) // #!/usr/bin/env node: node, as a .js file
await runFile('scripts/legacy.bat', ['a b']) // .cmd .bat .exe: started itself
```

A file of no such extension with a shebang is run by the interpreter it names, with the shebang's arguments, on every system and with no exec bit: by its base name on the PATH (`#!/bin/sh` is `sh`). `node` is this process's node, `bash` and `sh` on Windows Git's. With no shebang a file is started itself: on Windows with an extension of PATHEXT, elsewhere with the exec bit.

A file that does not exist, is no program the system starts (`notes.txt` is never opened by its app), or whose interpreter is not on the PATH throws before anything starts.

### Code

```ts
await runBashCommand('ls "$1" | wc -l', ['my dir']) // args are "$@"
await runShCommand('echo "$# args: $@"', ['a', 'b c'])
await runPwshCommand('(Get-ChildItem $args[0]).Count', ['my dir']) // args are $args
await runCmdCommand('dir /b | find /c /v ""') // Windows only, takes no args
await runNodeCommand('console.log(process.argv.slice(1))', ['a b']) // args are process.argv.slice(1)
```

- bash and sh are strict: a failing line stops the code (`-e`), and for bash a failing part of a pipe does too (`-o pipefail`). Write `set +e` in the code to turn it off. On Windows they are the bash of Git, never the one of WSL.
- pwsh is PowerShell 7, not Windows PowerShell 5. It is strict: an error or a failing program stops the code. Its output is UTF-8.
- cmd has no strict mode. Its output is UTF-8 when the child does not share the terminal.

## Options

The options are execa's, and `ctrlC`, `onLine` and `background` (below). Each function takes only those that are right for what it starts: `node` only `runProgram`, as the others decide how their target starts; no `shell` or `windowsVerbatimArguments` for code, whose command line is built here; no `nodePath` or `nodeOptions` where no node is started by execa (bash, sh, pwsh, cmd, a script, dlx, a package manager); no IPC option where no channel reaches the child (cmd, a script, dlx, a package manager); no `nodePath` for `runSelf`, whose node is this process's; no `onLine` or `background` synchronously; and `ctrlC: 'parent'` synchronously only for cmd. Any other is a compile error, and an editor strikes it out where it lists the options:

```ts
// @ts-expect-error Type 'true' is not assignable to type 'undefined'.
await runBashCommand('ls', [], { shell: true })
```

The type of each is its function's name and `Options` (`RunBashCommandOptions`, `RunBashCommandSyncOptions`), so that a function that wraps one can type its own.

## Arguments

Pass each argument as it is. Nothing is escaped by the caller, whatever the function: spaces, quotes, `$HOME`, `%PATH%`, `&|<>^`, `*` and `æøå` arrive as written.

```ts
await runBashCommand('grep -r "$1" "$2"', ['it\'s a "test"', 'my dir'])
```

Never paste a value into the code text. Pass it in `args` and read it there (`"$1"`, `$args[0]`, `process.argv`).

## Output

```ts
// Captured
const { stdout, stderr, exitCode } = await runProgram('git', ['log', '-1'])

// Shown in the terminal as it comes
await runNpmBin('eslint', ['.'], { stdout: 'inherit', stderr: 'inherit' })

// Shown and captured
const shown = await runPkgScript('test', [], { stdout: ['inherit', 'pipe'] })

// Line by line while it runs
for await (const line of runPkgScript('dev')) console.log(line)

// Each line told as it comes, and captured too
await runPkgScript('build', [], { onLine: (line, stream) => console.log(stream, line) })

// As an array of lines
const { stdout: files } = await runProgram('git', ['ls-files'], { lines: true })

// stdout and stderr in the order they came
const { all } = await runPkgScript('build', [], { all: true })

// To a file
await runPkgScript('build', [], { stdout: { file: 'build.log' } })

// Each command printed as it starts and ends
await runProgram('git', ['fetch'], { verbose: 'short' })
```

`onLine` is told the lines of a stream that is piped, before the transforms you give: not of one that is `'inherit'` or `'ignore'`. Neither stream piped, or an encoding of bytes (`'buffer'`, `'hex'`, ...), throws.

## Input

The child reads nothing unless you say so (`stdin` is `'ignore'`).

```ts
await runProgram('git', ['hash-object', '--stdin'], { input: 'hello' })
await runFile('import.mjs', [], { inputFile: 'data.json' })

// A child you type to: it reads the terminal, and Ctrl+C is its to handle
await runNpmBin('vitest', [], { stdio: 'inherit' })

// One child into another
await runProgram('git', ['ls-files']).pipe(runProgram('git', ['hash-object', '--stdin'], { stdin: 'pipe' }))
```

## When it fails

A child that exits with another code than 0, is stopped, or times out throws execa's `ExecaError` (`ExecaSyncError` for a synchronous run), both exported here. Nothing fails silently.

```ts
import { ExecaError } from '@bemoje/run'

try {
  await runNpmBin('tsc', ['--noEmit'])
} catch (error) {
  if (error instanceof ExecaError) {
    error.exitCode // 2
    error.stderr
    error.shortMessage // without the output
  }
}

// Or no throw, and you look yourself
const { exitCode, failed } = await runProgram('git', ['diff', '--quiet'], { reject: false })
```

`RunResult<Options>` and `RunSyncResult<Options>` are the types of the result for the options given, of every function.

## Stopping it

Stopping the child ends every process it started, whatever the function.

```ts
await runPkgScript('test', [], { timeout: 60_000 }) // error.timedOut

const controller = new AbortController()
const tests = runPkgScript('test', [], { cancelSignal: controller.signal })
controller.abort() // error.isCanceled; a signal aborted before the start starts nothing

const server = runPkgScript('dev')
server.kill() // error.isTerminated
```

The child is sent SIGTERM (`killSignal`), which it may answer, and `forceKillAfterDelay` ends it if it stays. What it started is ended once it is gone, also when it answered by exiting. On Windows SIGINT and SIGTERM are a real Ctrl+C, which node tells as SIGINT, to a hidden child that can be asked (see [Limits](#limits)).

When this process ends, the children still running end with it, and what they started:

- `detached: true`: the child lives on, with what it started.
- `killDescendants: false`: only the child ends.
- `cleanup: false`: both live on, but not on Windows, where node ends every child that is not `detached`.

On Windows a daemon (a `detached` process) that a child which is not `detached` started ends with this process too, once the job object holds it: also with `cleanup: false`, and when the run of the child has settled. `killDescendants: false` lets it live.

`background: true` starts a child that goes on when this process ends, and that this process does not wait for. Its output goes nowhere unless given: a `{ file }` is written by the child itself. A piped stream, `onLine` or an IPC channel is an error, as each would keep this process waiting:

```ts
const log = { file: 'build.log' }
runSelf(['build'], { background: true, stdout: log, stderr: log })
```

## Ctrl+C

`ctrlC` says who gets Ctrl+C from the terminal while the child runs.

| `ctrlC`    | Who gets it                                           | The default for a child that                        |
| ---------- | ----------------------------------------------------- | --------------------------------------------------- |
| `'child'`  | the child; this process waits for it to end           | reads the terminal (`stdin: 'inherit'`)             |
| `'both'`   | both; this process ends, and the child's tree with it | only writes to it (`stdout` or `stderr: 'inherit'`) |
| `'parent'` | this process only                                     | does not touch it                                   |

```ts
await runNpmBin('vitest', [], { stdio: 'inherit' }) // 'child': vitest decides what Ctrl+C does
await runPkgScript('build', [], { stdout: 'inherit', ctrlC: 'both' })
```

A value that cannot be kept throws with the reason: a `detached` child never gets Ctrl+C, and on Windows a child that shares the terminal always does, so `'parent'` is not possible for it. A hidden child that shares nothing has a console of its own on Windows; for `'child'` or `'both'` it is put in the terminal's by a handle of NUL that it inherits after the `stdio` given, so `stdin`, `stdout` and `stderr` go into `stdio`, and `result.stdio` has one more entry.

## Modes

```ts
// Synchronous: no subprocess, no streams, no tree ending; Ctrl+C reaches the child ('both' by default), on Windows
// in the terminal's console, but cmd code there, which keeps its own for UTF-8 unless ctrlC asks for the child
const { stdout: head } = runProgramSync('git', ['rev-parse', 'HEAD'])

// Detached: it outlives this process
const daemon = runFile('server.mjs', [], { detached: true, stdio: 'ignore' })
daemon.nodeChildProcess.unref()

// Where and with what
await runPkgScript('build', [], { cwd: 'apps/web', env: { NODE_ENV: 'production' } })
```

## Messages with a node child

```ts
// worker.mjs: process.on('message', (message) => process.send({ got: message }))
const worker = runFile('worker.mjs', [], { ipc: true })
await worker.sendMessage({ task: 1 })
const reply = await worker.getOneMessage() // { got: { task: 1 } }
```

## On Windows and on Linux

The same call gives the same result on both wherever the systems allow it. This is what each of them does underneath, and where the difference shows.

| Scenario                                       | Windows                                                                                                                                                               | Linux                                                                                                     |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| A program by its name                          | Found in the PATH's folders with an extension of PATHEXT (`git.exe`, `yarn.cmd`). A `.cmd` or `.bat` is run by cmd.exe, each argument escaped for it.                 | Found in the PATH's folders by its exec bit.                                                              |
| A file with a shebang                          | Windows knows no shebang: `runFile` reads it and starts the interpreter.                                                                                              | `runFile` reads it the same way, so no exec bit is needed.                                                |
| A file with no shebang                         | Started when its extension is one of PATHEXT, a `.py` or `.vbs` by the program registered for it.                                                                     | Started when it has the exec bit.                                                                         |
| `runBashCommand`, `runShCommand`, a `.sh` file | Git's bash, which must be installed. sh is that bash too, so bash syntax passes.                                                                                      | The system's. sh is often dash, where bash syntax fails: use `runBashCommand` for the same shell on both. |
| `runCmdCommand`                                | cmd.exe.                                                                                                                                                              | Throws: there is none.                                                                                    |
| Text a child writes                            | A hidden child has a console of its own with the system's code page. pwsh and cmd code is set to UTF-8; a `.ps1` or `.cmd` file and old tools write in the code page. | UTF-8, by the locale.                                                                                     |
| A long command line                            | At most 32,767 characters, 8,191 through cmd.exe. Longer throws before the start.                                                                                     | About 2 MB, 128 KB an argument. Longer fails as a run, with `code: 'E2BIG'`.                              |
| Stopping a child                               | A real Ctrl+C to its hidden console, which it sees as SIGINT, then ended after `forceKillAfterDelay`. Some children are ended at once (see [Limits](#limits)).        | SIGTERM to it and its process group, then SIGKILL after `forceKillAfterDelay`.                            |
| The result of a stop                           | The same as on Linux, but a program that answers Ctrl+C by a code of its own fails with it (git 130, PowerShell 1).                                                   | `exitCode` of a child that answered by exiting, else `signal` and `isTerminated`.                         |
| What its tree holds                            | Every process it started, by a job object, whatever they do.                                                                                                          | Every process that inherited its mark in the environment: not one started with the environment wiped.     |
| This process ends                              | The trees end, also when it is killed by force once the helper is ready.                                                                                              | The trees end, but not when it gets SIGKILL.                                                              |
| Ctrl+C in the terminal                         | Reaches every process in the console. A child is in it when it inherits a stream, or for `ctrlC` of `'child'` or `'both'`; else it has a hidden console of its own.   | Reaches the terminal's process group. The child is in it, or in a group of its own, as `ctrlC` says.      |
| A child ended by that Ctrl+C                   | Exit code 3221225786.                                                                                                                                                 | `signal: 'SIGINT'`.                                                                                       |
| `ctrlC: 'parent'`                              | Throws for a child that inherits a stream: it is in the console.                                                                                                      | Throws only for a child that reads the terminal.                                                          |
| A synchronous run                              | The child is in the console and gets Ctrl+C. A `timeout` ends it at once.                                                                                             | The child is in this process's group and gets Ctrl+C. A `timeout` sends SIGTERM.                          |
| An IPC channel through bash or sh              | Not handed on by Git's bash: a node child of the code gets none.                                                                                                      | Handed on: a node child of the code gets it.                                                              |
| Started from Git Bash                          | Git Bash turns Ctrl+C off for what it starts, so no child can be asked: each is ended at once.                                                                        | Nothing differs.                                                                                          |
| A window                                       | Only a GUI program's. Any other child has a hidden console, also where this process has none, which what it starts shares, or is in this one's ([Limits](#limits)).   | There is none to open.                                                                                    |

## Where it differs from execa

For an option you did not set:

- `stdin` is `'ignore'`.
- On Windows a GUI program shows its window: `windowsHide`, which would hide it too, is `false` for it.
- A node child gets `nodeOptions: []`, not the flags of this process, and no IPC channel unless `ipc` is set.
- Ending the child ends its tree. On Windows this is done hidden, by a job object that one hidden PowerShell helper per process holds. It also ends what was started by a process that is gone, as every program of Git's bash is. The first run starts the helper without waiting for it; only the first bash or sh code (or `.sh` file) of a process waits.
- On Linux the tree is found by a variable that the child sees in its environment, and what it starts inherits, also what left its process group (a daemon, `setsid`, `detached`).
- On Windows execa ends the child at once. Here SIGINT and SIGTERM ask it first, by the helper, so the result is the one of Linux: `exitCode: 0` for a child that answers by exiting, `isTerminated` with the signal for one that does not.

Everything else is in [execa's docs](https://github.com/sindresorhus/execa/tree/main/docs).

## Limits

- The tests run on Windows and Linux. Nothing was run on macOS yet.
- On Linux a process started without the variable (`env -i`, `sudo`) is not ended with the tree, and nothing is when this process gets SIGKILL.
- On macOS, which has no `/proc`, only execa ends the tree, by the child's process group: a child that shares the terminal (`ctrlC` of `'child'` or `'both'`) is ended without its tree, and a process that left the group is not ended; while it holds the output the run does not settle.
- A `.ps1` or `.sh` file runs as it is: not strict, and on Windows a `.ps1` file's output is not UTF-8.
- Where Windows does not allow the helper (PowerShell in Constrained Language Mode), a tree is ended only when this process ends.
- When `maxBuffer` ends a child that answers by exiting with a code, its tree is not ended.
- On Windows a child is ended, not asked, where Ctrl+C would reach this process too (it shares the terminal, also for a `ctrlC` of `'child'` or `'both'`), would not reach it (`detached`, an msys program such as Git's bash, which takes it from its terminal only, or under Git Bash, which turns it off), or would leave a batch running (cmd.exe, a `.cmd` file, `shell`); also while the helper is not ready, and always by a synchronous run. A program that answers Ctrl+C by an exit code (git 130, PowerShell 1) fails with it, not with the signal. `gracefulCancel` asks a node child on every system.
- On Windows a `detached` child, also of `background`, that is no GUI program is started by a node process (about 20 MB) that gives it a hidden console and lives as long as it: `pid` is of that node, and ending it ends the child. Node has no other way to give it both a hidden console and a life after this process. Without it, so that a console program the child starts opens a window: a `detached` child with an IPC channel, or started by a process whose `process.execPath` is not `node.exe` (Electron, a single executable).
- Not covered: a pseudo-terminal, and running as administrator.

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**ExecaError**](./src/ExecaError.ts): execa's error of a run that failed: what a function of run rejects with, or resolves with for `reject: false`.
- [**ExecaSyncError**](./src/ExecaSyncError.ts): execa's error of a synchronous run that failed: what a `...Sync` function throws, or returns for `reject: false`.
- [**PACKAGE_MANAGER_LOCKFILES**](./src/PACKAGE_MANAGER_LOCKFILES.ts): The lock file that each package manager writes in the root of a repo.
- [**findPackageManagerOfFolder**](./src/findPackageManagerOfFolder.ts): The package manager of the repo that a folder is in, as the repo says it: from the folder up, the first folder whose package.json has a `packageManager` field that names one (`"yarn@4.19.0"`), or that has the lock file of one. npm, which comes with node, where nothing says.
- [**runBashCommand**](./src/runBashCommand.ts): Starts bash code, strict (`-e`, `-o pipefail`), with `args` as `"$@"`, as `runProgram` starts a program. On Windows the bash of Git.
- [**runBashCommandSync**](./src/runBashCommandSync.ts): Starts what `runBashCommand` starts, with `execaSync`, as `runProgramSync` does.
- [**runCmdCommand**](./src/runCmdCommand.ts): Starts cmd.exe code, on Windows, as `runProgram` starts a program. It has no strict mode, and takes no args: put them in the code, or run a .cmd file by `runFile`. Its output is UTF-8 where it does not share the terminal.
- [**runCmdCommandSync**](./src/runCmdCommandSync.ts): Starts what `runCmdCommand` starts, with `execaSync`, as `runProgramSync` does.
- [**runDlx**](./src/runDlx.ts): Fetches a package that is not installed and starts its bin (`bin`: by default the one named as the package, without its scope), by the package manager of the repo of cwd, as `runProgram` starts a program.
- [**runDlxSync**](./src/runDlxSync.ts): Starts what `runDlx` starts, with `execaSync`, as `runProgramSync` does.
- [**runFile**](./src/runFile.ts): Starts a file by its extension, as `runProgram` starts a program: `.js .mjs .cjs` by node, `.ts .mts .cts` by node with tsx, `.sh .bash` by bash, `.ps1` by PowerShell 7 (`-File`). A file of no such extension by the interpreter its shebang names, on every system; with no shebang it is started itself (`.exe`, `.cmd`). A relative path is taken from cwd.
- [**runFileSync**](./src/runFileSync.ts): Starts what `runFile` starts, with `execaSync`, as `runProgramSync` does.
- [**runNodeCommand**](./src/runNodeCommand.ts): Starts JavaScript code by the node of this process, with `args` as `process.argv.slice(1)`, as `runProgram` starts a program.
- [**runNodeCommandSync**](./src/runNodeCommandSync.ts): Starts what `runNodeCommand` starts, with `execaSync`, as `runProgramSync` does.
- [**runNpm**](./src/runNpm.ts): Starts npm itself with its own `args`, as `runProgram` starts a program.
- [**runNpmBin**](./src/runNpmBin.ts): Starts the bin of a package installed from cwd up (`of`: its package, by default the one named as the bin), as `runFile` starts a file: a node script by node, with no .cmd shim and no cmd.exe, whose command line holds 8,191 characters at most.
- [**runNpmBinSync**](./src/runNpmBinSync.ts): Starts what `runNpmBin` starts, with `execaSync`, as `runProgramSync` does.
- [**runNpmSync**](./src/runNpmSync.ts): Starts what `runNpm` starts, with `execaSync`, as `runProgramSync` does.
- [**runPkgScript**](./src/runPkgScript.ts): Starts a script of the package.json, with `args` as its own, by the package manager of the repo of cwd (yarn, pnpm or npm, by the `packageManager` field or the lock file), as `runProgram` starts a program.
- [**runPkgScriptSync**](./src/runPkgScriptSync.ts): Starts what `runPkgScript` starts, with `execaSync`, as `runProgramSync` does.
- [**runPnpm**](./src/runPnpm.ts): Starts pnpm itself with its own `args`, as `runProgram` starts a program: by corepack where corepack started this process, the version the `packageManager` field of the repo pins.
- [**runPnpmSync**](./src/runPnpmSync.ts): Starts what `runPnpm` starts, with `execaSync`, as `runProgramSync` does.
- [**runProgram**](./src/runProgram.ts): Starts a program, by its name on the PATH or a path, with execa: the options (and `ctrlC`), the subprocess, the result and the error are execa's. Every function of run starts its target so. Where it differs from execa, for an option the caller did not set: - `stdin` is `'ignore'` unless `stdin`, `stdio`, `input` or `inputFile` is given. - A node child gets `nodeOptions: []`, not this process's, and no IPC channel unless `ipc`, `ipcInput` or `gracefulCancel` asks for one. - Ending the child ends every process it started (`killDescendants`), also when this process ends and what the child left running after it exited. On Windows hidden, by a job object, which also holds what was started by a process that is gone (msys, launchers), by a helper, a Windows PowerShell that the first run starts; only Git's bash or sh waits for it, at most 2 s, once. Where `/proc` is there (Linux), by a variable of its own in the child's environment, which also what leaves its process group inherits. Elsewhere (macOS) only by execa's `killDescendants`, which needs a process group of its own: only the child for a `ctrlC` of `'child'` or `'both'`. - On Windows SIGINT and SIGTERM ask a hidden child of its own console by a real Ctrl+C, as a signal does elsewhere, where it can be asked (`startChildAskingItToEndByCtrlCOnWindows`); execa ends it at once. - On Windows a GUI program is not hidden: `windowsHide` is `false` for it. - A `cancelSignal` aborted already starts nothing: it settles as a canceled run (execa would start, then end it).
- [**runProgramSync**](./src/runProgramSync.ts): Starts a program with `execaSync`, as `runProgram` does with execa, where execa's synchronous methods have the option. Every synchronous function of run starts its target so. The child is not ended with its tree, and Ctrl+C reaches it: it is in the process group of this process, on Windows in its console (`'both'` by default). Except cmd code on Windows, which keeps a console of its own, where its output is UTF-8, unless `ctrlC` asks for the child.
- [**runPwshCommand**](./src/runPwshCommand.ts): Starts PowerShell 7 code, strict (errors and failing programs stop it), output in UTF-8, with `args` as `$args`, as `runProgram` starts a program.
- [**runPwshCommandSync**](./src/runPwshCommandSync.ts): Starts what `runPwshCommand` starts, with `execaSync`, as `runProgramSync` does.
- [**runSelf**](./src/runSelf.ts): Starts the program of this process again, with `args`, as `runProgram` starts a program: the same node, with its flags (`process.execArgv`, such as the loader of tsx), and the same script (`process.argv[1]`). As node's `fork`, but with no IPC channel unless `ipc`. For a CLI that runs one of its commands as a child: with `detached: true` one that goes on when this process ends.
- [**runSelfSync**](./src/runSelfSync.ts): Starts what `runSelf` starts, with `execaSync`, as `runProgramSync` does.
- [**runShCommand**](./src/runShCommand.ts): Starts sh code, strict (`-e`), with `args` as `"$@"`, as `runProgram` starts a program. On Windows the sh of Git.
- [**runShCommandSync**](./src/runShCommandSync.ts): Starts what `runShCommand` starts, with `execaSync`, as `runProgramSync` does.
- [**runYarn**](./src/runYarn.ts): Starts yarn itself with its own `args`, as `runProgram` starts a program: by corepack where corepack started this process, the version the `packageManager` field of the repo pins.
- [**runYarnSync**](./src/runYarnSync.ts): Starts what `runYarn` starts, with `execaSync`, as `runProgramSync` does.

Types:

- [**RunBashCommandOptions**](./src/types/RunBashCommandOptions.ts): The options of `runBashCommand`: those of `runNodeCommand`, but `nodePath` and `nodeOptions`.
- [**RunBashCommandSyncOptions**](./src/types/RunBashCommandSyncOptions.ts): The options of `runBashCommandSync`: those of `runNodeCommandSync`, but `nodePath` and `nodeOptions`.
- [**RunCmdCommandOptions**](./src/types/RunCmdCommandOptions.ts): The options of `runCmdCommand`: those of `runBashCommand`, but the options of an IPC channel.
- [**RunCmdCommandSyncOptions**](./src/types/RunCmdCommandSyncOptions.ts): The options of `runCmdCommandSync`: those of `runBashCommandSync`, and `ctrlC: 'parent'`: cmd code keeps a console of its own unless `ctrlC` asks for the child.
- [**RunDlxOptions**](./src/types/RunDlxOptions.ts): The options of `runDlx`: those of `runPkgScript`, and `bin`, which bin of the package (by default the one named as the package, without its scope).
- [**RunDlxSyncOptions**](./src/types/RunDlxSyncOptions.ts): The options of `runDlxSync`: those of `runPkgScriptSync`, and `bin`, as `runDlx` takes it.
- [**RunFileOptions**](./src/types/RunFileOptions.ts): The options of `runFile`: those of `runProgram`, but `node`, which is run's to set by the file.
- [**RunFileSyncOptions**](./src/types/RunFileSyncOptions.ts): The options of `runFileSync`: those of `runProgramSync`, but `node`, which is run's to set by the file.
- [**RunNodeCommandOptions**](./src/types/RunNodeCommandOptions.ts): The options of `runNodeCommand`: those of `runFile`, but `shell` and `windowsVerbatimArguments`.
- [**RunNodeCommandSyncOptions**](./src/types/RunNodeCommandSyncOptions.ts): The options of `runNodeCommandSync`: those of `runFileSync`, but `shell` and `windowsVerbatimArguments`.
- [**RunNpmBinOptions**](./src/types/RunNpmBinOptions.ts): The options of `runNpmBin`: those of `runFile`, and `of`, the package of the bin (by default the one named as it).
- [**RunNpmBinSyncOptions**](./src/types/RunNpmBinSyncOptions.ts): The options of `runNpmBinSync`: those of `runFileSync`, and `of`, as `runNpmBin` takes it.
- [**RunPackageManagerOptions**](./src/types/RunPackageManagerOptions.ts): The options of `runNpm`, `runYarn` and `runPnpm`: those of `runPkgScript`.
- [**RunPackageManagerSyncOptions**](./src/types/RunPackageManagerSyncOptions.ts): The options of `runNpmSync`, `runYarnSync` and `runPnpmSync`: those of `runPkgScriptSync`.
- [**RunPkgScriptOptions**](./src/types/RunPkgScriptOptions.ts): The options of `runPkgScript`: those of `runFile`, but `nodePath`, `nodeOptions` and the options of an IPC channel.
- [**RunPkgScriptSyncOptions**](./src/types/RunPkgScriptSyncOptions.ts): The options of `runPkgScriptSync`: those of `runFileSync`, but `nodePath` and `nodeOptions`.
- [**RunProgramOptions**](./src/types/RunProgramOptions.ts): The options of `runProgram`: execa's, and who gets Ctrl+C of the terminal while the child runs: - `'child'`: the child; this process does not end on it until the child has ended. - `'both'`: both; when this process ends on it, the child's tree is ended. - `'parent'`: this process only. By default `'child'` for a child that reads the terminal (stdin inherited), `'both'` for one that only writes to it, `'parent'` for one that does not touch it. A value that cannot be kept with the other options or on the system is an error. `onLine` is told each line the child writes to stdout or stderr, without its line break, as it comes, before the transforms given; the result is as without it. A stream that is not piped (`'inherit'`, `'ignore'`, a file descriptor) is not told. Neither stdout nor stderr piped, or an encoding in which execa gives bytes (`'buffer'`, `'hex'`, `'base64'`, `'base64url'`, `'latin1'`, `'ascii'`), is an error. `background` starts a child that goes on when this process ends, and that this process does not wait for: it is `detached`, unref'd, not ended with this process (`killDescendants: false`), and its failure does not reject unless `reject` says so. Its stdout and stderr go nowhere unless given: a `{ file }` is opened here and given to the child, which writes it itself. On Windows its `pid` is of a node that holds it in a hidden console, and ends with it; not for a GUI program, which has none. A piped stream, `onLine` or an IPC channel is an error: each keeps this process waiting. When this process ends, the child ends, and what it started. `detached`: neither does. `killDescendants: false`: only the child does. `cleanup: false`: neither does, but on Windows both do, also a daemon that the child started, once the job object holds it: `killDescendants: false` lets that daemon live. `windowsHide` is by default `true`, but `false` for a GUI program, whose own window it would hide too.
- [**RunProgramSyncOptions**](./src/types/RunProgramSyncOptions.ts): The options of `runProgramSync`: execa's synchronous options, and `ctrlC` as `runProgram` takes it, except `'parent'`: a synchronous child is in the process group of this process (on Windows in its console). No `onLine`: no line can be told before the child has ended. No `background`: it waits for the child.
- [**RunPwshCommandOptions**](./src/types/RunPwshCommandOptions.ts): The options of `runPwshCommand`: those of `runBashCommand`.
- [**RunPwshCommandSyncOptions**](./src/types/RunPwshCommandSyncOptions.ts): The options of `runPwshCommandSync`: those of `runBashCommandSync`.
- [**RunResult**](./src/types/RunResult.ts): What `await runProgram(program, args, options)` gives for options of this type, as every function of run does.
- [**RunSelfOptions**](./src/types/RunSelfOptions.ts): The options of `runSelf`: those of `runNodeCommand`, but `nodePath`: the node is that of this process.
- [**RunSelfSyncOptions**](./src/types/RunSelfSyncOptions.ts): The options of `runSelfSync`: those of `runNodeCommandSync`, but `nodePath`: the node is that of this process.
- [**RunShCommandOptions**](./src/types/RunShCommandOptions.ts): The options of `runShCommand`: those of `runBashCommand`.
- [**RunShCommandSyncOptions**](./src/types/RunShCommandSyncOptions.ts): The options of `runShCommandSync`: those of `runBashCommandSync`.
- [**RunSyncResult**](./src/types/RunSyncResult.ts): What `runProgramSync(program, args, options)` returns for options of this type, as every function of run does.

<!-- EXPORTS_END -->
