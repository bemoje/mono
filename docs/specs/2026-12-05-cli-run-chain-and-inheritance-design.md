# @bemoje/cli 7: a run that can be extended, and inheritance that is looked up

Design of 2026-12-05, from the review of `libs/cli` of that day. Built on its own branch in its own worktree.

## Why

A command can be extended in one way: a hook on an option. It has one trigger (the option has a value), one place (before the action), and it stops the run by setting `process.exitCode`, a global that anything else may have set. Work that belongs to a whole command tree (timing, setup, a guard) has no place, so `execute()` hard-wires a timer, and devkit and the playground read the parse result with casts to find out what would run.

What a subcommand inherits is copied when it is created, so whatever the parent gets later never reaches it. And `execute()` prints `[START]` and `[DONE]` lines on stdout around everything, so `yarn dk --version` prints three lines and `yarn dk repo --json` is not JSON.

Each of the eleven bugs listed below was confirmed against the source.

## Goals

1. Work that belongs to a command tree is declared once, as middleware, and reaches every subcommand.
2. A hook says itself whether it ends the run. No global is read to find out.
3. Options, hooks, middleware and help settings are looked up through the ancestors when they are needed. The order of definition does not matter.
4. The stdout of a command holds what the command prints, and nothing else.
5. The bugs below are fixed, each with a test that fails first.

## Not goals

- No new features for options and arguments: a `parse` function, option `choices` in the type, long-only options, "did you mean", shell completion, `conflicts` and `implies`, the words after `--` on their own. Each can be added later in a minor: none needs a break that is made here.
- No change to how argv is read, apart from the bugs listed.
- No injectable output. Help and version print with `console.log`, errors with the logger. Whoever wants another output reads the parse result and does not call `execute()`.
- The exported types stay, apart from those named here.

## What would make this a failure even if it works

- A hook or a middleware with a side effect runs for `--help` or on an invalid command line.
- `await cli.parseArgv().execute()` is no longer all that a simple command line needs: help when asked, errors and exit code 1 on bad input.
- The type of `args`, `opts` or the result of `execute()` gets weaker.
- A devkit command behaves differently, other than: its stdout is clean, and `[START]` and `[DONE]` are on stderr.
- Starting devkit gets slower.

## The ways that were considered

**The run**

- Events. Rejected: an emitter does not wait for an async listener, and a listener can neither stop the run nor wrap it.
- Named moments (`preAction`, `postAction`). Rejected: timing or try/finally needs two of them and a shared variable, and stopping needs a convention again.
- Middleware around everything, help and errors included. Rejected: every middleware would have to look for help and errors before doing its work, which is bug 2 made permanent. What has to be around everything can be written around `execute()` by the caller.
- Middleware around the work only. Chosen.

**Inheritance**

- Keep the copy and push every later change down to the descendants. Rejected: every change needs its own propagation, and replaced built-ins make it intricate.
- Look up through the ancestors. Chosen.

## The design

### 1. What a run is

`execute()` goes through these, in this order:

1. **Debug.** The built-in `--debug`, when given, prints the command and the parsed data with `ctx.logger.debug`, and the run goes on.
2. **An ending hook.** The first hook with `ends` whose option was given runs, in the order of step 4, and the run is over. Errors do not prevent it: `--help` works on an incomplete command line.
3. **Errors.** Each is printed in red with `ctx.logger.error`, `process.exitCode` is set to 1, and the run is over.
4. **Middleware**, of the root first and down to the command, each command's in the order added. Innermost:
5. **Hooks** without `ends` whose option was given, in the same order.
6. **The action.** A command without one prints its help.

- `execute()` gives what the action returned, or undefined when the run was over before it. Its type is as today.
- The library never reads `process.exitCode`, and sets it only in step 3. Help and version no longer set it to 0.
- `execute()` no longer runs inside `timer`, and prints nothing of its own.

### 2. Middleware

```ts
type Middleware<O> = (ctx: RunContext<Arguments, O>, next: () => Promise<unknown>) => unknown
cmd.use(fn: Middleware<O>): this
```

- `next()` runs what is inside and resolves to what the action returned. A middleware that does not call it ends the run, and `execute()` gives undefined.
- What a middleware returns is awaited and otherwise ignored. What it throws leaves `execute()`.
- A second call of `next()` throws.

### 3. Option hooks

```ts
cmd.addOptionHook(name, action, { ends?: boolean }): this
```

- A hook runs when its option is named in argv and not negated (`--no-x`). A default or an `env` value does not run it. An optional variadic option given without values does.
- `ends: true` makes it step 2. It also gives the option the group `Command Options:` when it has none. The source text of the hook is no longer read.
- `--help` and `--version` are ending hooks. An option of the user's with the same long name still replaces one.
- `HookDefinition` is `{ name, action, ends }`. `HookPredicate` is removed.
- `hooks` of the parse result holds the hooks whose option was given, in the order of the run. `hooks.some((h) => h.name === 'help')` keeps working.

### 4. The context

One type, `RunContext<A, O, Subs>`, in `src/types/RunContext.ts`, replaces the three copies in `ActionHandler`, `HookActionHandler` and `HookPredicate`: `{ path, name, argv, args, opts, errors?, cmd, logger }`.

- `logger` is `createLogger` of the path and the name, as the timer made it.
- `errors` can be set only for the debug step and an ending hook.
- `path` holds the names of the ancestors with the root first (bug 11).
- `argv` holds the words as they were written, without the names of the subcommands.

### 5. Inheritance by lookup

