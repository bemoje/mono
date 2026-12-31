# Coming from execa or child_process

The same task, before and after. Every example assumes that what it calls is imported from `@bemoje/run`.

## execa: a program

The same call. The options, the subprocess, the result and the error are execa's.

```ts
// const { stdout } = await execa('git', ['status', '--short'])
const { stdout } = await runProgram('git', ['status', '--short'])
```

## execa: template strings

`runProgram` has no template form. The arguments are an array.

```ts
// await execa`git commit -m ${message}`
const message = 'fix: a bug'
await runProgram('git', ['commit', '-m', message])
```

## execa: `preferLocal`

```ts
// await execa('eslint', ['src'], { preferLocal: true })
await runNpmBin('eslint', ['src'])
```

## execa: `execaNode` and `node: true`

```ts
// await execaNode('scripts/build.mjs', ['--prod'])
await runFile('scripts/build.mjs', ['--prod'])
```

Two defaults differ: a node child here does not get the flags of this process, and has no IPC channel unless you set `ipc: true`.

```ts
await runFile('worker.mjs', [], { ipc: true, nodeOptions: process.execArgv })
```

## execa: `shell: true`

Name the shell, and pass values as `args`.

```ts
// await execa('ls | wc -l', { shell: true })
await runBashCommand('ls | wc -l')
```

## execa: stdin

Execa pipes stdin by default; these functions close it. Ask for the pipe when you write to it.

```ts
// const subprocess = execa('cat'); subprocess.stdin.end('hello')
const child = runNodeCommand('process.stdin.pipe(process.stdout)', [], { stdin: 'pipe' })
child.stdin.end('hello')
await child
```

## execa: `killDescendants`

On by default.

```ts
// await execa('npm', ['run', 'dev'], { killDescendants: true, timeout: 5000 })
await runPkgScript('dev', [], { timeout: 5000, reject: false })
```

## execa: a missing program

Execa rejects with `ENOENT`, or on Windows with exit code 1 from cmd.exe. `runProgram` throws a `ProgramNotFoundError` before the start, the same everywhere.

```ts
try {
  await runProgram('no-such-program')
} catch (error) {
  console.error((error as Error).message) // The program no-such-program is not found on the PATH.
}
```

## child_process: `exec`

`exec` runs a string through the shell and gives the output in a callback.

```ts
// exec('git log -1 --format=%s', (error, stdout) => { ... })
const { stdout: subject } = await runProgram('git', ['log', '-1', '--format=%s'])
```

## child_process: `exec` with a pipe

```ts
// exec('git ls-files | wc -l', ...)
const { stdout: count } = await runBashCommand('git ls-files | wc -l')
```

## child_process: `execSync`

```ts
// const head = execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim()
const head = runProgramSync('git', ['rev-parse', 'HEAD']).stdout
```

## child_process: `spawn` with inherited output

```ts
// spawn('npm', ['run', 'build'], { stdio: 'inherit', shell: true })
await runPkgScript('build', [], { stdio: 'inherit' })
```

## child_process: `spawn` and listening to data

```ts
// const child = spawn('npm', ['run', 'build']); child.stdout.on('data', (chunk) => { ... })
for await (const line of runPkgScript('build')) {
  console.log(line)
}
```

## child_process: `spawn` and the exit code

`spawn` never throws for a bad exit code; you must listen for `close`. `runProgram` rejects, or with `reject: false` gives the code.

```ts
// child.on('close', (code) => { if (code !== 0) ... })
const { exitCode } = await runPkgScript('build', [], { reject: false })
```

## child_process: `fork`

```ts
// const worker = fork('worker.mjs'); worker.send({ task: 1 }); worker.on('message', ...)
const worker = runFile('worker.mjs', [], { ipc: true })
await worker.sendMessage({ task: 1 })
const reply = await worker.getOneMessage()
```

## child_process: `spawn` with `detached`

```ts
// const child = spawn('node', ['service.mjs'], { detached: true, stdio: 'ignore' }); child.unref()
const service = runFile('service.mjs', [], { detached: true, stdio: 'ignore' })
service.nodeChildProcess.unref()
```

## child_process: the `ChildProcess` itself

Still there, for anything these functions do not cover.

```ts
const child = runPkgScript('dev', [], { reject: false })
child.nodeChildProcess.on('spawn', () => console.log(`Started as ${child.pid}`))
```

## npm-run-all, concurrently

```ts
// concurrently "npm:dev:api" "npm:dev:web"
await Promise.all([
  runPkgScript('dev:api', [], { stdout: 'inherit', stderr: 'inherit' }),
  runPkgScript('dev:web', [], { stdout: 'inherit', stderr: 'inherit' }),
])
```

## cross-env

```ts
// cross-env NODE_ENV=production webpack
await runNpmBin('webpack', [], { env: { NODE_ENV: 'production' } })
```

## npx

```ts
// npx publint
await runDlx('publint')
```

## tree-kill, taskkill

```ts
// treeKill(child.pid)
const child = runPkgScript('dev', [], { reject: false })
child.kill() // the whole tree
```
