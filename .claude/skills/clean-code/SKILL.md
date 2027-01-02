---
name: clean-code
description: Use when writing, changing, editing, testing, organizing files, naming, reviewing or refactoring TypeScript in this repo. The Clean Code rules as this repo keeps them, with a section for each group.
---

# Clean code

The rules of `Robert C. Martin`'s `Clean Code` principles, adapted for TypeScript, by his ids. Each group has its section below, in full, with what the rule means and an example. Where the README or CLAUDE.md says otherwise, they win, and the section says where.

## How to use it

- Writing or changing code: keep the rules, and say nothing of it.
- Leave what you touch cleaner than it was, within what you change. A cleanup beyond it: report it, and it is fixed in the work at hand or in a work of its own (CLAUDE.md, Left open).
- Refactoring changes no behaviour: the tests pass before and after, unchanged.
- Not a helper for one plain line, and not a rule kept where it makes the code harder to read: say which, and why not.

## Names (N1-N7)

### N1: Descriptive names

A name says what the thing is. One that needs a comment to be understood is the wrong name.

```ts
// Bad
const d = 600_000
function proc(list: string[]) {}

// Good
const REINDEX_AFTER_MS = 600_000
function countFileTypes(fspaths: string[]) {}
```

### N2: At the level of abstraction of what is named

The name says what it is for the caller, not how it is made.

```ts
// Bad: the structure
function getMapOfNameToCount() {}

// Good: the idea
function countFileTypes() {}
```

### N3: The standard word, where there is one

The name of a design pattern, of the domain, or the word the repo already uses for the idea. Here: `fspath`, `dirpath`, `filepath`; `Strategy` for a strategy; `is`/`has` for a boolean. One word for one idea: not `fetch`, `get` and `load` for the same thing.

### N4: Unambiguous

```ts
// Bad: of what, to what?
function rename(source: string, target: string) {}

// Good
function renameFile(oldPath: string, newPath: string) {}
```

A boolean reads as a statement: `isGiven`, `hasSubcommands`, not `flag` or `check`.

### N5: As long as the scope is wide

```ts
// Good: three lines of scope
const total = counts.reduce((sum, n) => sum + n, 0)

// Bad: used by a whole file
const MAX = 25

// Good
const MAX_FILES_TO_OPEN = 25
```

### N6: No type, scope or owner encoded in the name

```ts
// Bad
const strName = 'config'
const arrPaths: string[] = []

// Good
const name = 'config'
const paths: string[] = []
```

Nor the name of what holds it:

```ts
// Bad
type Workspace = { workspaceName: string; workspaceDir: string }

// Good
type Workspace = { name: string; dir: string }
```

No `I` in front of a new interface. `ICommand`, `IHelp`, `IFunctionSpyStrategy` and `IAsyncDependencyQueueOptions` are from before and stay.

### N7: A side effect is in the name

```ts
// Bad: also writes the file when there is none
function getConfig(): Config {}

// Good: `load` is the repo's word for read, fill in the defaults and save
function loadConfig(): Config {}
```

A function that changes what it is given, writes a file or sets the exit code says so: `saveSchema`, `addFilesOfPATH`, `markEndOfOptions`.

## Functions (F2-F4, G30, G34)

### F2: What was passed is not changed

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

Where it is kept for speed, as an index that is built in one array by many walks, the name says it (N7): `addFilesOfPATH(build)`.

### F3: No flag arguments

A boolean argument that picks a behaviour means two functions.

```ts
// Bad
printStats(stats, true)

// Good: two functions, or an option with a name
printStatsAsJson(stats)
printStats(stats, { json: true })
```

An options object with named booleans is fine. A lone positional boolean is not: ESLint fails on one beside other parameters (`bemoje/no-positional-boolean`). A boolean of an options object is optional, false when left out and named for what it switches on (`hideFromConfig?: boolean`, not `configurable: false`), as `bemoje/boolean-option-off-by-default` requires.

### F4: No dead functions

