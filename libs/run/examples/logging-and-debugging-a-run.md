# Logging and debugging a run

Seeing what was started, how long it took and why it failed. Every example assumes `import { run } from '@bemoje/run'`.

## Print each command as it starts and ends

A build script whose log should show what it did.

```ts
await run({ script: 'build' }, [], { verbose: 'short' })
// [20:02:45.079] [0] $ yarn run build
// [20:02:47.113] [0] √ (done in 2034ms)
```

## Print the commands and their output

```ts
await run({ script: 'build' }, [], { verbose: 'full' })
```

## Turn it on from outside, without changing the code

Set `NODE_DEBUG=execa` in the environment of your script, and every run is logged.

```ts
await run({ script: 'build' }) // logged when NODE_DEBUG=execa
```

## How long it took

```ts
const { durationMs } = await run({ script: 'test' })
console.log(`The tests took ${Math.round(durationMs / 1000)} s`)
```

## What exactly was started

For a target, the command is what it resolved to: the node script of a bin, the package manager of a script.

```ts
const { command } = await run({ bin: 'prettier' }, ['--version'])
console.log(command)
```

## A command line to paste into a terminal

`escapedCommand` is quoted for reading and pasting.

```ts
import { ExecaError } from '@bemoje/run'

try {
  await run('git', ['commit', '-m', 'a message with spaces'])
} catch (error) {
  if (error instanceof ExecaError) console.error(`Try it yourself: ${error.escapedCommand}`)
}
```

## Your own log lines

A function gets every line and returns what to print, or nothing.

```ts
await run({ script: 'build' }, [], {
  verbose: (line: string, { type }: { type: string }) => (type === 'duration' ? line : undefined),
})
```

## Log to your own logger

```ts
const log: string[] = []
await run({ script: 'build' }, [], {
  verbose: (line: string) => {
    log.push(line)
    return undefined
  },
})
```

## Time every step of a script

```ts
const timed = async (script: string) => {
  const { durationMs } = await run({ script }, [], { stdout: 'inherit', stderr: 'inherit' })
  console.log(`${script}: ${(durationMs / 1000).toFixed(1)} s`)
}
await timed('build')
await timed('test')
```

## Everything about a failure

```ts
import { ExecaError } from '@bemoje/run'

try {
  await run({ script: 'deploy' })
} catch (error) {
  if (!(error instanceof ExecaError)) throw error
  console.error({
    command: error.command,
    cwd: error.cwd,
    exitCode: error.exitCode,
    signal: error.signal,
    timedOut: error.timedOut,
    isCanceled: error.isCanceled,
    durationMs: error.durationMs,
    stderr: error.stderr,
  })
}
```

## A dry run

A flag of your script that prints what would run.

```ts
const isDryRun = process.argv.includes('--dry-run')
const step = async (target: Parameters<typeof run>[0], args: string[] = []) => {
  if (isDryRun) console.log('would run', target, args)
  else await run(target, args, { stdout: 'inherit', stderr: 'inherit' })
}
await step({ script: 'build' })
await step('git', ['push', '--tags'])
```

## The error of a PowerShell target

The command of a `{ pwsh }` target is encoded, so the first line of the error is not readable. What PowerShell said is in `stderr`.

```ts
import { ExecaError } from '@bemoje/run'

try {
  await run({ pwsh: 'Get-Item ./missing' })
} catch (error) {
  if (error instanceof ExecaError) console.error(error.stderr)
}
```
