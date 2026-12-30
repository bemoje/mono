# Environment and working directory

Where the child runs and what it sees. Every example assumes that what it calls is imported from `@bemoje/run`.

## Run in another directory

A monorepo script that works on one workspace.

```ts
await runPkgScript('build', [], { cwd: 'apps/web' })
const { stdout: branch } = await runProgram('git', ['branch', '--show-current'], { cwd: '../other-repo' })
```

## Run in the directory of this file

A script that must work wherever it is called from.

```ts
await runPkgScript('build', [], { cwd: new URL('..', import.meta.url) })
```

## Set a variable

```ts
await runPkgScript('build', [], { env: { NODE_ENV: 'production' } })
```

## Several variables for one call

The variables of this process stay; yours are added.

```ts
await runFile('scripts/deploy.ts', [], {
  env: { STAGE: 'staging', AWS_REGION: 'eu-north-1', LOG_LEVEL: 'debug' },
})
```

## Keep colors when the output is captured

Most tools drop colors when they do not write to a terminal. Ask for them.

```ts
const { stdout } = await runNpmBin('vitest', ['--run'], { env: { FORCE_COLOR: '1' } })
```

## No colors in a log file

```ts
await runPkgScript('test', [], { env: { NO_COLOR: '1' }, stdout: { file: 'test.log' } })
```

## Tell a tool it runs in CI

Many tools change their output and stop asking questions when `CI` is set.

```ts
await runPkgScript('test', [], { env: { CI: 'true' } })
```

## Remove a variable

A variable of this process that the child must not get. `undefined` removes it.

```ts
await runPkgScript('publish', [], { env: { NODE_OPTIONS: undefined, npm_config_registry: undefined } })
```

## Only the variables you give

A child that must not see secrets of this process. A program is still found, because `runProgram` looks it up on the PATH you give; here that is none, so name it by its path or use `runNodeCommand`.

```ts
await runFile('sandbox/check.mjs', [], { env: { MODE: 'check' }, extendEnv: false })
```

## A secret for one child

Pass it to the one child that needs it, not to the whole process.

```ts
const token = process.env.NPM_TOKEN ?? ''
await runProgram('npm', ['publish'], { env: { NODE_AUTH_TOKEN: token } })
```

## Another PATH

Prefer the tools of one directory.

```ts
import path from 'node:path'

const toolsFirst = `${path.resolve('tools/bin')}${path.delimiter}${process.env.PATH ?? ''}`
await runProgram('protoc', ['--version'], { env: { PATH: toolsFirst } })
```

## The same options for many calls

Keep them in one object for a workspace or a stage. `as const` keeps `'inherit'` a literal, so the result is typed by it.

```ts
const inWeb = { cwd: 'apps/web', env: { NODE_ENV: 'production' }, stdout: 'inherit', stderr: 'inherit' } as const

await runPkgScript('build', [], inWeb)
await runNpmBin('vitest', ['--run'], inWeb)
```

## A timezone or a locale for a test

```ts
await runNpmBin('vitest', ['--run', 'src/dates.test.ts'], {
  env: { TZ: 'America/New_York', LANG: 'da_DK.UTF-8' },
})
```

## Where the functions of packages look

`runNpmBin`, `runPkgScript` and `runDlx` work from `cwd`: the bin is found in the node_modules of that directory or one above, and the package manager is the one of that directory's repo.

```ts
await runNpmBin('vite', ['build'], { cwd: 'apps/web' })
await runPkgScript('build', [], { cwd: '../repo-that-uses-pnpm' })
```
