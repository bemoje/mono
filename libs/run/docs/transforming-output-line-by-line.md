# Transforming output line by line

A transform is a generator function that gets each line and yields what should take its place. It changes what is captured, shown and saved alike. Every example assumes that what it calls is imported from `@bemoje/run`.

## A prefix on every line

Two tools write to one terminal, and you want to know who said what.

```ts
const prefix = (name: string) =>
  function* (line: unknown) {
    yield `[${name}] ${String(line)}`
  }

await runPkgScript('build', [], { stdout: [prefix('build'), 'inherit'], stderr: [prefix('build'), 'inherit'] })
```

## Drop lines

A tool that prints a banner or a notice you do not want in the log.

```ts
const withoutNotices = function* (line: unknown) {
  if (!String(line).startsWith('npm notice')) yield line as string
}
const { stderr } = await runProgram('npm', ['pack', '--dry-run'], { stderr: withoutNotices })
```

## Hide secrets

Before the output goes to a CI log.

```ts
const token = process.env.API_TOKEN ?? 'no-token'
const masked = function* (line: unknown) {
  yield String(line).replaceAll(token, '***')
}
await runPkgScript('deploy', [], { stdout: [masked, 'inherit'], stderr: [masked, 'inherit'] })
```

## A timestamp on every line

```ts
const stamped = function* (line: unknown) {
  yield `${new Date().toISOString()} ${String(line)}`
}
await runPkgScript('import', [], { stdout: [stamped, { file: 'import.log' }] })
```

## Parse each line as JSON

A tool that prints one JSON object per line. The result is an array of objects.

```ts
const parsed = function* (line: unknown) {
  yield JSON.parse(String(line)) as { level: string; message: string }
}
const { stdout: entries } = await runFile('scripts/export-log.mjs', [], {
  stdout: { transform: parsed, objectMode: true },
})
```

## Count while passing through

```ts
let errors = 0
const counting = function* (line: unknown) {
  if (String(line).includes('error')) errors += 1
  yield line as string
}
await runPkgScript('lint', [], { stdout: [counting, 'inherit'], reject: false })
console.log(`${errors} lines with an error`)
```

## A summary line at the end

`final` runs after the last line.

```ts
let lines = 0
const { stdout } = await runProgram('git', ['ls-files'], {
  stdout: {
    transform: function* (line: unknown) {
      lines += 1
      yield line as string
    },
    final: function* () {
      yield `${lines} files`
    },
  },
})
```

## Several transforms in a row

```ts
const trimmed = function* (line: unknown) {
  yield String(line).trim()
}
const nonEmpty = function* (line: unknown) {
  if (line !== '') yield line as string
}
const { stdout } = await runPkgScript('report', [], { stdout: [trimmed, nonEmpty] })
```

## Transform the input

Change what the child reads.

```ts
const upperCased = function* (line: unknown) {
  yield String(line).toUpperCase()
}
const { stdout } = await runNodeCommand('process.stdin.pipe(process.stdout)', [], {
  stdin: [['one\n', 'two\n'], upperCased],
})
```

## Transform, or just read?

If you only want to look at the lines, loop over the subprocess. Use a transform when the changed text must end up in the result, the terminal or a file.

```ts
for await (const line of runPkgScript('build')) {
  if (line.includes('warning')) console.warn(line)
}
```
