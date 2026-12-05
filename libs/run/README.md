- [@bemoje/run](#bemojerun)
  - [What it starts](#what-it-starts)
    - [A program](#a-program)
    - [The bin of a package](#the-bin-of-a-package)
    - [A package that is not installed, and a script](#a-package-that-is-not-installed-and-a-script)
    - [A file](#a-file)
    - [Code](#code)
  - [Arguments](#arguments)
  - [Output](#output)
  - [Input](#input)
  - [When it fails](#when-it-fails)
  - [Stopping it](#stopping-it)
  - [Ctrl+C](#ctrlc)
  - [Modes](#modes)
  - [Messages with a node child](#messages-with-a-node-child)
  - [Where it differs from execa](#where-it-differs-from-execa)
  - [Limits](#limits)
  - [Exports](#exports)

---

# @bemoje/run

One function that starts any child process: `run(target, args?, options?)`. It is [execa](https://github.com/sindresorhus/execa) underneath, so the options, the returned subprocess, the result and the error are execa's. What it adds is the target (what to start), arguments that never need escaping, a whole process tree that ends when the child is stopped, and a say in who gets Ctrl+C.

```ts
import { run, runSync } from '@bemoje/run'

const { stdout } = await run('git', ['status', '--short'])
```

## What it starts

| Target                                              | Starts                                               |
| --------------------------------------------------- | ---------------------------------------------------- |
| `'git'`                                             | a program on the PATH, or a path to one              |
| `{ bin, of? }`                                      | the bin of an installed package                      |
| `{ dlx, bin? }`                                     | a package that is not installed, fetched for the run |
| `{ script }`                                        | a script of package.json                             |
| `{ packageManager }`                                | yarn, pnpm or npm itself                             |
| `{ file }`                                          | a script or a program, by its extension or shebang   |
| `{ bash }` `{ sh }` `{ pwsh }` `{ cmd }` `{ node }` | code                                                 |

### A program

```ts
await run('git', ['commit', '-m', 'a message with spaces'])
await run('C:/Program Files/Git/cmd/git.exe', ['--version'])
```

A name is looked for in the folders of the PATH only, never in `cwd` unless the PATH names it; a path is taken from `cwd`. A program that does not exist throws `The program x is not found on the PATH.` before anything starts, on every system.

### The bin of a package

```ts
await run({ bin: 'vitest' }, ['--run', 'src/a.test.ts'])
await run({ bin: 'tsc', of: 'typescript' }, ['--noEmit']) // the bin tsc of the package typescript
```

A bin runs as a [file](#a-file) does: a node script by node itself, with no .cmd shim and no cmd.exe between, so a long list of files fits.

### A package that is not installed, and a script

By the package manager of the repo: yarn, pnpm or npm, found from the `packageManager` field of package.json or the lock file.

```ts
await run({ dlx: 'publint' })
await run({ dlx: '@arethetypeswrong/cli', bin: 'attw' }, ['--pack'])
await run({ script: 'build' }, ['--watch'])
```

### A file

The extension picks what starts it.

```ts
await run({ file: 'scripts/build.mjs' }, ['--prod']) // .js .mjs .cjs: node
await run({ file: 'scripts/build.ts' }, ['--prod']) // .ts .mts .cts: node with tsx, which must be installed
await run({ file: 'scripts/deploy.sh' }, ['staging']) // .sh .bash: bash
await run({ file: 'scripts/setup.ps1' }, ['-Force']) // .ps1: PowerShell 7
await run({ file: 'bin/tool' }, ['a b']) // #!/usr/bin/env node: node, as a .js file
await run({ file: 'scripts/legacy.bat' }, ['a b']) // .cmd .bat .exe: started itself
```

A file of no such extension with a shebang is run by the interpreter it names, with the shebang's arguments, on every system and with no exec bit: by its base name on the PATH (`#!/bin/sh` is `sh`). `node` is this process's node, `bash` and `sh` on Windows Git's. With no shebang a file is started itself: on Windows with an extension of PATHEXT, elsewhere with the exec bit.

A file that does not exist, is no program the system starts (`notes.txt` is never opened by its app), or whose interpreter is not on the PATH throws before anything starts.

### Code

```ts
await run({ bash: 'ls "$1" | wc -l' }, ['my dir']) // args are "$@"
await run({ sh: 'echo "$# args: $@"' }, ['a', 'b c'])
await run({ pwsh: '(Get-ChildItem $args[0]).Count' }, ['my dir']) // args are $args
await run({ cmd: 'dir /b | find /c /v ""' }) // Windows only, takes no args
await run({ node: 'console.log(process.argv.slice(1))' }, ['a b']) // args are process.argv.slice(1)
```

- `bash` and `sh` are strict: a failing line stops the code (`-e`), and for bash a failing part of a pipe does too (`-o pipefail`). Write `set +e` in the code to turn it off. On Windows they are the bash of Git, never the one of WSL.
- `pwsh` is PowerShell 7, not Windows PowerShell 5. It is strict: an error or a failing program stops the code. Its output is UTF-8.
- `cmd` has no strict mode. Its output is UTF-8 when the child does not share the terminal.

## Arguments

Pass each argument as it is. Nothing is escaped by the caller, whatever the target: spaces, quotes, `$HOME`, `%PATH%`, `&|<>^`, `*` and `æøå` arrive as written.

```ts
await run({ bash: 'grep -r "$1" "$2"' }, ['it\'s a "test"', 'my dir'])
```

Never paste a value into the code text. Pass it in `args` and read it there (`"$1"`, `$args[0]`, `process.argv`).

## Output

```ts
// Captured
const { stdout, stderr, exitCode } = await run('git', ['log', '-1'])

// Shown in the terminal as it comes
await run({ bin: 'eslint' }, ['.'], { stdout: 'inherit', stderr: 'inherit' })

// Shown and captured
const shown = await run({ script: 'test' }, [], { stdout: ['inherit', 'pipe'] })

// Line by line while it runs
for await (const line of run({ script: 'dev' })) console.log(line)

// Each line told as it comes, and captured too
await run({ script: 'build' }, [], { onLine: (line, stream) => console.log(stream, line) })

// As an array of lines
const { stdout: files } = await run('git', ['ls-files'], { lines: true })

// stdout and stderr in the order they came
const { all } = await run({ script: 'build' }, [], { all: true })

// To a file
await run({ script: 'build' }, [], { stdout: { file: 'build.log' } })

// Each command printed as it starts and ends
await run('git', ['fetch'], { verbose: 'short' })
```

`onLine` is told the lines of a stream that is piped, before the transforms you give: not of one that is `'inherit'` or `'ignore'`. Neither stream piped, or an encoding of bytes (`'buffer'`, `'hex'`, ...), throws.

## Input

The child reads nothing unless you say so (`stdin` is `'ignore'`).

```ts
await run('git', ['hash-object', '--stdin'], { input: 'hello' })
await run({ file: 'import.mjs' }, [], { inputFile: 'data.json' })

// A child you type to: it reads the terminal, and Ctrl+C is its to handle
await run({ bin: 'vitest' }, [], { stdio: 'inherit' })

// One child into another
await run('git', ['ls-files']).pipe(run('git', ['hash-object', '--stdin'], { stdin: 'pipe' }))
```

## When it fails

A child that exits with another code than 0, is stopped, or times out throws execa's `ExecaError` (`ExecaSyncError` for `runSync`), both exported here. Nothing fails silently.

```ts
import { ExecaError } from '@bemoje/run'

try {
  await run({ bin: 'tsc' }, ['--noEmit'])
} catch (error) {
  if (error instanceof ExecaError) {
    error.exitCode // 2
    error.stderr
    error.shortMessage // without the output
  }
}

// Or no throw, and you look yourself
const { exitCode, failed } = await run('git', ['diff', '--quiet'], { reject: false })
```

`RunResult<Options>` and `RunSyncResult<Options>` are the types of the result for the options given.

## Stopping it

Stopping the child ends every process it started, on every target.

```ts
await run({ script: 'test' }, [], { timeout: 60_000 }) // error.timedOut

const controller = new AbortController()
const tests = run({ script: 'test' }, [], { cancelSignal: controller.signal })
controller.abort() // error.isCanceled; a signal aborted before the start starts nothing

const server = run({ script: 'dev' })
server.kill() // error.isTerminated
```

The child is sent SIGTERM (`killSignal`), which it may answer, and `forceKillAfterDelay` ends it if it stays. What it started is ended once it is gone, also when it answered by exiting. On Windows SIGINT and SIGTERM are a real Ctrl+C, which node tells as SIGINT, to a hidden child that can be asked (see [Limits](#limits)).

When this process ends, the children still running end with it. `killDescendants: false` ends only the child.

## Ctrl+C

`ctrlC` says who gets Ctrl+C from the terminal while the child runs.

| `ctrlC` | Who gets it | The default for a child that |
| --- | --- | --- |
| `'child'` | the child; this process waits for it to end | reads the terminal (`stdin: 'inherit'`) |
| `'both'` | both; this process ends, and the child's tree with it | only writes to it (`stdout` or `stderr: 'inherit'`) |
| `'parent'` | this process only | does not touch it |

```ts
await run({ bin: 'vitest' }, [], { stdio: 'inherit' }) // 'child': vitest decides what Ctrl+C does
await run({ script: 'build' }, [], { stdout: 'inherit', ctrlC: 'both' })
```

A value that cannot be kept throws with the reason: a `detached` child never gets Ctrl+C, and on Windows a child that shares the terminal always does, so `'parent'` is not possible for it. A hidden child that shares nothing has a console of its own on Windows; for `'child'` or `'both'` it is put in the terminal's by a handle of NUL that it inherits after the `stdio` given, so `stdin`, `stdout` and `stderr` go into `stdio`, and `result.stdio` has one more entry.

## Modes

```ts
// Synchronous: no subprocess, no streams, no tree ending; Ctrl+C reaches the child ('both' by default), on Windows
// in the terminal's console, but cmd code there, which keeps its own for UTF-8 unless ctrlC asks for the child
const { stdout: head } = runSync('git', ['rev-parse', 'HEAD'])

// Detached: it outlives this process
const daemon = run({ file: 'server.mjs' }, [], { detached: true, stdio: 'ignore' })
daemon.nodeChildProcess.unref()

// Where and with what
await run({ script: 'build' }, [], { cwd: 'apps/web', env: { NODE_ENV: 'production' } })
```

## Messages with a node child

```ts
// worker.mjs: process.on('message', (message) => process.send({ got: message }))
const worker = run({ file: 'worker.mjs' }, [], { ipc: true })
await worker.sendMessage({ task: 1 })
const reply = await worker.getOneMessage() // { got: { task: 1 } }
```

## On Windows and on Linux

The same call gives the same result on both wherever the systems allow it. This is what each of them does underneath, and where the difference shows.

| Scenario | Windows | Linux |
| --- | --- | --- |
| A program by its name | Found in the PATH's folders with an extension of PATHEXT (`git.exe`, `yarn.cmd`). A `.cmd` or `.bat` is run by cmd.exe, each argument escaped for it. | Found in the PATH's folders by its exec bit. |
| A file with a shebang | Windows knows no shebang: `run` reads it and starts the interpreter. | `run` reads it the same way, so no exec bit is needed. |
| A file with no shebang | Started when its extension is one of PATHEXT, a `.py` or `.vbs` by the program registered for it. | Started when it has the exec bit. |
| `bash`, `sh`, a `.sh` file | Git's bash, which must be installed. `sh` is that bash too, so bash syntax passes. | The system's. `sh` is often dash, where bash syntax fails: use `bash` for the same shell on both. |
| `cmd` code | cmd.exe. | Throws: there is none. |
| Text a child writes | A hidden child has a console of its own with the system's code page. `pwsh` and `cmd` code is set to UTF-8; a `.ps1` or `.cmd` file and old tools write in the code page. | UTF-8, by the locale. |
| A long command line | At most 32,767 characters, 8,191 through cmd.exe. Longer throws before the start. | About 2 MB, 128 KB an argument. Longer fails as a run, with `code: 'E2BIG'`. |
| Stopping a child | A real Ctrl+C to its hidden console, which it sees as SIGINT, then ended after `forceKillAfterDelay`. Some children are ended at once (see [Limits](#limits)). | SIGTERM to it and its process group, then SIGKILL after `forceKillAfterDelay`. |
| The result of a stop | The same as on Linux, but a program that answers Ctrl+C by a code of its own fails with it (git 130, PowerShell 1). | `exitCode` of a child that answered by exiting, else `signal` and `isTerminated`. |
| What its tree holds | Every process it started, by a job object, whatever they do. | Every process that inherited its mark in the environment: not one started with the environment wiped. |
| This process ends | The trees end, also when it is killed by force. | The trees end, but not when it gets SIGKILL. |
| Ctrl+C in the terminal | Reaches every process in the console. A child is in it when it inherits a stream, or for `ctrlC` of `'child'` or `'both'`; else it has a hidden console of its own. | Reaches the terminal's process group. The child is in it, or in a group of its own, as `ctrlC` says. |
| A child ended by that Ctrl+C | Exit code 3221225786. | `signal: 'SIGINT'`. |
| `ctrlC: 'parent'` | Throws for a child that inherits a stream: it is in the console. | Throws only for a child that reads the terminal. |
| `runSync` | The child is in the console and gets Ctrl+C. A `timeout` ends it at once. | The child is in this process's group and gets Ctrl+C. A `timeout` sends SIGTERM. |
| Started from Git Bash | Git Bash turns Ctrl+C off for what it starts, so no child can be asked: each is ended at once. | Nothing differs. |
| A window | None opens: every child is hidden, also where this process has no console. | There is none to open. |

## Where it differs from execa

For an option you did not set:

- `stdin` is `'ignore'`.
- A node child gets `nodeOptions: []`, not the flags of this process, and no IPC channel unless `ipc` is set.
- Ending the child ends its tree. On Windows this is done hidden, by a job object that one hidden PowerShell helper per process holds. It also ends what was started by a process that is gone, as every program of Git's bash is. The first run starts the helper without waiting for it; only the first `bash` or `sh` target (or `.sh` file) of a process waits, about 0.4 s (0.7 s under Git Bash).
- On Linux the tree is found by a variable that the child sees in its environment, `BEMOJE_RUN_TREE_<random>=1`, and what it starts inherits, also what left its process group (a daemon, `setsid`, `detached`).
- On Windows execa ends the child at once. Here SIGINT and SIGTERM ask it first, by the helper, so the result is the one of Linux: `exitCode: 0` for a child that answers by exiting, `isTerminated` with the signal for one that does not.

Everything else is in [execa's docs](https://github.com/sindresorhus/execa/tree/main/docs).

## Limits

- The tests run on Windows and Linux. Nothing was run on macOS yet.
- On Linux a process started without the variable (`env -i`, `sudo`) is not ended with the tree, and nothing is when this process gets SIGKILL.
- On macOS, which has no `/proc`, only execa ends the tree, by the child's process group: a child that shares the terminal (`ctrlC` of `'child'` or `'both'`) is ended without its tree, and a process that left the group is not ended; while it holds the output the run does not settle.
- A `.ps1` or `.sh` file runs as it is: not strict, and on Windows a `.ps1` file's output is not UTF-8.
- Where Windows does not allow the helper (PowerShell in Constrained Language Mode), a tree is ended only when this process ends.
- When `maxBuffer` ends a child that answers by exiting with a code, its tree is not ended.
- On Windows a child is ended, not asked, where Ctrl+C would reach this process too (it shares the terminal, also for a `ctrlC` of `'child'` or `'both'`), would not reach it (`detached`, an msys program such as Git's bash, which takes it from its terminal only, or under Git Bash, which turns it off), or would leave a batch running (cmd.exe, a `.cmd` file, `shell`); also while the helper is not ready, and always by `runSync`. A program that answers Ctrl+C by an exit code (git 130, PowerShell 1) fails with it, not with the signal. `gracefulCancel` asks a node child on every system.
- Not covered: a pseudo-terminal, and running as administrator.

## Exports

<!-- EXPORTS_START -->

- [**ExecaError**](./src/ExecaError.ts): execa's error of a run that failed: what `run` rejects with, or resolves with for `reject: false`.
- [**ExecaSyncError**](./src/ExecaSyncError.ts): execa's error of a synchronous run that failed: what `runSync` throws, or returns for `reject: false`.
- [**PACKAGE_MANAGER_LOCKFILES**](./src/PACKAGE_MANAGER_LOCKFILES.ts): The lock file that each package manager writes in the root of a repo.
- [**findPackageManagerOfFolder**](./src/findPackageManagerOfFolder.ts): The package manager of the repo that a folder is in, as the repo says it: from the folder up, the first folder whose package.json has a `packageManager` field that names one (`"yarn@4.19.0"`), or that has the lock file of one. npm, which comes with node, where nothing says.
- [**run**](./src/run.ts): Starts a target with execa: the options (and `ctrlC`), the subprocess, the result and the error are execa's. Where it differs from execa, for an option the caller did not set: - `stdin` is `'ignore'` unless `stdin`, `stdio`, `input` or `inputFile` is given. - A node child gets `nodeOptions: []`, not this process's, and no IPC channel unless `ipc`, `ipcInput` or `gracefulCancel` asks for one. - Ending the child ends every process it started (`killDescendants`), also when this process ends and what the child left running after it exited. On Windows hidden, by a job object, which also holds what was started by a process that is gone (msys, launchers), by a helper, a Windows PowerShell that the first run starts; only Git's bash or sh waits for it, at most 2 s, once. Where `/proc` is there (Linux), by a variable of its own in the child's environment, which also what leaves its process group inherits. Elsewhere (macOS) only by execa's `killDescendants`, which needs a process group of its own: only the child for a `ctrlC` of `'child'` or `'both'`. - On Windows SIGINT and SIGTERM ask a hidden child of its own console by a real Ctrl+C, as a signal does elsewhere, where it can be asked (`startChildAskingItToEndByCtrlCOnWindows`); execa ends it at once. - A `cancelSignal` aborted already starts nothing: it settles as a canceled run (execa would start, then end it).
- [**runSync**](./src/runSync.ts): Starts a target with `execaSync`, as `run` does with execa, where execa's synchronous methods have the option. The child is not ended with its tree, and Ctrl+C reaches it: it is in the process group of this process, on Windows in its console (`'both'` by default, `'parent'` is an error). Except cmd code on Windows, which keeps a console of its own, where its output is UTF-8, unless `ctrlC` asks for the child.

<!-- EXPORTS_END -->
