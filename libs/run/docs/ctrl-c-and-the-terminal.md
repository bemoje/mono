# Ctrl+C and the terminal

When the person presses Ctrl+C, the terminal decides who is told. The option `ctrlC` lets you choose, as far as the system allows. Every example assumes that what it calls is imported from `@bemoje/run`.

| `ctrlC`    | Who gets Ctrl+C                                       | The default for a child that                        |
| ---------- | ----------------------------------------------------- | --------------------------------------------------- |
| `'child'`  | the child; this process waits for it to end           | reads the terminal (`stdin: 'inherit'`)             |
| `'both'`   | both; this process ends, and the child's tree with it | only writes to it (`stdout` or `stderr: 'inherit'`) |
| `'parent'` | this process only                                     | does not touch it                                   |

## A tool that has its own Ctrl+C

vitest in watch mode, a REPL, a debugger: Ctrl+C means something inside the tool, and your wrapper must not die first and leave the terminal in a mess.

```ts
await runNpmBin('vitest', [], { stdio: 'inherit' }) // 'child' by default
console.log('vitest has ended')
```

## A wrapper that cleans up after the tool

Because this process survives Ctrl+C until the child has ended, the code after `await` runs.

```ts
import { rm } from 'node:fs/promises'

try {
  await runPkgScript('dev', [], { stdio: 'inherit', reject: false })
} finally {
  await rm('.dev-cache', { recursive: true, force: true })
}
```

## A build that Ctrl+C should end at once

The output goes to the terminal, nobody types. Ctrl+C ends this process and the build with it.

```ts
await runPkgScript('build', [], { stdout: 'inherit', stderr: 'inherit' }) // 'both' by default
```

## Background work that Ctrl+C must not interrupt half way

A child that touches nothing of the terminal does not get Ctrl+C. This process gets it and decides.

```ts
const upload = runFile('scripts/upload.ts') // 'parent' by default
process.once('SIGINT', () => {
  console.log('Finishing the upload first...')
  void upload.finally(() => process.exit(130))
})
await upload
```

## Decide yourself what Ctrl+C does to the children

Handle SIGINT, then end the children the way you want.

```ts
const controller = new AbortController()
process.once('SIGINT', () => {
  console.log('Stopping...')
  controller.abort()
})
await runPkgScript('long-task', [], { cancelSignal: controller.signal, reject: false })
```

## A prompt, then captured output

The child asks a question on the terminal, and you read its answer. It reads the terminal, so Ctrl+C is its own.

```ts
const { stdout: answer } = await runFile('scripts/ask.mjs', [], { stdin: 'inherit', stderr: 'inherit' })
```

## Say it explicitly

When the default is what you want but the reader of your code should see it.

```ts
await runPkgScript('build', [], { stdout: 'inherit', stderr: 'inherit', ctrlC: 'both' })
```

## What cannot be done

It throws with the reason instead of doing something else quietly.

```ts
// On Windows a child that shares the terminal always gets Ctrl+C:
// ctrlC: 'parent' cannot be kept: on Windows a child that inherits a standard stream ... is in the console of this process.
// await runPkgScript('build', [], { stdout: 'inherit', ctrlC: 'parent' })

// A detached child has no terminal, so it never gets it:
// await runFile('server.mjs', [], { detached: true, ctrlC: 'child' })
```

A child whose output you capture can still get Ctrl+C, on every system:

```ts
await runPkgScript('build', [], { ctrlC: 'both' })
```

## Show output without sharing the terminal

On Windows, `'inherit'` makes the child share the terminal, and so get Ctrl+C. To show its output and still keep Ctrl+C to yourself, pipe the output and print it.

```ts
const child = runPkgScript('migrate', [], { stdout: ['inherit', 'pipe'], stderr: ['inherit', 'pipe'] }) // 'parent'
process.once('SIGINT', () => console.log('The migration cannot be interrupted'))
await child
```
