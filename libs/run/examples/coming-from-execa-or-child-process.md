# Coming from execa or child_process

The same task, before and after. Every example assumes `import { run, runSync } from '@bemoje/run'`.

## execa: a program

The same call. The options, the subprocess, the result and the error are execa's.

```ts
// const { stdout } = await execa('git', ['status', '--short'])
const { stdout } = await run('git', ['status', '--short'])
```

## execa: template strings

`run` has no template form. The arguments are an array.

```ts
// await execa`git commit -m ${message}`
const message = 'fix: a bug'
await run('git', ['commit', '-m', message])
```

## execa: `preferLocal`

```ts
// await execa('eslint', ['src'], { preferLocal: true })
await run({ bin: 'eslint' }, ['src'])
```

## execa: `execaNode` and `node: true`

```ts
// await execaNode('scripts/build.mjs', ['--prod'])
await run({ file: 'scripts/build.mjs' }, ['--prod'])
```

Two defaults differ: a node child of `run` does not get the flags of this process, and has no IPC channel unless you set `ipc: true`.

```ts
await run({ file: 'worker.mjs' }, [], { ipc: true, nodeOptions: process.execArgv })
```

## execa: `shell: true`

Name the shell, and pass values as `args`.

```ts
// await execa('ls | wc -l', { shell: true })
await run({ bash: 'ls | wc -l' })
```

## execa: stdin

Execa pipes stdin by default; `run` closes it. Ask for the pipe when you write to it.

```ts
// const subprocess = execa('cat'); subprocess.stdin.end('hello')
const child = run({ node: 'process.stdin.pipe(process.stdout)' }, [], { stdin: 'pipe' })
child.stdin.end('hello')
await child
```

## execa: `killDescendants`

On by default.

```ts
// await execa('npm', ['run', 'dev'], { killDescendants: true, timeout: 5000 })
await run({ script: 'dev' }, [], { timeout: 5000, reject: false })
```

## execa: a missing program

Execa rejects with `ENOENT`, or on Windows with exit code 1 from cmd.exe. `run` throws before the start, the same everywhere.

```ts
try {
  await run('no-such-program')
} catch (error) {
  console.error((error as Error).message) // The program no-such-program is not found on the PATH.
}
```

## child_process: `exec`

`exec` runs a string through the shell and gives the output in a callback.

```ts
// exec('git log -1 --format=%s', (error, stdout) => { ... })
const { stdout: subject } = await run('git', ['log', '-1', '--format=%s'])
```

## child_process: `exec` with a pipe

```ts
// exec('git ls-files | wc -l', ...)
const { stdout: count } = await run({ bash: 'git ls-files | wc -l' })
```

## child_process: `execSync`

```ts
// const head = execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim()
const head = runSync('git', ['rev-parse', 'HEAD']).stdout
```

## child_process: `spawn` with inherited output

```ts
// spawn('npm', ['run', 'build'], { stdio: 'inherit', shell: true })
await run({ script: 'build' }, [], { stdio: 'inherit' })
```

## child_process: `spawn` and listening to data

```ts
// const child = spawn('npm', ['run', 'build']); child.stdout.on('data', (chunk) => { ... })
for await (const line of run({ script: 'build' })) {
  console.log(line)
}
```

## child_process: `spawn` and the exit code

`spawn` never throws for a bad exit code; you must listen for `close`. `run` rejects, or with `reject: false` gives the code.

```ts
// child.on('close', (code) => { if (code !== 0) ... })
const { exitCode } = await run({ script: 'build' }, [], { reject: false })
```

## child_process: `fork`

```ts
// const worker = fork('worker.mjs'); worker.send({ task: 1 }); worker.on('message', ...)
const worker = run({ file: 'worker.mjs' }, [], { ipc: true })
await worker.sendMessage({ task: 1 })
const reply = await worker.getOneMessage()
```

## child_process: `spawn` with `detached`

```ts
// const child = spawn('node', ['service.mjs'], { detached: true, stdio: 'ignore' }); child.unref()
const service = run({ file: 'service.mjs' }, [], { detached: true, stdio: 'ignore' })
service.nodeChildProcess.unref()
```

## child_process: the `ChildProcess` itself

Still there, for anything `run` does not cover.

```ts
const child = run({ script: 'dev' }, [], { reject: false })
child.nodeChildProcess.on('spawn', () => console.log(`Started as ${child.pid}`))
```

## npm-run-all, concurrently

```ts
// concurrently "npm:dev:api" "npm:dev:web"
await Promise.all([
  run({ script: 'dev:api' }, [], { stdout: 'inherit', stderr: 'inherit' }),
  run({ script: 'dev:web' }, [], { stdout: 'inherit', stderr: 'inherit' }),
])
```

## cross-env

```ts
// cross-env NODE_ENV=production webpack
await run({ bin: 'webpack' }, [], { env: { NODE_ENV: 'production' } })
```

## npx

```ts
// npx publint
await run({ dlx: 'publint' })
```

## tree-kill, taskkill

```ts
// treeKill(child.pid)
const child = run({ script: 'dev' }, [], { reject: false })
child.kill() // the whole tree
```
