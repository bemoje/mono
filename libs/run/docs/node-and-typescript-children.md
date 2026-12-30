# Node and TypeScript children

Starting JavaScript and TypeScript in a process of its own. Every example assumes that what it calls is imported from `@bemoje/run`.

## A script file

```ts
await runFile('scripts/generate-icons.mjs', ['--size', '64'])
```

## A TypeScript file, no build

It runs by node with tsx, the one installed where it runs or in a directory above.

```ts
await runFile('scripts/migrate.ts', ['--to', 'latest'])
```

## The same node as this process

A node child always runs by the node that runs this process, not by whatever `node` is first on the PATH. That matters under nvm, volta or fnm.

```ts
const { stdout } = await runNodeCommand('console.log(process.version)')
console.log(stdout === process.version) // true
```

## Another node

Testing against an older version.

```ts
await runFile('test/smoke.mjs', [], { nodePath: 'C:/tools/node-20/node.exe' })
```

## Flags for node

More memory for a heavy build; a flag that turns a feature on.

```ts
await runFile('scripts/bundle.mjs', [], { nodeOptions: ['--max-old-space-size=8192'] })
await runNpmBin('vitest', ['--run'], { nodeOptions: ['--experimental-vm-modules'] })
```

## The flags of this process are not passed on

Execa gives a node child the flags of this process. These functions do not: a debugger flag on your script would make every child wait for a debugger too. Pass them on when you mean to.

```ts
await runFile('scripts/task.mjs', [], { nodeOptions: process.execArgv })
```

## Debug a child

```ts
await runFile('scripts/task.ts', [], { nodeOptions: ['--inspect-brk'], stdio: 'inherit' })
```

## Code in a clean process

Measure something without this process's loaded modules in the way, or run code that calls `process.exit`.

```ts
const { stdout } = await runNodeCommand(
  'const start = Date.now(); require("typescript"); console.log(Date.now() - start)'
)
console.log(`typescript loads in ${stdout} ms`)
```

## Code with values

```ts
const { stdout } = await runNodeCommand('const [a, b] = process.argv.slice(1).map(Number); console.log(a + b)', [
  '2',
  '3',
])
```

## A bin that is a node script

`runNpmBin` reads the package's `bin` and runs the script by node directly. A flag for node goes in `nodeOptions`, a flag for the tool in `args`.

```ts
await runNpmBin('eslint', ['src', '--max-warnings', '0'], { nodeOptions: ['--max-old-space-size=4096'] })
```

## A heavy job off the main thread

A CPU-bound task in a server: the event loop stays free.

```ts
async function renderPdf(reportId: string): Promise<string> {
  const { stdout } = await runFile('jobs/render-pdf.ts', [reportId], { timeout: 120_000 })
  return stdout.trim() // the path the job printed
}
```

## A child that must not see this process's environment

Run untrusted or generated code with only what you give it.

```ts
await runFile('sandbox/plugin.mjs', [], {
  env: { PLUGIN_MODE: 'check' },
  extendEnv: false,
  timeout: 5000,
})
```

## Watch mode of node

```ts
await runFile('server.mjs', [], { nodeOptions: ['--watch'], stdio: 'inherit' })
```
