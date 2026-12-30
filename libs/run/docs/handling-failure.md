# Handling failure

A child that exits with a code other than 0, is stopped, or runs out of time makes each function reject with execa's `ExecaError`. Nothing fails silently: a failure that nobody catches ends your process. Every example assumes that what it calls is imported from `@bemoje/run`.

## Let it throw

A build script: when a step fails, the script should stop with the error.

```ts
await runPkgScript('build')
await runPkgScript('test') // not reached when the build fails
```

## Catch it and look

```ts
import { ExecaError } from '@bemoje/run'

try {
  await runNpmBin('tsc', ['--noEmit'], { of: 'typescript' })
} catch (error) {
  if (!(error instanceof ExecaError)) throw error
  console.error(error.shortMessage) // Command failed with exit code 2: ...
  console.error(error.exitCode) // 2
  console.error(error.stdout) // what it printed before it failed
}
```

## An exit code that is an answer, not a failure

`git diff --quiet` exits 1 when there are changes. `grep` exits 1 when nothing matched.

```ts
const { exitCode } = await runProgram('git', ['diff', '--quiet'], { reject: false })
const hasChanges = exitCode === 1
```

## Tell an expected code from a real failure

```ts
const result = await runProgram('git', ['diff', '--quiet'], { reject: false })
if (result.exitCode !== 0 && result.exitCode !== 1) {
  throw new Error(`git diff failed: ${result.stderr}`)
}
```

## Why it failed

One `catch` for a timeout, a cancel, a kill and a plain bad exit.

```ts
import { ExecaError } from '@bemoje/run'

try {
  await runPkgScript('test', [], { timeout: 60_000 })
} catch (error) {
  if (!(error instanceof ExecaError)) throw error
  if (error.timedOut) console.error('The tests took more than a minute')
  else if (error.isCanceled) console.error('The tests were canceled')
  else if (error.isTerminated) console.error(`The tests were ended by ${error.signal}`)
  else console.error(`The tests failed with exit code ${error.exitCode}`)
}
```

## A message for a person

`shortMessage` has no output in it; `message` has everything.

```ts
import { ExecaError } from '@bemoje/run'

try {
  await runPkgScript('deploy')
} catch (error) {
  if (error instanceof ExecaError) {
    console.error(error.shortMessage)
    console.error(error.stderr)
    process.exitCode = 1
  } else {
    throw error
  }
}
```

## The program is not installed

This is thrown by the function itself, before anything starts, as a plain `Error`. It is the same on every system.

```ts
try {
  await runProgram('ffmpeg', ['-version'])
} catch (error) {
  if (error instanceof Error && error.message.includes('not found on the PATH')) {
    console.error('Install ffmpeg first: https://ffmpeg.org')
  } else {
    throw error
  }
}
```

## Try one tool, fall back to another

```ts
async function openInEditor(file: string): Promise<void> {
  for (const editor of ['code', 'cursor', 'notepad']) {
    try {
      await runProgram(editor, [file])
      return
    } catch {
      // The next one
    }
  }
  throw new Error('No editor found')
}
```

## Retry a flaky step

A network call that fails now and then.

```ts
async function runWithRetries(attempts: number): Promise<void> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await runProgram('git', ['fetch', '--tags'], { timeout: 30_000 })
      return
    } catch (error) {
      if (attempt === attempts) throw error
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt))
    }
  }
}
await runWithRetries(3)
```

## Collect the failures of many steps

A check script that should report everything that is wrong, not only the first.

```ts
const steps = ['lint', 'typecheck', 'test']
const results = await Promise.all(steps.map((script) => runPkgScript(script, [], { reject: false })))
const failed = steps.filter((_, index) => results[index].failed)
if (failed.length > 0) throw new Error(`Failed: ${failed.join(', ')}`)
```

## Wrap the failure with what you were doing

```ts
try {
  await runProgram('docker', ['push', 'registry.example.com/shop:latest'])
} catch (error) {
  throw new Error('Publishing the image failed', { cause: error })
}
```

## Shell code that fails in the middle

`runBashCommand` and `runPwshCommand` are strict, so a failing line stops the code and the run rejects. In plain bash the next line would run, and the exit code would be 0.

```ts
await runBashCommand('cd does-not-exist\nrm -rf *') // rejects at the first line; rm never runs
```

## A failure nobody awaits

It ends the process as an unhandled rejection, as it should. If you start a child and do not want that, handle the promise.

```ts
const watcher = runPkgScript('watch')
watcher.catch((error: unknown) => console.error('The watcher stopped:', error))
```
