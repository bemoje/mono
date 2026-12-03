# Synchronous runs

`runSync` blocks until the child has ended and returns the result, with the same targets as `run`. Use it where you cannot `await`. Every example assumes `import { runSync } from '@bemoje/run'`.

## In a config file

A config that must export a plain value, not a promise.

```ts
const commit = runSync('git', ['rev-parse', '--short', 'HEAD']).stdout
export const buildInfo = { commit, builtAt: new Date().toISOString() }
```

## At the top of a script, to fail early

```ts
const { stdout: status } = runSync('git', ['status', '--porcelain'])
if (status !== '') throw new Error('Commit your changes first')
```

## In a function that is called from synchronous code

```ts
function currentBranch(): string {
  return runSync('git', ['branch', '--show-current']).stdout
}
```

## Lines

```ts
const { stdout: tags } = runSync('git', ['tag', '--list', 'v*'], { lines: true })
```

## With input

```ts
const { stdout: formatted } = runSync({ bin: 'prettier' }, ['--parser', 'json'], { input: '{"a":1}' })
```

## Without a throw

```ts
const isRepo = runSync('git', ['rev-parse', '--git-dir'], { reject: false }).exitCode === 0
```

## Shown in the terminal

```ts
runSync({ script: 'build' }, [], { stdio: 'inherit' })
```

## Every target works

```ts
runSync({ bash: 'ls "$1" | wc -l' }, ['src'])
runSync({ pwsh: '$PSVersionTable.PSVersion.ToString()' })
runSync({ node: 'console.log(process.versions.v8)' })
runSync({ file: 'scripts/check.ts' })
runSync({ bin: 'tsc', of: 'typescript' }, ['--version'])
```

## In an exit handler

The last moment of a process, where nothing asynchronous runs any more.

```ts
process.on('exit', () => {
  runSync('docker', ['compose', 'down'], { reject: false, stdio: 'ignore' })
})
```

## What it cannot do

It gives no subprocess, so there is nothing to kill, stream, iterate or send a message to, and no `cancelSignal`. A child that times out is ended, but not the processes it started. Everything else stands still while it runs: in a server or a tool with a spinner, use `run`.

```ts
import { run } from '@bemoje/run'

// Not this, in anything that should stay responsive:
// const { stdout } = runSync({ script: 'build' })
const { stdout } = await run({ script: 'build' })
```
