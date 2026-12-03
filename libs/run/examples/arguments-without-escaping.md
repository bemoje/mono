# Arguments without escaping

Each value in `args` reaches the child exactly as you wrote it. You never quote, and you never paste a value into code. Every example assumes `import { run } from '@bemoje/run'`.

## A value with spaces

A file name or a commit message from a user.

```ts
await run('git', ['commit', '-m', 'fix: the parser reads empty files'])
await run('git', ['add', 'docs/release notes.md'])
```

## A value from a user that could be hostile

The value comes from a form, an issue title or a branch name. It cannot break out, because no shell reads it.

```ts
const branch = 'main; rm -rf /'
await run('git', ['checkout', branch]) // git gets one argument and says the branch does not exist
```

## A value that looks like a variable

Nothing expands `$HOME`, `%PATH%` or `*` in an argument.

```ts
const { stdout } = await run({ node: 'console.log(process.argv.slice(1))' }, ['$HOME', '%PATH%', '*.ts'])
// [ '$HOME', '%PATH%', '*.ts' ]
```

## A value for bash code

Read it as a positional parameter. Quote the parameter in the code (`"$1"`), as in any bash script.

```ts
const folder = "Bob's files"
const { stdout } = await run({ bash: 'ls -1 "$1" | wc -l' }, [folder])
```

## Many values for bash code

```ts
const files = ['a b.txt', "it's.txt", '$x.txt']
await run({ bash: 'for file in "$@"; do touch "$file"; done' }, files)
```

## A value for PowerShell code

Read it from `$args`.

```ts
const pattern = "it's *.log"
const { stdout } = await run({ pwsh: 'Get-ChildItem -Filter $args[0] | Measure-Object | ForEach-Object Count' }, [
  pattern,
])
```

## Named values for PowerShell code

With `param`, the values get names.

```ts
await run({ pwsh: 'param($Source, $Target) Copy-Item $Source $Target -Recurse' }, ['my docs', 'backup/my docs'])
```

## A value for JavaScript code

```ts
const { stdout } = await run({ node: 'const [name] = process.argv.slice(1); console.log(`hello ${name}`)' }, [
  "O'Brien",
])
```

## A value for cmd code

`cmd` takes no `args`, because cmd.exe cannot be given one safely. An environment variable works only for a value you control: cmd.exe reads what `%NAME%` holds as code, so `&` in it starts another command. For a value from outside, use `{ pwsh }` or `{ bash }`.

```ts
await run({ cmd: 'mkdir %TARGET%' }, [], { env: { TARGET: 'build\\out' } })
```

## What not to do

Building the code from a value is how injection happens.

```ts
const name = '"; rm -rf ~; echo "'
// Wrong: the value becomes code
// await run({ bash: `echo "${name}"` })

// Right: the value stays a value
await run({ bash: 'echo "$1"' }, [name])
```

## Arguments to a batch file

A `.cmd` or `.bat` file runs through cmd.exe. The arguments are escaped for it, so `&` and `%` arrive as written. A line break cannot be passed to a batch file.

```ts
await run({ file: 'tools/tag.bat' }, ['v1 & v2', '100%'])
```

## A list that is too long

Windows gives a process 32,767 characters of command line, and cmd.exe 8,191. `run` throws a clear error before the start when the line is longer. Split the list.

```ts
const files = Array.from({ length: 5000 }, (_, index) => `src/generated/file-number-${index}.ts`)
for (let start = 0; start < files.length; start += 500) {
  await run({ bin: 'prettier' }, ['--write', ...files.slice(start, start + 500)])
}
```
