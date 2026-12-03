# Shell code: bash, sh, pwsh, cmd

A target for each shell, so the code means the same on every machine. Every example assumes `import { run } from '@bemoje/run'`.

## A pipe

Counting, sorting and filtering are one line in a shell.

```ts
const { stdout: todos } = await run({ bash: 'grep -r "TODO" src | wc -l' })
```

## The same on a machine without bash

PowerShell 7 runs on Windows, macOS and Linux.

```ts
const { stdout: todos } = await run({ pwsh: '(Get-ChildItem src -Recurse -File | Select-String "TODO").Count' })
```

## Pick the shell by the system

```ts
const isWindows = process.platform === 'win32'
const { stdout: free } = await run(
  isWindows ? { pwsh: '(Get-PSDrive C).Free' } : { bash: 'df --output=avail -B1 / | tail -n 1' }
)
```

## Several commands, stop at the first that fails

`{ bash }` runs with `-e -o pipefail`: the second line does not run when the first fails.

```ts
await run(
  {
    bash: `
    cd "$1"
    git pull --ff-only
    yarn install --immutable
  `,
  },
  ['apps/web']
)
```

## A failing part of a pipe

In plain bash, `false | cat` succeeds, because only the last part counts. Here it fails.

```ts
const { failed } = await run({ bash: 'curl --fail --silent https://example.com/missing | gunzip' }, [], {
  reject: false,
})
```

## Turn strict mode off for a line

A command whose failure is fine.

```ts
await run({
  bash: `
    grep -q "legacy" config.ini || echo "no legacy settings"
    set +e
    rm cache/*.tmp
    set -e
    echo "cache cleaned"
  `,
})
```

## Portable sh

A script that must also run on Alpine or BusyBox, where there is no bash.

```ts
await run({ sh: 'for name in "$@"; do mkdir -p "build/$name"; done' }, ['lib', 'app'])
```

## PowerShell that returns data

Let PowerShell make JSON, and parse it.

```ts
const { stdout } = await run({
  pwsh: 'Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 3 Name, Id | ConvertTo-Json -Compress',
})
const processes: { Name: string; Id: number }[] = JSON.parse(stdout)
```

## PowerShell with named parameters

```ts
await run(
  {
    pwsh: `
    param($Path, $Days)
    Get-ChildItem $Path -File |
      Where-Object LastWriteTime -lt (Get-Date).AddDays(-[int]$Days) |
      Remove-Item
  `,
  },
  ['logs', '30']
)
```

## PowerShell: an error stops the code

In plain PowerShell a failing cmdlet prints red text and the script goes on. Here it stops, and so does a program that exits with a code other than 0.

```ts
const { failed, stderr } = await run({ pwsh: 'Get-Item ./does-not-exist; "not reached"' }, [], { reject: false })
```

## PowerShell: let one command fail

```ts
await run({ pwsh: 'Remove-Item ./cache -Recurse -ErrorAction SilentlyContinue; "done"' })
```

## Windows things only cmd has

`mklink`, `assoc`, `ver` and friends are built into cmd.exe.

```ts
const { stdout: version } = await run({ cmd: 'ver' })
await run({ cmd: 'mklink /J node_modules_link node_modules' })
```

## Non-English text

Captured output of `{ pwsh }` and `{ cmd }` is UTF-8, so names with `æøå` come back right.

```ts
const { stdout } = await run({ pwsh: 'Get-ChildItem -Name' })
```

## Environment variables in shell code

```ts
await run({ bash: 'echo "Deploying $APP to $STAGE"' }, [], { env: { APP: 'shop', STAGE: 'staging' } })
await run({ pwsh: '"Deploying $env:APP to $env:STAGE"' }, [], { env: { APP: 'shop', STAGE: 'staging' } })
```

## A script file

A file runs as it is: `{ file }` adds no strict mode to it, because that would change what the script sees.

```ts
await run({ file: 'ops/backup.sh' }, ['--full'])
await run({ file: 'ops/backup.ps1' }, ['-Full'])
```

## Which bash on Windows

`{ bash }`, `{ sh }` and `.sh` files use the bash that comes with Git for Windows. The `bash` on a Windows PATH is often the launcher of WSL, which is another machine with other files. To run something in WSL, say so:

```ts
await run('wsl', ['--', 'ls', '/home'])
```

## A shell you name yourself

zsh, fish, nushell: start it as a program and pass the code as its argument.

```ts
await run('zsh', ['-c', 'print -l $1', 'zsh', 'a b'])
```
