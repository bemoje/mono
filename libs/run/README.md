# @bemoje/run

[execa](https://github.com/sindresorhus/execa) with targets: `run(target, args, options)` is `execa(file, args, options)`, with the same options, subprocess, result and errors.

| Target | Starts |
| --- | --- |
| `'git'` | a program, as execa does |
| `{ node: file }` / `{ ts: file }` | a JavaScript file by node / a TypeScript file by node with tsx |
| `{ bin, of? }` | the bin of an installed package, with no .cmd shim and no shell between |
| `{ dlx, bin? }` / `{ script }` | a package that is not installed / a script, by the package manager of the repo |
| `{ shell: line }` | a command line, by the shell |

Where it differs from execa, for an option not set: `stdin: 'ignore'`; `nodeOptions: []` for a node child; ending the child ends every process it started (`killDescendants`), on Windows without a window, unless the child reads the terminal, which then gets Ctrl+C itself.

```ts
const { stdout } = await run('git', ['status', '--short'])
await run({ bin: 'prettier' }, ['--check', '.'], { stdout: 'inherit' })
for await (const line of run({ script: 'dev' })) console.log(line)
```

Everything else: [execa's docs](https://github.com/sindresorhus/execa/tree/main/docs).

## Exports

<!-- EXPORTS_START -->
<!-- EXPORTS_END -->
