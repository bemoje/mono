# Windows specifics

What is different on Windows, and what these functions do about it. Every example assumes that what it calls is imported from `@bemoje/run`.

## No console window ever opens

A child of a program without a console (a GUI app, a service, an editor extension) would flash a console window. Every child is started hidden, and so is everything started for its own use. What a child starts shares its hidden console, also when it is `detached` or in the `background`.

```ts
await runProgram('git', ['fetch']) // nothing flashes, also from an Electron app or a scheduled task
```

A GUI program shows its window, in the `background` too. `windowsHide: true` hides it:

```ts
await runProgram('notepad', ['notes.txt'], { background: true })
```

## Batch files and npm shims

A `.cmd` or `.bat` file needs no `cmd /c` and no `shell: true` from you. A program is found with the extensions of `PATHEXT`, on the PATH only: not in the current directory, where cmd.exe looks first.

```ts
await runProgram('npm', ['--version']) // npm.cmd
await runFile('tools/build.bat', ['release build'])
```

## Skip the shim

A shim of node_modules/.bin runs through cmd.exe, which takes 8,191 characters at most. `runNpmBin` starts the script behind it by node.

```ts
const files = Array.from({ length: 400 }, (_, index) => `src/components/feature-${index}/index.ts`)
await runNpmBin('eslint', files) // too long for eslint.cmd, fine for node
```

## A command that is built into cmd.exe

`echo`, `dir`, `copy`, `mklink` and `ver` are not programs, so `runProgram('dir')` says it is not found. Ask cmd for them.

```ts
const { stdout: listing } = await runCmdCommand('dir /b')
```

## bash means Git Bash

Not the launcher of WSL that a Windows PATH often finds first. Without Git for Windows, `runBashCommand` throws a clear error.

```ts
await runBashCommand('uname -s') // MINGW64_NT-...
```

## Something inside WSL

```ts
const { stdout } = await runProgram('wsl', ['--exec', 'uname', '-s']) // Linux
```

## PowerShell 7, not Windows PowerShell

`runPwshCommand` and `.ps1` files need PowerShell 7 (`pwsh`), and say so when it is missing. To use the PowerShell 5 that every Windows has, start it as a program.

```ts
await runProgram('powershell.exe', ['-NoProfile', '-Command', '$PSVersionTable.PSVersion.Major']) // 5
await runPwshCommand('$PSVersionTable.PSVersion.Major') // 7
```

## Ending a tree

`taskkill /T` and every library that walks parent ids miss processes whose parent has exited, which is every program that Git Bash starts. The tree is held in a job object, so they end too.

```ts
await runBashCommand('sleep 600 & sleep 600 & wait', [], { timeout: 1000, reject: false }) // both sleeps are gone
```

## Asking a child to stop

Windows has no SIGTERM. `kill()`, `timeout` and `cancelSignal` send a hidden child a real Ctrl+C, which a node child sees as SIGINT, and `forceKillAfterDelay` ends it if it stays. Ended at once: a child that shares the terminal, cmd.exe and a `.cmd` file, and Git's bash. A node child can also be asked through `gracefulCancel`.

```ts
const controller = new AbortController()
const worker = runFile('worker.mjs', [], {
  cancelSignal: controller.signal,
  gracefulCancel: true,
  reject: false,
})
controller.abort()
await worker
```

## Ctrl+C reaches whoever shares the console

A child with an inherited stream is in the console and gets it. A hidden child with none has a console of its own and does not, unless `ctrlC` asks for it. `ctrlC` throws when you ask for what the console cannot do. See [ctrl-c-and-the-terminal.md](./ctrl-c-and-the-terminal.md).

```ts
await runPkgScript('build', [], { stdout: 'inherit' }) // gets Ctrl+C
await runPkgScript('build') // does not
await runPkgScript('build', [], { ctrlC: 'both' }) // gets Ctrl+C, and its output is still captured
```

## Text comes back as UTF-8

cmd and PowerShell write in the code page of the machine by default. For `runCmdCommand` and `runPwshCommand` it is set to UTF-8.

```ts
const { stdout } = await runCmdCommand('echo Smørrebrød')
```

## A tool that writes UTF-16

```ts
const { stdout } = await runProgram('wsl', ['--list', '--quiet'], { encoding: 'utf16le' })
```

## Paths

Forward slashes work for the program, the file and `cwd`. A path with spaces needs nothing.

```ts
await runProgram('C:/Program Files/Git/cmd/git.exe', ['--version'], { cwd: 'C:/Users/me/my projects/shop' })
```

## Open a file or a URL with its default app

```ts
await runPwshCommand('Start-Process $args[0]', ['https://example.com'])
await runPwshCommand('Start-Process $args[0]', ['report.pdf'])
```

## Where PowerShell is locked down

On a machine whose policy forbids PowerShell to compile code, the helper that holds the job objects cannot run. Then a timeout or a cancel ends the child but not what it started; when this process ends, the trees are still ended, by taskkill.
