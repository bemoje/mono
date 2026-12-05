# Windows specifics

What is different on Windows, and what `run` does about it. Every example assumes `import { run } from '@bemoje/run'`.

## No window ever opens

A child of a program without a console (a GUI app, a service, an editor extension) would flash a console window. Every child is started hidden, and so is everything `run` does for itself.

```ts
await run('git', ['fetch']) // nothing flashes, also from an Electron app or a scheduled task
```

## Batch files and npm shims

A `.cmd` or `.bat` file needs no `cmd /c` and no `shell: true` from you. A program is found with the extensions of `PATHEXT`, on the PATH only: not in the current folder, where cmd.exe looks first.

```ts
await run('npm', ['--version']) // npm.cmd
await run({ file: 'tools/build.bat' }, ['release build'])
```

## Skip the shim

A shim of node_modules/.bin runs through cmd.exe, which takes 8,191 characters at most. `{ bin }` starts the script behind it by node.

```ts
const files = Array.from({ length: 400 }, (_, index) => `src/components/feature-${index}/index.ts`)
await run({ bin: 'eslint' }, files) // too long for eslint.cmd, fine for node
```

## A command that is built into cmd.exe

`echo`, `dir`, `copy`, `mklink` and `ver` are not programs, so `run('dir')` says it is not found. Ask cmd for them.

```ts
const { stdout: listing } = await run({ cmd: 'dir /b' })
```

## bash means Git Bash

Not the launcher of WSL that a Windows PATH often finds first. Without Git for Windows, a `{ bash }` target throws a clear error.

```ts
await run({ bash: 'uname -s' }) // MINGW64_NT-...
```

## Something inside WSL

```ts
const { stdout } = await run('wsl', ['--exec', 'uname', '-s']) // Linux
```

## PowerShell 7, not Windows PowerShell

`{ pwsh }` and `.ps1` files need PowerShell 7 (`pwsh`), and say so when it is missing. To use the PowerShell 5 that every Windows has, start it as a program.

```ts
await run('powershell.exe', ['-NoProfile', '-Command', '$PSVersionTable.PSVersion.Major']) // 5
await run({ pwsh: '$PSVersionTable.PSVersion.Major' }) // 7
```

## Ending a tree

`taskkill /T` and every library that walks parent ids miss processes whose parent has exited, which is every program that Git Bash starts. `run` holds the tree in a job object, so they end too.

```ts
await run({ bash: 'sleep 600 & sleep 600 & wait' }, [], { timeout: 1000, reject: false }) // both sleeps are gone
```

## Asking politely does not exist

A process cannot send Ctrl+C or SIGTERM to another on Windows: `kill()` ends the child at once, and it gets no chance to clean up. A node child can be asked through `gracefulCancel`.

```ts
const controller = new AbortController()
const worker = run({ file: 'worker.mjs' }, [], {
  cancelSignal: controller.signal,
  gracefulCancel: true,
  reject: false,
})
controller.abort()
await worker
```

## Ctrl+C reaches whoever shares the console

Not a choice of yours as on Unix. A child with an inherited stream gets it; a hidden child with none does not. `ctrlC` tells you when you ask for something else. See [ctrl-c-and-the-terminal.md](./ctrl-c-and-the-terminal.md).

```ts
await run({ script: 'build' }, [], { stdout: 'inherit' }) // gets Ctrl+C
await run({ script: 'build' }) // does not
```

## Text comes back as UTF-8

cmd and PowerShell write in the code page of the machine by default. For `{ cmd }` and `{ pwsh }` it is set to UTF-8.

```ts
const { stdout } = await run({ cmd: 'echo Smørrebrød' })
```

## A tool that writes UTF-16

```ts
const { stdout } = await run('wsl', ['--list', '--quiet'], { encoding: 'utf16le' })
```

## Paths

Forward slashes work for the program, the file and `cwd`. A path with spaces needs nothing.

```ts
await run('C:/Program Files/Git/cmd/git.exe', ['--version'], { cwd: 'C:/Users/me/my projects/shop' })
```

## Open a file or a URL with its default app

```ts
await run({ pwsh: 'Start-Process $args[0]' }, ['https://example.com'])
await run({ pwsh: 'Start-Process $args[0]' }, ['report.pdf'])
```

## Where PowerShell is locked down

On a machine whose policy forbids PowerShell to compile code, the helper that holds the job objects cannot run. Then a timeout or a cancel ends the child but not what it started; when this process ends, the trees are still ended, by taskkill.
