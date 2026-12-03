# @bemoje/run

[execa](https://github.com/sindresorhus/execa) with targets: `run(target, args, options)` is `execa(file, args, options)`, with the same options, subprocess, result and errors. `args` are never escaped by the caller.

| Target | Starts |
| --- | --- |
| `'git'` | a program on the PATH, or a path |
| `{ file }` | by extension: `.js` node, `.ts` node with tsx, `.sh` bash, `.ps1` pwsh, else itself |
| `{ bin, of? }` | the bin of an installed package, with no .cmd shim and no shell between |
| `{ dlx, bin? }` / `{ script }` | a package that is not installed / a script, by the package manager of the repo |
| `{ bash }` / `{ sh }` | code, strict; on Windows by Git's bash |
| `{ pwsh }` | PowerShell 7 code, strict, UTF-8 |
| `{ cmd }` | cmd.exe code, Windows only, no args |
| `{ node }` | JavaScript code |

Where it differs from execa, for an option not set: `stdin: 'ignore'`; `nodeOptions: []`; ending the child ends its tree, on Windows hidden, by a job object that also holds what a process that is gone started (Git's bash). `ctrlC: 'child' | 'both' | 'parent'` says who gets Ctrl+C. A missing program, or a command line too long for Windows, throws before the start.

```ts
const { stdout } = await run('git', ['status', '--short'])
await run({ bash: 'ls "$1" | wc -l' }, ['my dir'])
await run({ file: 'build.ts' }, [], { stdout: 'inherit' })
```

Everything else: [execa's docs](https://github.com/sindresorhus/execa/tree/main/docs).

## Exports

<!-- EXPORTS_START -->

- [**run**](./src/run.ts): Starts a target with execa: the options (and `ctrlC`), the subprocess, the result and the error are execa's. Where it differs from execa, for an option the caller did not set: - `stdin` is `'ignore'` unless `stdin`, `stdio`, `input` or `inputFile` is given. - A node child gets `nodeOptions: []`, not this process's. - Ending the child ends every process it started (`killDescendants`), on Windows hidden, also when this process ends and for what the child left running after it exited. Elsewhere only the child for a `ctrlC` of `'child'` or `'both'`: execa's `killDescendants` needs a process group of its own.
- [**runSync**](./src/runSync.ts): Starts a target with `execaSync`, as `run` does with execa, where execa's synchronous methods have the option. The child is not ended with its tree, and off Windows it is always in the process group of this process: Ctrl+C reaches it (`'both'` by default, `'parent'` is an error).

<!-- EXPORTS_END -->
