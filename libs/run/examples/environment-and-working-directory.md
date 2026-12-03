# Environment and working directory

Where the child runs and what it sees. Every example assumes `import { run } from '@bemoje/run'`.

## Run in another folder

A monorepo script that works on one workspace.

```ts
await run({ script: 'build' }, [], { cwd: 'apps/web' })
const { stdout: branch } = await run('git', ['branch', '--show-current'], { cwd: '../other-repo' })
```

## Run in the folder of this file

A script that must work wherever it is called from.

```ts
await run({ script: 'build' }, [], { cwd: new URL('..', import.meta.url) })
```

## Set a variable

```ts
await run({ script: 'build' }, [], { env: { NODE_ENV: 'production' } })
```

## Several variables for one call

The variables of this process stay; yours are added.

```ts
await run({ file: 'scripts/deploy.ts' }, [], {
  env: { STAGE: 'staging', AWS_REGION: 'eu-north-1', LOG_LEVEL: 'debug' },
})
```

## Keep colors when the output is captured

Most tools drop colors when they do not write to a terminal. Ask for them.

```ts
const { stdout } = await run({ bin: 'vitest' }, ['--run'], { env: { FORCE_COLOR: '1' } })
```

## No colors in a log file

```ts
await run({ script: 'test' }, [], { env: { NO_COLOR: '1' }, stdout: { file: 'test.log' } })
```

## Tell a tool it runs in CI

Many tools change their output and stop asking questions when `CI` is set.

```ts
await run({ script: 'test' }, [], { env: { CI: 'true' } })
```

## Remove a variable

A variable of this process that the child must not get. `undefined` removes it.

```ts
await run({ script: 'publish' }, [], { env: { NODE_OPTIONS: undefined, npm_config_registry: undefined } })
```

## Only the variables you give

A child that must not see secrets of this process. A program is still found, because `run` looks it up on the PATH you give; here that is none, so name it by its path or use a node target.

```ts
await run({ file: 'sandbox/check.mjs' }, [], { env: { MODE: 'check' }, extendEnv: false })
```

## A secret for one child

Pass it to the one child that needs it, not to the whole process.

```ts
const token = process.env.NPM_TOKEN ?? ''
await run('npm', ['publish'], { env: { NODE_AUTH_TOKEN: token } })
```

## Another PATH

Prefer the tools of one folder.

```ts
import path from 'node:path'

const toolsFirst = `${path.resolve('tools/bin')}${path.delimiter}${process.env.PATH ?? ''}`
await run('protoc', ['--version'], { env: { PATH: toolsFirst } })
```

## The same options for many calls

Make your own function for a workspace or a stage.

```ts
const inWeb = (target: Parameters<typeof run>[0], args: string[] = []) =>
  run(target, args, { cwd: 'apps/web', env: { NODE_ENV: 'production' }, stdout: 'inherit', stderr: 'inherit' })

await inWeb({ script: 'build' })
await inWeb({ bin: 'vitest' }, ['--run'])
```

## A timezone or a locale for a test

```ts
await run({ bin: 'vitest' }, ['--run', 'src/dates.test.ts'], {
  env: { TZ: 'America/New_York', LANG: 'da_DK.UTF-8' },
})
```

## Where package targets look

`{ bin }`, `{ script }` and `{ dlx }` work from `cwd`: the bin is found in the node_modules of that folder or one above, and the package manager is the one of that folder's repo.

```ts
await run({ bin: 'vite' }, ['build'], { cwd: 'apps/web' })
await run({ script: 'build' }, [], { cwd: '../repo-that-uses-pnpm' })
```
