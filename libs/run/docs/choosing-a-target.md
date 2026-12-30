# Choosing a function

Each function starts one kind of thing. Every example assumes that what it calls is imported from `@bemoje/run`.

## A program that is installed on the machine

You need git, docker, ffmpeg or any other program the user has on the PATH.

```ts
const { stdout } = await runProgram('git', ['rev-parse', '--abbrev-ref', 'HEAD'])
await runProgram('docker', ['compose', 'up', '--detach'])
```

## A program at a known path

The program is not on the PATH, or you must be sure which copy runs.

```ts
await runProgram('C:/Program Files/7-Zip/7z.exe', ['a', 'out.zip', 'dist'])
await runProgram('./tools/protoc', ['--version'])
```

## A tool from node_modules

You call vitest, eslint, prettier or tsc from a build script. `runNpmBin` finds the bin in the installed package and runs it by node, without the .cmd shim that Windows would put between.

```ts
await runNpmBin('vitest', ['--run', 'src/sum.test.ts'])
await runNpmBin('eslint', ['--fix', 'src'])
```

## A bin whose name differs from its package

The command is `tsc` but the package is `typescript`; the command is `attw` but the package is `@arethetypeswrong/cli`.

```ts
await runNpmBin('tsc', ['--noEmit'], { of: 'typescript' })
await runNpmBin('attw', ['--pack', '.'], { of: '@arethetypeswrong/cli' })
```

## A tool from the node_modules of another directory

A monorepo script runs the tool that one workspace installed.

```ts
await runNpmBin('vite', ['build'], { cwd: 'apps/web' })
```

## A package you do not want to install

A tool you run once in a while (publint, a scaffolder, a one-off codemod). `runDlx` fetches it for the run with the package manager of the repo.

```ts
await runDlx('publint')
await runDlx('create-vite@latest', ['my-app', '--template', 'react-ts'])
```

## A fetched package with a bin of another name

```ts
await runDlx('@arethetypeswrong/cli', ['--pack', '.'], { bin: 'attw' })
```

## A script of package.json

The team already wrote `"build"` and `"test"` scripts, and you want to call them as they are, with yarn, pnpm or npm, whichever the repo uses.

```ts
await runPkgScript('build')
await runPkgScript('test', ['--coverage'])
```

## A script of another workspace

```ts
await runPkgScript('build', [], { cwd: 'libs/string' })
```

## The package manager itself

You install, add a dependency or clear a cache: a command of yarn, pnpm or npm, not a script. Where corepack started this process, its copy is the one started.

```ts
await runYarn(['install', '--immutable'])
```

## A JavaScript or TypeScript file

A helper script that lives in the repo. A TypeScript file needs no build step, only tsx installed.

```ts
await runFile('scripts/seed-database.mjs', ['--rows', '1000'])
await runFile('scripts/release.ts', ['--dry-run'])
```

## A shell script somebody else wrote

The repo has a `deploy.sh` from the ops team, or a `setup.ps1` from the Windows admin, and a legacy `build.bat`.

```ts
await runFile('ops/deploy.sh', ['staging'])
await runFile('ops/setup.ps1', ['-Environment', 'staging'])
await runFile('ops/build.bat', ['release'])
```

## A few lines of shell

You need a pipe, a glob or a redirect, and writing it in JavaScript would be ten lines.

```ts
const { stdout: biggest } = await runBashCommand('du -a "$1" | sort -n -r | head -n 5', ['dist'])
const { stdout: services } = await runPwshCommand(
  'Get-Service | Where-Object Status -eq Running | Select-Object -First 5 -ExpandProperty Name'
)
```

## A few lines of JavaScript in a fresh process

You want code to run isolated from this process: with its own memory, its own `process.exit`, or a clean module cache.

```ts
const { stdout } = await runNodeCommand('console.log(require("node:os").availableParallelism())')
```

## Which one to pick

| You have                        | Use                                                                 |
| ------------------------------- | ------------------------------------------------------------------- |
| the name of a program           | `runProgram`                                                        |
| a tool that is a dependency     | `runNpmBin`                                                         |
| a tool that is not a dependency | `runDlx`                                                            |
| a script name from package.json | `runPkgScript`                                                      |
| a package manager command       | `runNpm`, `runYarn`, `runPnpm`                                      |
| a file                          | `runFile`                                                           |
| a line of shell                 | `runBashCommand`, `runShCommand`, `runPwshCommand`, `runCmdCommand` |
| a line of JavaScript            | `runNodeCommand`                                                    |

Each has a synchronous twin, its name and `Sync`.
