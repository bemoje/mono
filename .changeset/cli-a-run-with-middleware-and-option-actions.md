---
'@bemoje/cli': major
---

The run of a command is rebuilt: an option can carry an action, and a command can be extended with middleware.

- Removed: the built-in `--debug` (`-D`), which printed the command and what was parsed. Add an option of your own where you want one.
- Removed: `addOptionHook`, and the types `HookActionHandler`, `HookDefinition` and `HookPredicate`.
- New: `addOption(flags, { action })`. The action of an option runs in place of the action of the command when the option is named on the command line and not negated, also when the command line is invalid, as `--help` and `--version` do. A default or an environment value does not run it. What it returns is what `execute()` gives. Its type is `OptionActionHandler`.
- New: `cmd.use((ctx, next) => ...)` adds a middleware around the action of a command and of every command below it. Not calling `next()` ends the run. It does not run for the action of an option or an invalid command line. Work that an option switches on before the action goes in a middleware: `if (ctx.opts.clean) await clean()`.
- `optionAction` of the parse result is `{ name, action }` of the option given whose action will run, if any. It replaces `hooks`.
- New: `cmd.logger`, which `ctx.logger` gives: `console`, unless a logger is set on the command or on an ancestor (`setLogger`, or `cmd.logger = ...`). A logger is any object with `log`, `info`, `warn`, `error` and `debug`, the new type `ConsoleLike`. The help, the version and the errors are printed with it. It was a logger of `@bemoje/node` named by the command, and `@bemoje/cli` no longer depends on `@bemoje/node`.
- `execute()` prints nothing of its own: the `[START]` and `[DONE]` lines are gone, so `--version` prints the version alone. To get them back: `cmd.use((ctx, next) => timer(ctx.name, () => next()))` with `timer` of `@bemoje/node`.
- `process.exitCode` is never read, and set only to 1 after validation errors. `--help` and `--version` no longer set it to 0.
- `path` of the parse result and of the context holds the root first (it was reversed from two levels down), and `argv` holds the words as they were written.
- The new types `RunContext`, `Middleware`, `OptionActionHandler` and `ConsoleLike` are exported.
