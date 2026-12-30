# Recipes for dev servers and watchers

Children that run until somebody stops them. Every example assumes that what it calls is imported from `@bemoje/run`.

## One dev server, as if you had typed it

The server owns the terminal: its colors, its keys, its Ctrl+C.

```ts
await runPkgScript('dev', [], { stdio: 'inherit', reject: false })
```

## Two servers side by side

Each line shows where it came from. Ctrl+C ends this process, and both servers with it.

```ts
const withPrefix = async (name: string, script: string) => {
  for await (const line of runPkgScript(script, [], { all: true, reject: false }).iterable({ from: 'all' })) {
    console.log(`[${name}] ${line}`)
  }
}
await Promise.all([withPrefix('api', 'dev:api'), withPrefix('web', 'dev:web')])
```

## Stop them all when one stops

A crashed API should not leave the web server running alone.

```ts
const controller = new AbortController()
const serve = async (script: string) => {
  await runPkgScript(script, [], {
    cancelSignal: controller.signal,
    stdout: 'inherit',
    stderr: 'inherit',
    reject: false,
  })
  controller.abort()
}
await Promise.all([serve('dev:api'), serve('dev:web')])
```

## Start the server, then open the browser

```ts
import readline from 'node:readline'

const server = runPkgScript('dev', [], { stdout: ['inherit', 'pipe'], stderr: 'inherit' })
server.catch(() => {})
for await (const line of readline.createInterface({ input: server.stdout })) {
  if (line.includes('http://localhost:5173')) break
}
await runPwshCommand('Start-Process $args[0]', ['http://localhost:5173'])
await server.catch(() => {})
```

## Restart on a change

```ts
import { watch } from 'node:fs'

let server = runFile('server.ts', [], { stdout: 'inherit', stderr: 'inherit', reject: false })
watch('src', { recursive: true }, async () => {
  server.kill()
  await server
  server = runFile('server.ts', [], { stdout: 'inherit', stderr: 'inherit', reject: false })
})
```

## Restart when it crashes

A wait that grows, so a server that dies at once does not spin.

```ts
for (let crashes = 0; crashes < 5; crashes += 1) {
  const { failed } = await runFile('server.ts', [], { stdout: 'inherit', stderr: 'inherit', reject: false })
  if (!failed) break
  console.error(`The server stopped; starting again in ${crashes + 1} s`)
  await new Promise((resolve) => setTimeout(resolve, (crashes + 1) * 1000))
}
```

## A watcher beside a server

The compiler watches in the background, and the server owns the terminal. When the server ends, the watcher ends too.

```ts
const compiler = runNpmBin('tsc', ['--watch', '--preserveWatchOutput'], { of: 'typescript', reject: false })
await runPkgScript('serve', [], { stdio: 'inherit', reject: false })
compiler.kill()
```

## Run the tests when the build is done

Watch the compiler's output for the line that says it finished.

```ts
import readline from 'node:readline'

const compiler = runNpmBin('tsc', ['--watch'], { of: 'typescript', reject: false })
for await (const line of readline.createInterface({ input: compiler.stdout })) {
  if (line.includes('Found 0 errors')) {
    await runNpmBin('vitest', ['--run', '--changed'], { stdout: 'inherit', stderr: 'inherit', reject: false })
  }
}
```

## A server for the tests, and nothing left behind

```ts
import readline from 'node:readline'

const server = runPkgScript('preview', [], { reject: false })
try {
  for await (const line of readline.createInterface({ input: server.stdout })) {
    if (line.includes('Local:')) break
  }
  await runNpmBin('playwright', ['test'], { stdout: 'inherit', stderr: 'inherit' })
} finally {
  server.kill()
  await server
}
```

## A port that is taken

Look before you start, with an exit code as the answer.

```ts
const isWindows = process.platform === 'win32'
const { exitCode } = isWindows
  ? await runPwshCommand(
      'if (Get-NetTCPConnection -LocalPort $args[0] -ErrorAction SilentlyContinue) { exit 1 }',
      ['3000'],
      { reject: false }
    )
  : await runBashCommand('! lsof -i ":$1" >/dev/null', ['3000'], { reject: false })
if (exitCode !== 0) throw new Error('Port 3000 is in use')
```

## A tunnel that lives as long as the session

```ts
const tunnel = runProgram('ssh', ['-N', '-L', '5432:localhost:5432', 'db.example.com'], { reject: false })
try {
  await runPkgScript('migrate', [], { stdout: 'inherit', stderr: 'inherit' })
} finally {
  tunnel.kill()
}
```
