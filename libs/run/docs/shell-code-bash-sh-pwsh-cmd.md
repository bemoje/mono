# Shell code: bash, sh, pwsh, cmd

A function for each shell, so the code means the same on every machine. Every example assumes that what it calls is imported from `@bemoje/run`.

## A pipe

Counting, sorting and filtering are one line in a shell.

```ts
const { stdout: todos } = await runBashCommand('grep -r "TODO" src | wc -l')
```

## The same on a machine without bash

PowerShell 7 runs on Windows, macOS and Linux.

```ts
const { stdout: todos } = await runPwshCommand('(Get-ChildItem src -Recurse -File | Select-String "TODO").Count')
```

## Pick the shell by the system

```ts
const isWindows = process.platform === 'win32'
const { stdout: free } = isWindows
  ? await runPwshCommand('(Get-PSDrive C).Free')
  : await runBashCommand('df --output=avail -B1 / | tail -n 1')
```

## Several commands, stop at the first that fails

`runBashCommand` runs with `-e -o pipefail`: the second line does not run when the first fails.

```ts
await runBashCommand(
  `
    cd "$1"
    git pull --ff-only
    yarn install --immutable
  `,
  ['apps/web']
)
```

## A failing part of a pipe

In plain bash, `false | cat` succeeds, because only the last part counts. Here it fails.

```ts
const { failed } = await runBashCommand('curl --fail --silent https://example.com/missing | gunzip', [], {
  reject: false,
})
```

## Turn strict mode off for a line

A command whose failure is fine.

```ts
await runBashCommand(`
    grep -q "legacy" config.ini || echo "no legacy settings"
    set +e
    rm cache/*.tmp
    set -e
    echo "cache cleaned"
  `)
```

## Portable sh

A script that must also run on Alpine or BusyBox, where there is no bash.

```ts
await runShCommand('for name in "$@"; do mkdir -p "build/$name"; done', ['lib', 'app'])
```

## PowerShell that returns data

Let PowerShell make JSON, and parse it.

```ts
const { stdout } = await runPwshCommand(
  'Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 3 Name, Id | ConvertTo-Json -Compress'
)
const processes: { Name: string; Id: number }[] = JSON.parse(stdout)
```

## PowerShell with named parameters

```ts
await runPwshCommand(
  `
    param($Path, $Days)
    Get-ChildItem $Path -File |
      Where-Object LastWriteTime -lt (Get-Date).AddDays(-[int]$Days) |
      Remove-Item
  `,
  ['logs', '30']
)
```

## PowerShell: an error stops the code

In plain PowerShell a failing cmdlet prints red text and the script goes on. Here it stops, and so does a program that exits with a code other than 0.

```ts
const { failed, stderr } = await runPwshCommand('Get-Item ./does-not-exist; "not reached"', [], { reject: false })
```

## PowerShell: let one command fail

```ts
await runPwshCommand('Remove-Item ./cache -Recurse -ErrorAction SilentlyContinue; "done"')
```

## Windows things only cmd has

`mklink`, `assoc`, `ver` and friends are built into cmd.exe.

```ts
const { stdout: version } = await runCmdCommand('ver')
await runCmdCommand('mklink /J node_modules_link node_modules')
```

## Non-English text

Captured output of `runPwshCommand` and `runCmdCommand` is UTF-8, so names with `æøå` come back right.

```ts
const { stdout } = await runPwshCommand('Get-ChildItem -Name')
```

## Environment variables in shell code

```ts
await runBashCommand('echo "Deploying $APP to $STAGE"', [], { env: { APP: 'shop', STAGE: 'staging' } })
await runPwshCommand('"Deploying $env:APP to $env:STAGE"', [], { env: { APP: 'shop', STAGE: 'staging' } })
```

## A script file

A file runs as it is: `runFile` adds no strict mode to it, because that would change what the script sees.

```ts
await runFile('ops/backup.sh', ['--full'])
await runFile('ops/backup.ps1', ['-Full'])
```

## Which bash on Windows

`runBashCommand`, `runShCommand` and `.sh` files use the bash that comes with Git for Windows. The `bash` on a Windows PATH is often the launcher of WSL, which is another machine with other files. To run something in WSL, say so:

```ts
await runProgram('wsl', ['--', 'ls', '/home'])
```

## A shell you name yourself

zsh, fish, nushell: start it as a program and pass the code as its argument.

```ts
await runProgram('zsh', ['-c', 'print -l $1', 'zsh', 'a b'])
```