- `cmd.options` holds the options added to that command. `getCommandOptions(cmd)`, a new export in `src/getCommandOptions.ts`, gives the options that apply to it: those of the root first, then of each command down to it. Nothing is cached.
- A built-in option gives way. An option with its long name replaces it, and an option with its short flag leaves it its long name only, whichever of the two was added first. Of two built-ins (`setVersion` on two levels) the nearer one counts. `Option` gets `builtin?: boolean` for this, which `addOption` does not accept, and the `WeakSet` goes.
- Between two options of which neither is built-in, a shared long name or short flag is an error, as today. `addOption` now throws for it against the ancestors and against the descendants.
- Parsing, validation, `findOption`, `findSubcommandIndex` and `Help` read `getCommandOptions`.
- A hook belongs to the option it was added for. It runs for every command that has that option: the command it was added on and its descendants, until one of them replaces the option.
- A subcommand's `opts` type holds the parent's options defined before it was created. One added later is there when it runs, and not in the type. The type never promises what is not there.

### 6. Help

- The methods of `Help` lose `@lazyProp` and compute each time. `@bemoje/decorators` is no longer a dependency of the lib.
- `renderHelp()` makes a new `Help` each time, with the factory of the command or its nearest ancestor: `setHelp(create: (cmd: ICommand) => Help): this`, by default `new Help(cmd)`.
- `helpConfiguration(cb)` keeps the callback. `renderHelp()` calls the callbacks of the root first and down to the command, on the new `Help`. So a setting of the root reaches every subcommand, and a later one wins.
- The protected `help` getter is removed.

### 7. The smaller changes

- **Aliases.** A generated alias gives way to a name or an alias given by hand: after `build-project`, `command('bp')` takes `bp` and `build-project` has no alias. A clash with a name or an alias given by hand throws as today, and the message names the path in order (`g bp`).
- **`setName` is removed.** A name is given to the constructor or to `command()`. A subcommand's name is its key in `commands` and in the type, and cannot follow a rename.
- **`createSubcommand` is removed.** Subclassing `Command` is not supported: a chained call gives a `Command`, not the subclass. A command is extended with middleware, hooks and `setHelp`.
- **`env`** is read when argv is parsed, not when the option is defined, and `flags` and `required` are not rewritten. A value comes from argv, then from the variable, then from `defaultValue`. A required option whose variable is set is not missing. A boolean is true for `true`, `t`, `yes`, `y` and `1` in any case. A variadic value is split at commas, trimmed, without empty parts. The value is checked against `choices`.
- The check at `Command.ts:331` stays. The review called it unreachable, which was wrong: a required argument given a default value past the types reaches it, and a test holds it.

### 8. The logger of @bemoje/node

`start` and `done` of `createLogger` print with `console.error`. They are status lines, and on stdout they end up in what a command is piped into. `timer` is unchanged.

### 9. The consumers

devkit:

- `cli.ts` gets one middleware on the root that runs `next()` inside `timer`, with the name and description `execute()` used. `[START]` and `[DONE]` are printed as today, on stderr, and not for help, version or errors.
- The two hooks of `config` get `{ ends: true }`, and their functions no longer set `process.exitCode`.
- `runCli` finds help and version in `parsed.hooks` by name, without the cast of `opts`.
- `runInteractive2` reads `getCommandOptions(selectedCmd)`.

playground: `Command.example.ts` follows the new API. `commandParser.ts` needs no change.

README of the lib: a section on middleware, the hooks and help sections rewritten, the sentence on aliases corrected (it still promises a fallback of two letters).

Changesets: `@bemoje/cli` major, `@bemoje/node` patch, `@bemoje/devkit` patch.

### 10. Bugs to fix

Each with a test that fails first. The numbers in brackets are the parts of the design that fix it.

1. `--version`, `--help` and every action are printed between `[START]` and `[DONE]` on stdout (1, 8, 9).
2. A hook runs although the command line is invalid: `a --clean` without its `<file>` (1).
3. With `process.exitCode` already set, any hook makes the action not run (1).
4. A hook runs for a `defaultValue` or an `env` value on every run (3).
5. An option, a hook or `setVersion` added to a parent after a subcommand is unknown to it: `c sub -v`, `c -v sub` and `c sub -V` are `Unknown option` (5).
6. An option is grouped by a match on the hook's source text, which an async wrapper or a minified bundle does not match. The heading lacks its colon (3).
7. After the first render, the help shows neither a new option nor a changed setting (6).
8. Help settings of the root do not reach a subcommand, and a `Help` of one's own cannot be given (6).
9. A generated alias blocks a later command of that name (7).
10. `setName` returns nothing, and on a subcommand leaves the old key (7).
11. `path` is in the wrong order from two levels down: `devkit repo tags` gives `['repo', 'devkit']`, and its log lines say `repo devkit tags` (4).

## Order

Each step ends with `yarn prepush` passing and a commit. An existing test changes only where this design changes what it asserts.

1. Inheritance by lookup (5), with bug 5.
2. The run: context, hooks, middleware, no timer (1 to 4), the logger (8) and the consumers (9), with bugs 1 to 4, 6 and 11.
3. Help (6), with bugs 7 and 8.
4. The smaller changes (7), with bugs 9 and 10.
5. The README and the changesets.

## How it is checked at the end

- `yarn prepush` passes.
- `yarn dk --version` prints one line on stdout.
- The stdout of `yarn dk repo --json` parses as JSON, and its stderr has `[START]` and `[DONE]`.
- `yarn dk repo tags --help` lists the options of the root, and its log lines say `devkit repo tags`.
- `Command.typings.test.ts` passes with no change other than for the removed types.
- devkit start time, before and after.
