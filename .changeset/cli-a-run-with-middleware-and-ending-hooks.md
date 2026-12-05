---
'@bemoje/cli': major
---

The run of a command is rebuilt, and can be extended with middleware.

- New: `cmd.use((ctx, next) => ...)` adds a middleware around the work of a command and of every command below it: its option hooks and its action. Not calling `next()` ends the run. It does not run for `--help`, `--version` or an invalid command line.
- `addOptionHook(name, action, { ends: true })` makes a hook that ends the run, as `--help` does: it runs in place of everything else, also on an invalid command line, and its option is listed under `Command Options:`. A hook no longer ends the run by setting `process.exitCode`, and the source text of a hook is no longer read to group its option.
- A hook runs only when its option is named on the command line, not for a default or an environment value, and no longer when the command line is invalid.
- `execute()` prints nothing of its own: the `[START]` and `[DONE]` lines are gone, so `--version` prints the version alone. To get them back: `cmd.use((ctx, next) => timer(ctx.name, () => next()))` with `timer` of `@bemoje/node`.
- `process.exitCode` is never read, and set only to 1 after validation errors. `--help` and `--version` no longer set it to 0.
- `path` of the parse result and of the context holds the root first (it was reversed from two levels down), and `argv` holds the words as they were written.
- `hooks` of the parse result holds `{ name, action, ends }` of each hook whose option was given. The type `HookPredicate` is removed, and the new types `RunContext` and `Middleware` are exported.