One that nothing calls is deleted, not kept for later: git has it. Knip finds them ([README, Gates](../../../README.md#gates)).

### G30: One thing

A function does one thing when no part of it can be taken out as a function with a name that is not a repeat of its own. Reading, checking and building a result are three things.

```ts
// Good: the steps, each a function
const argv = this.markEndOfOptions(words)
const line = readCommandLine(this, argv)
const errors = findCommandLineErrors(this, line)
```

### G34: One level of abstraction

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

### Where the repo decides (functions)

- Where a helper stays, and when it gets a file of its own: [README, Exports](../../../README.md#exports).
- Not a helper for one plain line: inline it.

## General (G, S, E, TS)

### G3: Boundary conditions are handled

Nothing, one, the last, too many, not there. Do not trust that it works: write the test (T5).

### G4: No safety overridden

A cast, a `!` or `as never` turns a check off. Where the reason it holds is not plain from the line, a comment says why; tests are free of this. A skipped test says why in its name (T4). A disabled lint rule turns a check off too, for one line and by its name (`eslint-disable-next-line <rule>`): it needs a reason only where the message of the rule asks for one.

```ts
// there is one: the index is of a word that names it
const sub = findCommand(this, words[subIndex])!
```

### G5: Said once

The same logic, number or text in two places is one function or one constant. A copy is a change that will be made in one place only.

Once is about one piece of knowledge, not about code that looks alike: two pieces that change for different reasons stay two. A wrong shared function is worse than a copy.

```ts
// Bad: the rule in the prompt and again in the config check
const twice = chosen.filter(isClipboardAction).length > 1

// Good: one function that both call
const problem = actionsProblem(chosen, count)
```

### G8: A small public interface

Export what the users need and no more. `protected` and an export are promises: a helper is neither.

### G9: No dead code

A branch that cannot run, a variable that is not read, an import that is not used: deleted. ESLint fails on an unused variable or import, in tests too.

### G10: Declared where it is used, a helper below its caller

A variable not at the top of the function, lines before its first use. A helper of a file below the function that first calls it, so the file reads from the top down: the export first, then its steps in the order they are called. ESLint fails on a helper above its caller, and moves it (`bemoje/helper-below-caller`).

### G11: Consistent

What is done one way in the repo is done that way: the same word, the same order of arguments, the same shape of file.

### G16: No obscured intent

Clear before clever. A dense expression gets a name (G19) or a function.

```ts
// Bad
return a[1] === false ? 1 : b[1] === false ? -1 : a[1] === true ? 1 : b[1] === true ? -1 : 0

// Good: the same, under a name that says it
sort(values, valuesBeforeFlags)
```

### G19: Explanatory variables

A part of an expression that is not plain gets a name.

```ts
// Bad
if (given.has(name) && values[name] !== false && action) {
}

// Good
const isGiven = given.has(name) && values[name] !== false
if (action && isGiven) {
}
```

### G23: A type that decides, not a chain of `if`

A chain of `if` on a kind, that grows with each kind, is a table by the kind or an interface with an implementation each. Here: a record by a union of literals, or a Strategy (`JsonFileStore`).

```ts
// Bad
if (action === 'print') {
} else if (action === 'copyPaths') {
} else if (action === 'openInEditor') {
}

// Good
const RUN: Record<SearchAction, (fspaths: string[]) => Promise<void>> = { print, copyPaths, openInEditor }
await RUN[action](fspaths)
```

Two or three cases that will not grow stay an `if`.

### G25: Named constants

A number or a text that means something has a name, beside what it is about.

```ts
// Bad
if (fspaths.length > 25) {
}

// Good
const MAX_FILES_TO_OPEN = 25
```

### G28: Named conditions

```ts
// Bad
if (!open || Date.now() - builtAt > config.reindexAfterMinutes * 60_000) {
}

// Good
if (isIndexOutdated(config, dirpath)) {
}
```

### G29: Positive conditions

`if (isValid)`, not `if (!isInvalid)`. A guard clause that leaves early is the exception.

### G31: Order that matters is in the code

When one step must come before another, the second takes what the first returns, so that they cannot be swapped.

```ts
// Bad: nothing says that the schema must be saved first
this.saveSchema()
this.load()

// Good
const line = readCommandLine(this, argv)
const errors = findCommandLineErrors(this, line)
```

### G36: One dot: no reaching through objects

Ask the object at hand, do not reach through it to the objects it holds.

```ts
// Bad
const dirpath = ctx.cmd.config.history.dirpath

// Good: what is needed is passed in, or asked for by one call
const dirpath = history.dirpath
```

A chain on one object that returns `this`, as a builder, is not reaching through: it is one object.

### S1: One reason to change

A class or a file serves one purpose. Its methods use most of its fields; a group of methods that use fields of their own is a class of its own.

```ts
// Bad: two groups, each on a field of its own
class Users {
  constructor(
    private db: Db,
    private mailer: Mailer
  ) {}
  find(id: string) {}
  save(user: User) {}
  sendWelcome(user: User) {}
}

// Good
class UserStore {
  constructor(private db: Db) {}
}
class UserMail {
  constructor(private mailer: Mailer) {}
}
```

### E1: A catch takes what it expects

A `try` is for a known failure: catch that one, and let any other error through. A catch that turns every error into a default reads a file that does not parse as no file. Wrapped and thrown again, the error is kept as `cause`. What is thrown on goes through `toError` (`@bemoje/fn/toError`), so an Error is thrown, never an unknown value: ESLint fails on a bare rethrow (`bemoje/no-bare-rethrow`).

```ts
// Bad: a file that does not parse is read as no file
try {
  return await fs.readJson(filepath)
} catch {
  return defaultValue
}

// Good
try {
  return await fs.readJson(filepath)
} catch (error) {
  if (isNotFound(error)) {
    return defaultValue
  }
  throw toError(error)
}
```

### TS2: A union of literals, not loose strings

```ts
// Bad
function run(action: string) {}

// Good
type SearchAction = 'copyPaths' | 'copyCommand' | 'print'
function run(action: SearchAction) {}
```

### TS3: No `any` at a boundary

The type, or `unknown` and narrowing. What is exported has its types written out: ESLint fails on a function or parameter with none (`@typescript-eslint/explicit-module-boundary-types`, `bemoje/typed-default-parameter`).

```ts
// Bad
function show(value: any): string {}

// Good
function show(value: unknown): string {}
```

### TS4: What is not changed is `readonly`

A parameter the function only reads is `readonly`: then the compiler keeps F2. A constant table is `as const`, or of a `readonly` type: ESLint fails on one that may be changed (`bemoje/readonly-table`).

```ts
// Bad
function countFileTypes(fspaths: string[]) {}

// Good
function countFileTypes(fspaths: readonly string[]) {}
const LEVELS = ['error', 'warn', 'info'] as const
```

## Comments (C1-C6)

The code says what it does. A comment says why, or what cannot be read from the code, and only where no rename or refactoring makes that plain (N1, G30). It names code only as the lint can resolve it, so that a rename which would leave it false fails the lint: in backticks or as a `{@link Name}`, a parameter, a member of the same class or type, or what the file declares or imports. It names no file: what belongs together shows in the code, as a helper in the same file or a file in the same directory.

### C1: No history, author or date

Who, when and for which ticket is in git. A comment is about the code as it is.

### C2: No comment that is out of date

A comment is changed or deleted with the code it is about. One that no longer holds misleads: worse than none.

### C3: No comment that repeats the code

```ts
// Bad
index++ // one more

// Good: why
// First: also a config that is not valid is edited with the schema it has to keep to
this.saveSchema()
```

### C4: Written well, and short

A sentence is whole: it has a subject and a verb. One sentence is enough where it says it all. Choose the words, and leave out filler.

### C5: No commented-out code

Deleted. Git has it.

### C6: No banners

No line of dashes or slashes to mark a part of a file. A file whose parts need marking is two files.

### Where the repo decides (comments)

- Where a comment may be, what a TSDoc holds and how it is written: [README, TSDoc](../../../README.md#tsdoc). In TSDoc and READMEs leave out facts, not words: every sentence has a subject and a verb, and the first says what the thing is for.
- An example of up to five lines is a fenced code block in the TSDoc. One that is longer, or that must run, is a file.
- Every value export of a lib has a TSDoc summary: ESLint fails without it (`jsdoc/require-jsdoc`, `jsdoc/require-description`).
- A `//` comment is a quarter of what you first would write (CLAUDE.md).

## Tests (T1-T9)

### T1: What can break is tested

Not the plain case only.

```ts
// Bad
it('should divide', () => {
  expect(divide(10, 2)).toBe(5)
})

// Good: also what goes wrong
it('should throw for a divisor of zero', () => {
  expect(() => divide(10, 0)).toThrow(RangeError)
})
```

### T2: Coverage is looked at

Every file of a lib is covered in full ([README, Test coverage](../../../README.md#test-coverage)). A line that no test can reach is dead code (G9), not a line to exclude.

### T3: Also what is trivial

A test of a default or of a plain getter says what is meant, and fails when that changes. Not in the workspaces of `dev/`: there only [the scope](../../../README.md#test-scope) is tested.

### T4: A skipped test is a question

`it.skip` hides what is not decided. Answer it: fix the test or delete it. One that must stay skipped says why in its name.

An `it.todo` is how a subtask says which tests it owes. The tests subtask of its work fills in every one: none is left when the work closes ([the stops](../../../dev/work/README.md#the-stops)).

### T5: The boundaries

Bugs are at the edges: nothing, one, the first, the last, one past the last, what is not valid.

```ts
it('should print the newest copies, and how many older there are', async () => {
  // one more than is shown
})
it('should print no copy for a config that cannot be written', async () => {})
```

### T6: All around a bug

A bug found is a test for it and for what is like it: bugs come together.

### T7: A pattern in what fails

When the tests that fail have something in common, as all that are async or all on one platform, that is where the cause is.

### T8: A pattern in what is not covered

Code that is hard to reach from a test most often does too much (G30): change the code, not the test.

### T9: Fast, and on its own

A slow test is not run. No real network, no real editor, no prompt: a mock at the boundary, and files in a temp directory, but none in `dev/devkit` ([README, Test scope](../../../README.md#test-scope)).

A test passes or fails the same alone, in any order, on Windows and Linux: it makes what it needs and leaves nothing for the next one, with no real clock, home directory or cwd. It passes or fails by an assertion, never by output someone has to read: ESLint fails on a test that has none (`bemoje/no-test-without-assertion`).

### Where the repo decides (tests)

- A test file is written as [README, Test patterns](../../../README.md#test-patterns) shows.
- An `it` is one behaviour, with as many `expect` as that takes. Not one `expect` an `it`.
- Run one file as [README, Tests](../../../README.md#tests) says.
