# Messages with a node child

A node child can exchange values with this process, not only text: objects, dates, maps, sets, typed arrays. Set `ipc: true`; without it a node child has no channel. Every example assumes `import { run } from '@bemoje/run'`.

## Ask and get an answer

A worker that computes one thing.

```ts
const worker = run({ file: 'worker.mjs' }, [], { ipc: true })
await worker.sendMessage({ task: 'resize', width: 200 })
const reply = await worker.getOneMessage()
await worker
```

```js
// worker.mjs
import { getOneMessage, sendMessage } from 'execa'

const { task, width } = await getOneMessage()
await sendMessage({ task, done: true, width })
```

## Give it its input at the start

`ipcInput` is the first message. It can hold what arguments cannot: a `Set`, a `Date`, a `RegExp`.

```ts
await run({ file: 'build.mjs' }, [], {
  ipcInput: { files: new Set(['a.ts', 'b.ts']), since: new Date('2026-01-01'), ignore: /\.test\.ts$/ },
})
```

```js
// build.mjs
import { getOneMessage } from 'execa'

const { files, since, ignore } = await getOneMessage()
```

## Get everything it sent

The result holds every message, in order. No listening needed.

```ts
const { ipcOutput } = await run({ file: 'build.mjs' }, [], { ipc: true })
for (const message of ipcOutput) console.log(message)
```

```js
// build.mjs
import { sendMessage } from 'execa'

await sendMessage({ kind: 'start', at: new Date() })
await sendMessage({ kind: 'stop', at: new Date() })
```

## Progress while it runs

```ts
const job = run({ file: 'jobs/import.mjs' }, [], { ipc: true })
for await (const message of job.getEachMessage()) {
  const { done, total } = message as { done: number; total: number }
  console.log(`${done} of ${total}`)
}
```

## A worker that takes many tasks

Keep one child and send it work, so the start-up cost is paid once.

```ts
const worker = run({ file: 'worker.mjs' }, [], { ipc: true })
for (const file of ['a.png', 'b.png', 'c.png']) {
  await worker.sendMessage({ file })
  console.log(await worker.getOneMessage())
}
await worker.sendMessage({ stop: true })
await worker
```

```js
// worker.mjs
import { getEachMessage, sendMessage } from 'execa'

for await (const message of getEachMessage()) {
  if (message.stop) break
  await sendMessage({ file: message.file, bytes: await compress(message.file) })
}
```

## Wait for one kind of message

A server that says when it is ready, among other messages.

```ts
const server = run({ file: 'server.mjs' }, [], { ipc: true })
server.catch(() => {})
await server.getOneMessage({ filter: (message) => (message as { type?: string }).type === 'ready' })
console.log('The server is up')
```

## Know that a message arrived

`strict` throws when the child is not listening, instead of dropping the message.

```ts
const worker = run({ file: 'worker.mjs' }, [], { ipc: true })
await worker.sendMessage({ task: 'build' }, { strict: true })
```

## Messages as JSON only

When the child is not yours and expects plain JSON.

```ts
await run({ file: 'vendor/tool.mjs' }, [], { ipc: true, serialization: 'json' })
```

## The child uses node's own API

`process.send` and `process.on('message')` work as well.

```js
// worker.mjs
process.on('message', (message) => {
  process.send({ got: message })
})
```

## A message when it failed

The messages sent before a failure are on the error.

```ts
import { ExecaError } from '@bemoje/run'

try {
  await run({ file: 'build.mjs' }, [], { ipc: true })
} catch (error) {
  if (error instanceof ExecaError) console.error('It got as far as', error.ipcOutput.at(-1))
}
```
