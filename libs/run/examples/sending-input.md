# Sending input

By default the child reads nothing: its stdin is closed (`'ignore'`), so a tool that waits for input cannot hang your script. Give it input in one of these ways. Every example assumes `import { run } from '@bemoje/run'`.

## A string

A tool that reads its data from stdin.

```ts
const { stdout: hash } = await run('git', ['hash-object', '--stdin'], { input: 'hello' })
```

## JSON for a tool

```ts
const { stdout } = await run({ bin: 'prettier' }, ['--stdin-filepath', 'data.json'], {
  input: JSON.stringify({ a: 1 }),
})
```

## A password that must not show in the process list

Arguments are visible to every user of the machine. stdin is not.

```ts
const token = process.env.REGISTRY_TOKEN ?? ''
await run('docker', ['login', '--username', 'ci', '--password-stdin', 'registry.example.com'], { input: token })
```

## A file

```ts
await run('psql', ['shop'], { inputFile: 'migrations/001.sql' })
```

## Bytes

```ts
const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47])
await run({ file: 'scripts/inspect-image.mjs' }, [], { input: bytes })
```

## The terminal

An interactive tool that asks the person questions: a login, a wizard, a prompt.

```ts
await run('npm', ['login'], { stdio: 'inherit' })
await run({ dlx: 'create-vite@latest' }, [], { stdio: 'inherit' })
```

## The terminal for input, captured output

The tool asks on stderr and prints its result on stdout.

```ts
const { stdout: choice } = await run({ file: 'scripts/pick-version.mjs' }, [], {
  stdin: 'inherit',
  stderr: 'inherit',
})
```

## Write to it while it runs

A child that answers each line you send (a REPL, a language server, a worker).

```ts
const child = run(
  { node: 'process.stdin.on("data", (text) => process.stdout.write(String(text).toUpperCase()))' },
  [],
  {
    stdin: 'pipe',
  }
)
child.stdin.write('one\n')
child.stdin.end('two\n')
const { stdout } = await child // 'ONE\nTWO'
```

## The output of another child

What a shell writes as `a | b`. The second child must have `stdin: 'pipe'`.

```ts
const { stdout: count } = await run('git', ['ls-files']).pipe(
  run(
    {
      node: 'let n = 0; require("node:readline").createInterface({ input: process.stdin }).on("line", () => n++).on("close", () => console.log(n))',
    },
    [],
    {
      stdin: 'pipe',
    }
  )
)
```

## Lines you produce as you go

The input is made while the child runs: rows from a database, events from a queue.

```ts
async function* rows() {
  for (let id = 1; id <= 3; id += 1) yield `${id},name-${id}\n`
}
await run('psql', ['shop', '--command', 'COPY users FROM STDIN CSV'], { stdin: rows() })
```

## A web response

```ts
const response = await fetch('https://example.com/dump.sql')
if (response.body) await run('psql', ['shop'], { stdin: response.body })
```

## Input for shell code

```ts
const { stdout: upper } = await run({ bash: 'tr a-z A-Z' }, [], { input: 'hello' })
const { stdout: sorted } = await run({ cmd: 'sort' }, [], { input: 'b\r\na\r\n' })
```

## Input for PowerShell code

`$input` is empty in `{ pwsh }` code. Read stdin from the console instead.

```ts
const { stdout } = await run({ pwsh: '[Console]::In.ReadToEnd().ToUpper()' }, [], { input: 'hello' })
```
