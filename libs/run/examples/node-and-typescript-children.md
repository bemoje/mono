# Node and TypeScript children

Starting JavaScript and TypeScript in a process of its own. Every example assumes `import { run } from '@bemoje/run'`.

## A script file

```ts
await run({ file: 'scripts/generate-icons.mjs' }, ['--size', '64'])
```

## A TypeScript file, no build

It runs by node with tsx, the one installed where it runs or in a folder above.

```ts
await run({ file: 'scripts/migrate.ts' }, ['--to', 'latest'])
```

## The same node as this process

A node child always runs by the node that runs this process, not by whatever `node` is first on the PATH. That matters under nvm, volta or fnm.

```ts
const { stdout } = await run({ node: 'console.log(process.version)' })
console.log(stdout === process.version) // true
```

## Another node

Testing against an older version.

```ts
await run({ file: 'test/smoke.mjs' }, [], { nodePath: 'C:/tools/node-20/node.exe' })
```

## Flags for node

More memory for a heavy build; a flag that turns a feature on.

```ts
await run({ file: 'scripts/bundle.mjs' }, [], { nodeOptions: ['--max-old-space-size=8192'] })
await run({ bin: 'vitest' }, ['--run'], { nodeOptions: ['--experimental-vm-modules'] })
```

## The flags of this process are not passed on

Execa gives a node child the flags of this process. `run` does not: a debugger flag on your script would make every child wait for a debugger too. Pass them on when you mean to.

```ts
await run({ file: 'scripts/task.mjs' }, [], { nodeOptions: process.execArgv })
```

## Debug a child

```ts
await run({ file: 'scripts/task.ts' }, [], { nodeOptions: ['--inspect-brk'], stdio: 'inherit' })
```

## Code in a clean process

Measure something without this process's loaded modules in the way, or run code that calls `process.exit`.

```ts
const { stdout } = await run({
  node: 'const start = Date.now(); require("typescript"); console.log(Date.now() - start)',
})
console.log(`typescript loads in ${stdout} ms`)
```

## Code with values

```ts
const { stdout } = await run({ node: 'const [a, b] = process.argv.slice(1).map(Number); console.log(a + b)' }, [
  '2',
  '3',
])
```

## A bin that is a node script

`{ bin }` reads the package's `bin` and runs the script by node directly. A flag for node goes in `nodeOptions`, a flag for the tool in `args`.

```ts
await run({ bin: 'eslint' }, ['src', '--max-warnings', '0'], { nodeOptions: ['--max-old-space-size=4096'] })
```

## A heavy job off the main thread

A CPU-bound task in a server: the event loop stays free.

```ts
async function renderPdf(reportId: string): Promise<string> {
  const { stdout } = await run({ file: 'jobs/render-pdf.ts' }, [reportId], { timeout: 120_000 })
  return stdout.trim() // the path the job printed
}
```

## A child that must not see this process's environment

Run untrusted or generated code with only what you give it.

```ts
await run({ file: 'sandbox/plugin.mjs' }, [], {
  env: { PLUGIN_MODE: 'check' },
  extendEnv: false,
  timeout: 5000,
})
```

## Watch mode of node

```ts
await run({ file: 'server.mjs' }, [], { nodeOptions: ['--watch'], stdio: 'inherit' })
```
