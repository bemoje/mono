# Daemons and detached children

Children that run beside this process, or go on after it. Every example assumes `import { run } from '@bemoje/run'`.

## A helper that lives as long as this process

A local database or a mock server for the tests. It ends when this process ends, however that happens.

```ts
const database = run('docker', ['run', '--rm', '-p', '5432:5432', 'postgres:17'])
database.catch(() => {}) // it is ended on purpose
await run({ script: 'test:integration' })
database.kill()
```

## Wait until it is ready

Read its output until the line that says so. Read the stream with `readline`: a `for await` over the subprocess itself waits for the child to end, also after `break`.

```ts
import readline from 'node:readline'

const server = run({ script: 'dev' })
server.catch(() => {})
for await (const line of readline.createInterface({ input: server.stdout })) {
  if (line.includes('ready on http://localhost:3000')) break
}
// the server is up
```

## Wait until it is ready, with a limit

```ts
import readline from 'node:readline'

async function startServer() {
  const server = run({ script: 'dev' })
  server.catch(() => {})
  const isReady = (async () => {
    for await (const line of readline.createInterface({ input: server.stdout })) {
      if (line.includes('ready')) return true
    }
    return false
  })()
  const timedOut = new Promise<false>((resolve) => setTimeout(() => resolve(false), 30_000))
  if (!(await Promise.race([isReady, timedOut]))) {
    server.kill()
    throw new Error('The server did not get ready in 30 seconds')
  }
  return server
}
```

## A process that outlives this one

A deploy script starts a service and exits. `detached` takes the child out of what ends with this process, and `unref` lets this process exit without waiting for it.

```ts
const service = run({ file: 'service.mjs' }, [], { detached: true, stdio: 'ignore' })
service.nodeChildProcess.unref()
console.log(`Started as process ${service.pid}`)
```

## A detached process with a log

Its output must go somewhere that outlives this process: a file, not a pipe to here.

```ts
const log = { file: 'service.log', append: true }
const service = run({ file: 'service.mjs' }, [], { detached: true, stdin: 'ignore', stdout: log, stderr: log })
service.nodeChildProcess.unref()
```

## Start it and remember it

Write the id down so that a later run of the script can stop it.

```ts
import { writeFile } from 'node:fs/promises'

const service = run('redis-server', ['--port', '6380'], { detached: true, stdio: 'ignore' })
service.nodeChildProcess.unref()
await writeFile('.redis.pid', String(service.pid))
```

## Stop it later, from another run

```ts
import { readFile, rm } from 'node:fs/promises'

const pid = Number(await readFile('.redis.pid', 'utf8'))
try {
  process.kill(pid)
} catch {
  // It was gone already
}
await rm('.redis.pid')
```

## Several helpers, all ended together

```ts
const controller = new AbortController()
const options = { cancelSignal: controller.signal, reject: false } as const
const helpers = [run({ script: 'dev:api' }, [], options), run({ script: 'dev:web' }, [], options)]
try {
  await run({ script: 'e2e' }, [], { stdout: 'inherit', stderr: 'inherit' })
} finally {
  controller.abort()
  await Promise.all(helpers)
}
```

## A child that stays when this process ends, but is not detached

`cleanup: false` only switches off the ending on exit. Use it for a short task that should finish even if the script is closed.

```ts
const upload = run({ file: 'scripts/upload-report.ts' }, [], { cleanup: false, stdio: 'ignore' })
upload.catch(() => {})
```

## What ends with this process

| Child            | When this process ends                 |
| ---------------- | -------------------------------------- |
| started normally | it ends, with every process it started |
| `cleanup: false` | it goes on                             |
| `detached: true` | it goes on                             |
