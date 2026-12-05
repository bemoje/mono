# Synchronous runs

Each function has a twin of its name and `Sync` (`runProgramSync`, `runPkgScriptSync`, ...) that blocks until the child has ended and returns the result. Use it where you cannot `await`. Every example assumes that what it calls is imported from `@bemoje/run`.

## In a config file

A config that must export a plain value, not a promise.

```ts
const commit = runProgramSync('git', ['rev-parse', '--short', 'HEAD']).stdout
export const buildInfo = { commit, builtAt: new Date().toISOString() }
```

## At the top of a script, to fail early

```ts
const { stdout: status } = runProgramSync('git', ['status', '--porcelain'])
if (status !== '') throw new Error('Commit your changes first')
```

## In a function that is called from synchronous code

```ts
function currentBranch(): string {
  return runProgramSync('git', ['branch', '--show-current']).stdout
}
```

## Lines

```ts
const { stdout: tags } = runProgramSync('git', ['tag', '--list', 'v*'], { lines: true })
```

## With input

```ts
const { stdout: formatted } = runNpmBinSync('prettier', ['--parser', 'json'], { input: '{"a":1}' })
```

## Without a throw

```ts
const isRepo = runProgramSync('git', ['rev-parse', '--git-dir'], { reject: false }).exitCode === 0
```

## Shown in the terminal

```ts
runPkgScriptSync('build', [], { stdio: 'inherit' })
```

## Every function has one

```ts
runBashCommandSync('ls "$1" | wc -l', ['src'])
runPwshCommandSync('$PSVersionTable.PSVersion.ToString()')
runNodeCommandSync('console.log(process.versions.v8)')
runFileSync('scripts/check.ts')
runNpmBinSync('tsc', ['--version'], { of: 'typescript' })
```

## In an exit handler

The last moment of a process, where nothing asynchronous runs any more.

```ts
process.on('exit', () => {
  runProgramSync('docker', ['compose', 'down'], { reject: false, stdio: 'ignore' })
})
```

## What it cannot do

It gives no subprocess, so there is nothing to kill, stream, iterate or send a message to, and no `cancelSignal`. A child that times out is ended, but not the processes it started. Everything else stands still while it runs: in a server or a tool with a spinner, use the function without `Sync`.

```ts
import { runPkgScript } from '@bemoje/run'

// Not this, in anything that should stay responsive:
// const { stdout } = runPkgScriptSync('build')
const { stdout } = await runPkgScript('build')
```
