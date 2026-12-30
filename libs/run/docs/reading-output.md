# Reading output

What the child prints can be captured, shown, split, saved, or several of those at once. Every example assumes that what it calls is imported from `@bemoje/run`.

## Get what it printed

You want the answer of a command as a string.

```ts
const { stdout } = await runProgram('git', ['rev-parse', 'HEAD'])
```

## Get errors apart from results

A tool prints its result on stdout and warnings on stderr.

```ts
const { stdout, stderr } = await runNpmBin('tsc', ['--listFiles'], { of: 'typescript' })
```

## Show it in the terminal as it comes

A build script: the person watching wants to see progress, with the tool's own colors.

```ts
await runNpmBin('vitest', ['--run'], { stdout: 'inherit', stderr: 'inherit' })
```

## Show it and keep it

Show the test run live, and also search its text afterwards.

```ts
const { stdout } = await runPkgScript('test', [], { stdout: ['inherit', 'pipe'], stderr: 'inherit' })
const hasSkipped = stdout.includes('skipped')
```

## Read line by line while it runs

A long task: you want to react to each line, for a progress bar or a log with a prefix.

```ts
for await (const line of runPkgScript('build')) {
  console.log(`[build] ${line}`)
}
```

The loop ends when the child has ended, also after a `break`. To stop reading early and go on while the child runs, see "Wait until it is ready" in [daemons-and-detached-children.md](./daemons-and-detached-children.md).

## Read stderr line by line

The tool reports progress on stderr.

```ts
for await (const line of runProgram('ffmpeg', ['-i', 'in.mov', 'out.mp4']).iterable({ from: 'stderr' })) {
  if (line.startsWith('frame=')) console.log(line)
}
```

## Read both streams line by line, in order

```ts
for await (const line of runPkgScript('build', [], { all: true }).iterable({ from: 'all' })) {
  console.log(line)
}
```

## Hand each line to a logger, and keep the result

A step of a build tool: each line goes to your logger as it comes, and the output is still in the result.

```ts
const { stdout } = await runNpmBin('tsc', ['--listFiles'], {
  of: 'typescript',
  onLine: (line, stream) => (stream === 'stderr' ? console.error(line) : console.log(line)),
})
```

## Get an array of lines

A list of files, branches or ids.

```ts
const { stdout: files } = await runProgram('git', ['ls-files', '*.ts'], { lines: true })
console.log(files.length)
```

## Get stdout and stderr as one text, in the order they came

For a log that reads as the terminal would have shown it.

```ts
const { all } = await runPkgScript('build', [], { all: true })
```

## Save it to a file

A nightly job whose output nobody watches.

```ts
await runPkgScript('build', [], { stdout: { file: 'logs/build.log' }, stderr: { file: 'logs/build.err.log' } })
```

## Save both streams to one file

```ts
const log = { file: 'logs/build.log' }
await runPkgScript('build', [], { stdout: log, stderr: log })
```

## Add to a log file

Several steps write to the same log.

```ts
const log = { file: 'logs/release.log', append: true }
await runPkgScript('build', [], { stdout: log, stderr: log })
await runPkgScript('test', [], { stdout: log, stderr: log })
```

## Show it, save it and keep it

```ts
const { stdout } = await runPkgScript('build', [], { stdout: ['inherit', { file: 'logs/build.log' }, 'pipe'] })
```

## Throw the output away

A noisy tool whose exit code is all you need.

```ts
await runDlx('publint', [], { stdout: 'ignore', stderr: 'ignore' })
```

## Keep the last line break

You compare the output byte for byte, or write it to a file as it is.

```ts
const { stdout } = await runProgram('git', ['show', 'HEAD:package.json'], { stripFinalNewline: false })
```

## Parse JSON output

Many tools have a `--json` flag.

```ts
const { stdout } = await runProgram('npm', ['view', 'execa', 'versions', '--json'])
const versions: string[] = JSON.parse(stdout)
```

## Output that is too big for memory

A dump of gigabytes. Do not keep it: read it as it comes.

```ts
let rows = 0
for await (const line of runProgram('pg_dump', ['--data-only', 'shop'], { buffer: false })) {
  if (line.startsWith('INSERT')) rows += 1
}
```

## A limit on how much is kept

You do not trust the tool to stay small. Past the limit the child is ended and the error says so.

```ts
import { ExecaError } from '@bemoje/run'

try {
  await runPkgScript('report', [], { maxBuffer: 10_000_000 })
} catch (error) {
  if (error instanceof ExecaError && error.isMaxBuffer) console.error('The report printed more than 10 MB')
}
```

## As a Node stream

You hand the output to something that takes a stream, such as an HTTP response.

```ts
import { pipeline } from 'node:stream/promises'
import { createWriteStream } from 'node:fs'

await pipeline(runProgram('git', ['archive', 'HEAD']).readable(), createWriteStream('source.tar'))
```
