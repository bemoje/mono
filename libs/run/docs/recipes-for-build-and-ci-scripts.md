# Recipes for build and CI scripts

Whole scripts and the pieces they are made of. Every example assumes that what it calls is imported from `@bemoje/run`.

## A build script

Steps in order, output in the terminal, stop at the first failure.

```ts
const shown = { stdout: 'inherit', stderr: 'inherit' } as const

await runPkgScript('clean', [], shown)
await runNpmBin('tsc', ['--noEmit'], { ...shown, of: 'typescript' })
await runNpmBin('tsup', [], shown)
await runDlx('publint', [], shown)
```

## A check script that reports everything

```ts
const checks = { lint: 'eslint', types: 'tsc', tests: 'vitest' }
const results = await Promise.all(
  Object.entries(checks).map(async ([name, script]) => ({
    name,
    result: await runPkgScript(script, [], { reject: false, all: true }),
  }))
)
for (const { name, result } of results) {
  console.log(`${result.failed ? '✗' : '✓'} ${name}`)
  if (result.failed) console.log(result.all)
}
if (results.some(({ result }) => result.failed)) process.exitCode = 1
```

## Only the changed files

```ts
const { stdout: changed } = await runProgram(
  'git',
  ['diff', '--name-only', '--diff-filter=d', 'origin/main...HEAD'],
  {
    lines: true,
  }
)
const sources = changed.filter((file) => /\.[cm]?tsx?$/.test(file))
if (sources.length > 0) {
  await runNpmBin('eslint', ['--max-warnings', '0', ...sources], { stdout: 'inherit', stderr: 'inherit' })
}
```

## A step with a log file and a time limit

For CI: the log is an artifact, and a hang becomes a failure.

```ts
const log = { file: 'artifacts/e2e.log' }
await runPkgScript('e2e', [], { stdout: ['inherit', log], stderr: ['inherit', log], timeout: 15 * 60_000 })
```

## Secrets out of the log

```ts
const secret = process.env.DEPLOY_TOKEN ?? 'no-token'
const masked = function* (line: unknown) {
  yield String(line).replaceAll(secret, '***')
}
await runPkgScript('deploy', [], { stdout: [masked, 'inherit'], stderr: [masked, 'inherit'] })
```

## Tests against a service

Start the service, wait until it answers, run the tests, stop the service whatever happened.

```ts
import readline from 'node:readline'

const service = runProgram('docker', [
  'run',
  '--rm',
  '-p',
  '5432:5432',
  '-e',
  'POSTGRES_PASSWORD=test',
  'postgres:17',
])
service.catch(() => {})
try {
  for await (const line of readline.createInterface({ input: service.stderr })) {
    if (line.includes('ready to accept connections')) break
  }
  await runPkgScript('test:integration', [], { stdout: 'inherit', stderr: 'inherit' })
} finally {
  service.kill()
}
```

## Publish only what is not published

An exit code as an answer.

```ts
import { readFile } from 'node:fs/promises'

const { name, version } = JSON.parse(await readFile('package.json', 'utf8')) as { name: string; version: string }
const { exitCode } = await runProgram('npm', ['view', `${name}@${version}`, 'version'], {
  reject: false,
  stdout: 'ignore',
  stderr: 'ignore',
})
if (exitCode !== 0)
  await runProgram('npm', ['publish', '--access', 'public'], { stdout: 'inherit', stderr: 'inherit' })
```

## A version from a tag

```ts
const { stdout: tag } = await runProgram('git', ['describe', '--tags', '--abbrev=0'])
await runProgram('npm', ['version', tag.replace(/^v/, ''), '--no-git-tag-version'])
```

## A matrix

The same tests with several settings.

```ts
const zones = ['UTC', 'America/New_York', 'Asia/Tokyo']
const results = await Promise.all(
  zones.map((TZ) => runNpmBin('vitest', ['--run'], { env: { TZ }, reject: false }))
)
const failed = zones.filter((_, index) => results[index].failed)
if (failed.length > 0) throw new Error(`The tests fail in: ${failed.join(', ')}`)
```

## A registry login with a secret

The secret goes through stdin, not the command line, where every user of the machine could read it.

```ts
await runProgram('docker', ['login', '--username', 'ci', '--password-stdin', 'registry.example.com'], {
  input: process.env.REGISTRY_TOKEN ?? '',
})
```

## Timing in the summary

```ts
const steps = ['build', 'test', 'package']
const timings: Record<string, number> = {}
for (const script of steps) {
  const { durationMs } = await runPkgScript(script, [], { stdout: 'inherit', stderr: 'inherit' })
  timings[script] = Math.round(durationMs / 1000)
}
console.table(timings)
```

## Exit with the code of the child

A wrapper script that should be transparent to whatever called it.

```ts
const { exitCode } = await runNpmBin('vitest', process.argv.slice(2), { stdio: 'inherit', reject: false })
process.exitCode = exitCode ?? 1
```

## A step that may fail

Coverage upload, a notification: it should not fail the build.

```ts
const upload = await runDlx('codecov', [], { reject: false, timeout: 60_000 })
if (upload.failed) console.warn('The coverage upload failed:', upload.shortMessage)
```
