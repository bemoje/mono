# Choosing a target

The first argument of `run` says what to start. Every example assumes `import { run } from '@bemoje/run'`.

## A program that is installed on the machine

You need git, docker, ffmpeg or any other program the user has on the PATH.

```ts
const { stdout } = await run('git', ['rev-parse', '--abbrev-ref', 'HEAD'])
await run('docker', ['compose', 'up', '--detach'])
```

## A program at a known path

The program is not on the PATH, or you must be sure which copy runs.

```ts
await run('C:/Program Files/7-Zip/7z.exe', ['a', 'out.zip', 'dist'])
await run('./tools/protoc', ['--version'])
```

## A tool from node_modules

You call vitest, eslint, prettier or tsc from a build script. `{ bin }` finds the bin in the installed package and runs it by node, without the .cmd shim that Windows would put between.

```ts
await run({ bin: 'vitest' }, ['--run', 'src/sum.test.ts'])
await run({ bin: 'eslint' }, ['--fix', 'src'])
```

## A bin whose name differs from its package

The command is `tsc` but the package is `typescript`; the command is `attw` but the package is `@arethetypeswrong/cli`.

```ts
await run({ bin: 'tsc', of: 'typescript' }, ['--noEmit'])
await run({ bin: 'attw', of: '@arethetypeswrong/cli' }, ['--pack', '.'])
```

## A tool from the node_modules of another folder

A monorepo script runs the tool that one workspace installed.

```ts
await run({ bin: 'vite' }, ['build'], { cwd: 'apps/web' })
```

## A package you do not want to install

A tool you run once in a while (publint, a scaffolder, a one-off codemod). `{ dlx }` fetches it for the run with the package manager of the repo.

```ts
await run({ dlx: 'publint' })
await run({ dlx: 'create-vite@latest' }, ['my-app', '--template', 'react-ts'])
```

## A fetched package with a bin of another name

```ts
await run({ dlx: '@arethetypeswrong/cli', bin: 'attw' }, ['--pack', '.'])
```

## A script of package.json

The team already wrote `"build"` and `"test"` scripts, and you want to call them as they are, with yarn, pnpm or npm, whichever the repo uses.

```ts
await run({ script: 'build' })
await run({ script: 'test' }, ['--coverage'])
```

## A script of another workspace

```ts
await run({ script: 'build' }, [], { cwd: 'libs/array' })
```

## The package manager itself

You install, add a dependency or clear a cache: a command of yarn, pnpm or npm, not a script. Where corepack started this process, its copy is the one started.

```ts
await run({ packageManager: 'yarn' }, ['install', '--immutable'])
```

## A JavaScript or TypeScript file

A helper script that lives in the repo. A TypeScript file needs no build step, only tsx installed.

```ts
await run({ file: 'scripts/seed-database.mjs' }, ['--rows', '1000'])
await run({ file: 'scripts/release.ts' }, ['--dry-run'])
```

## A shell script somebody else wrote

The repo has a `deploy.sh` from the ops team, or a `setup.ps1` from the Windows admin, and a legacy `build.bat`.

```ts
await run({ file: 'ops/deploy.sh' }, ['staging'])
await run({ file: 'ops/setup.ps1' }, ['-Environment', 'staging'])
await run({ file: 'ops/build.bat' }, ['release'])
```

## A few lines of shell

You need a pipe, a glob or a redirect, and writing it in JavaScript would be ten lines.

```ts
const { stdout: biggest } = await run({ bash: 'du -a "$1" | sort -n -r | head -n 5' }, ['dist'])
const { stdout: services } = await run({
  pwsh: 'Get-Service | Where-Object Status -eq Running | Select-Object -First 5 -ExpandProperty Name',
})
```

## A few lines of JavaScript in a fresh process

You want code to run isolated from this process: with its own memory, its own `process.exit`, or a clean module cache.

```ts
const { stdout } = await run({ node: 'console.log(require("node:os").availableParallelism())' })
```

## Which one to pick

| You have                        | Use                                         |
| ------------------------------- | ------------------------------------------- |
| the name of a program           | `'name'`                                    |
| a tool that is a dependency     | `{ bin }`                                   |
| a tool that is not a dependency | `{ dlx }`                                   |
| a script name from package.json | `{ script }`                                |
| a package manager command       | `{ packageManager }`                        |
| a file                          | `{ file }`                                  |
| a line of shell                 | `{ bash }`, `{ sh }`, `{ pwsh }`, `{ cmd }` |
| a line of JavaScript            | `{ node }`                                  |
