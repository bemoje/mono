# Functions (F1-F4, G30, G34)

## F1: At most three arguments

More than three, and the function does too much or its arguments are one thing: an object with a type.

```ts
// Bad
function validate(args, values, argDefs, optionDefs, rawNames, invalid) {}

// Good: what was read is one thing
function findCommandLineErrors(cmd: ICommand, line: CommandLine) {}
```

## F2: What was passed is not changed

Return the result. Do not fill in or change what was passed, also not an options object to set its defaults.

```ts
// Bad: fills in `counts`
function countExtensions(fspaths: string[], counts: Record<string, number>): void {}

// Good
function countExtensions(fspaths: readonly string[]): Record<string, number> {}

// Bad: the caller's options are changed
function walk(dirpath: string, options: WalkOptions) {
  options.depth ??= 1
}

// Good
function walk(dirpath: string, options: WalkOptions) {
  const { depth = 1 } = options
}
```

Where it is kept for speed, as an index that is built in one array by many walks, the name says it (N7): `addFilesOfPATH(..., PATHS)`.

## F3: No flag arguments

A boolean argument that picks a behaviour means two functions.

```ts
// Bad
printStats(stats, true)

// Good: two functions, or an option with a name
printStatsAsJson(stats)
printStats(stats, { json: true })
```

An options object with named booleans is fine. A lone positional boolean is not.

## F4: No dead functions

One that nothing calls is deleted, not kept for later: git has it. `yarn dk tasks knip` finds them.

## G30: One thing

A function does one thing when no part of it can be taken out as a function with a name that is not a repeat of its own. Reading, checking and building a result are three things.

```ts
// Good: the steps, each a function
const argv = this.markEndOfOptions(words)
const line = readCommandLine(this, argv)
const errors = findCommandLineErrors(this, line)
```

## G34: One level of abstraction

The statements of a function are of one level: all steps, or all detail. A loop over tokens does not stand beside a call that runs the command.

Guard clauses and an early return, not nesting:

```ts
// Bad
if (history) {
  if (fs.existsSync(filepath)) {
    restore(filepath)
  }
}

// Good
if (!history || !fs.existsSync(filepath)) {
  return
}
restore(filepath)
```

## Where the repo decides

- A helper stays in the file that uses it, not exported. Used by more files, or in need of a test of its own: a file of its own in a folder of `src/` other than `types/` (README, Import/Export Patterns).
- Not a helper for one plain line: inline it.
