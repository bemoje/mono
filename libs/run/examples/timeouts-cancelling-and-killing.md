# Timeouts, cancelling and killing

Stopping a child ends every process it started, on every target. Every example assumes `import { run } from '@bemoje/run'`.

## A time limit

A step in CI that sometimes hangs.

```ts
await run({ script: 'test' }, [], { timeout: 10 * 60_000 })
```

## A time limit without a failure

A probe: you only want to know whether it answered in time.

```ts
const { timedOut } = await run('ping', ['-n', '1', 'example.com'], { timeout: 2000, reject: false })
```

## Cancel from outside

A server starts a job per request, and the client goes away.

```ts
const controller = new AbortController()
const job = run({ file: 'jobs/render.ts' }, ['report-42'], { cancelSignal: controller.signal })
// later, when the client disconnects:
controller.abort()
```

## One signal for many children

Stop everything that belongs to one task with one call.

```ts
const controller = new AbortController()
const options = { cancelSignal: controller.signal, reject: false } as const
const all = Promise.all([run({ script: 'build:lib' }, [], options), run({ script: 'build:app' }, [], options)])
process.once('SIGINT', () => controller.abort())
await all
```

## Stop the others when one fails

Three checks in parallel: once one fails, the rest are wasted time.

```ts
const controller = new AbortController()
const check = async (script: string) => {
  try {
    await run({ script }, [], { cancelSignal: controller.signal })
  } catch (error) {
    controller.abort()
    throw error
  }
}
await Promise.all([check('lint'), check('typecheck'), check('test')])
```

## A deadline as a signal

`AbortSignal.timeout` gives a cancel instead of a timeout, which is handy when the same signal goes to `fetch` too.

```ts
const signal = AbortSignal.timeout(30_000)
await run({ script: 'e2e' }, [], { cancelSignal: signal })
```

## The user's cancel or a deadline, whichever comes first

```ts
const user = new AbortController()
const signal = AbortSignal.any([user.signal, AbortSignal.timeout(60_000)])
await run({ script: 'e2e' }, [], { cancelSignal: signal })
```

## Kill it yourself

A dev server you started and no longer need.

```ts
const server = run({ script: 'dev' })
server.catch(() => {}) // being killed is expected
// later:
server.kill()
```

## Kill it with a reason

The reason is in the error that the awaiter gets.

```ts
import { ExecaError } from '@bemoje/run'

const child = run({ script: 'import' })
setTimeout(() => child.kill(new Error('The disk is full')), 5000)
try {
  await child
} catch (error) {
  if (error instanceof ExecaError) console.error(error.originalMessage) // The disk is full
}
```

## Ask a node child to stop, and let it clean up

A node child can be told by an `AbortSignal` and not by a signal: with `gracefulCancel` it gets the cancel and ends by itself, the same on every system.

```ts
const controller = new AbortController()
const worker = run({ file: 'worker.mjs' }, [], { cancelSignal: controller.signal, gracefulCancel: true })
controller.abort() // the worker finishes what it is doing, then exits
```

```js
// worker.mjs
import { getCancelSignal } from 'execa'

const cancelSignal = await getCancelSignal()
cancelSignal.addEventListener('abort', async () => {
  await saveProgress()
  process.exit(0)
})
```

## Ask first, then force

`kill()` asks: SIGTERM, on Windows a real Ctrl+C, which a node child sees as SIGINT. The child is ended after five seconds if it is still there. Change the wait:

```ts
const child = run({ script: 'dev' }, [], { forceKillAfterDelay: 1000 })
child.catch(() => {})
child.kill()
```

## End only the child, not what it started

The child starts a daemon that must stay.

```ts
await run({ file: 'scripts/start-database.sh' }, [], { timeout: 30_000, killDescendants: false })
```

## Leave children running when this process ends

By default they end with it. `cleanup: false` lets them go on.

```ts
const warmup = run({ script: 'warm-cache' }, [], { cleanup: false, stdio: 'ignore' })
warmup.catch(() => {})
```

## A whole pipeline of shell with a time limit

Every program the shell started ends too, on Windows as well.

```ts
await run({ bash: 'find . -name "*.log" | xargs gzip' }, [], { timeout: 60_000 })
```
