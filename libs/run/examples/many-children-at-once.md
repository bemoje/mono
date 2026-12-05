# Many children at once

Each function returns a promise, so the usual tools for promises apply. Every example assumes that what it calls is imported from `@bemoje/run`.

## One after another

Each step needs the one before it.

```ts
await runPkgScript('clean')
await runPkgScript('build')
await runPkgScript('test')
```

## All at once

Steps that do not depend on each other.

```ts
await Promise.all([runPkgScript('lint'), runPkgScript('typecheck'), runPkgScript('test')])
```

## All at once, and stop the rest when one fails

```ts
const controller = new AbortController()
const step = (script: string) =>
  runPkgScript(script, [], { cancelSignal: controller.signal }).catch((error: unknown) => {
    controller.abort()
    throw error
  })
await Promise.all([step('lint'), step('typecheck'), step('test')])
```

## All at once, and report every result

```ts
const scripts = ['lint', 'typecheck', 'test']
const results = await Promise.all(scripts.map((script) => runPkgScript(script, [], { reject: false })))
for (const [index, result] of results.entries()) {
  console.log(`${result.failed ? 'FAILED' : 'ok    '} ${scripts[index]} (${Math.round(result.durationMs)} ms)`)
}
```

## One child per file, a few at a time

A thousand images and eight cores: do not start a thousand processes.

```ts
import os from 'node:os'

async function runForEach(files: string[], limit = os.availableParallelism()): Promise<void> {
  const queue = [...files]
  const worker = async () => {
    for (let file = queue.shift(); file !== undefined; file = queue.shift()) {
      await runProgram('magick', [file, '-resize', '50%', `small/${file}`])
    }
  }
  await Promise.all(Array.from({ length: limit }, worker))
}
await runForEach(['a.png', 'b.png', 'c.png'])
```

## Batches of arguments

One process per file is slow for a tool that takes many files. Give it a batch.

```ts
const files = ['a.ts', 'b.ts', 'c.ts', 'd.ts', 'e.ts']
const batchSize = 2
for (let start = 0; start < files.length; start += batchSize) {
  await runNpmBin('prettier', ['--write', ...files.slice(start, start + batchSize)])
}
```

## The same command in every workspace

```ts
const workspaces = ['libs/array', 'libs/string', 'apps/web']
await Promise.all(workspaces.map((cwd) => runPkgScript('build', [], { cwd })))
```

## Output of parallel children, told apart

Each line gets the name of its child in front.

```ts
const withPrefix = async (name: string) => {
  for await (const line of runPkgScript(name, [], { all: true }).iterable({ from: 'all' })) {
    console.log(`[${name}] ${line}`)
  }
}
await Promise.all([withPrefix('dev:api'), withPrefix('dev:web')])
```

## The first one to finish

Ask several mirrors, take the fastest, stop the others.

```ts
const controller = new AbortController()
const fetchFrom = (remote: string) =>
  runProgram('git', ['ls-remote', remote, 'HEAD'], { cancelSignal: controller.signal })
const { stdout } = await Promise.any([fetchFrom('origin'), fetchFrom('mirror')])
controller.abort()
```

## One child into another

A pipe between two children, without a shell. The second one needs `stdin: 'pipe'`.

```ts
const { stdout: archive } = await runProgram('git', ['archive', 'HEAD']).pipe(
  runProgram('gzip', ['--stdout'], { stdin: 'pipe', encoding: 'buffer' })
)
```

## Three in a row

```ts
const { stdout } = await runProgram('git', ['log', '--format=%an'])
  .pipe(runProgram('sort', [], { stdin: 'pipe' }))
  .pipe(runProgram('uniq', ['--count'], { stdin: 'pipe' }))
```

## A pipe that is easier in a shell

When all the parts are shell tools, let a shell do it.

```ts
const { stdout } = await runBashCommand(
  'git log --format=%an | sort | uniq --count | sort --numeric-sort --reverse | head'
)
```

## Build, then start what depends on it

```ts
await Promise.all([runPkgScript('build', [], { cwd: 'libs/core' }), runPkgScript('build', [], { cwd: 'libs/ui' })])
await runPkgScript('build', [], { cwd: 'apps/web' })
```
