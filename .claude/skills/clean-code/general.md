# General (G, S, E, TS)

## G3: Boundary conditions are handled

Nothing, one, the last, too many, not there. Do not trust that it works: write the test (T5).

## G4: No safety overridden

A cast, a `!`, `as never`, a disabled lint rule or a skipped test turns a check off. Each has a comment that says why it holds, or it is not there.

```ts
// there is one: the index is of a word that names it
const sub = findCommand(this, words[subIndex])!
```

## G5: Said once

The same logic, number or text in two places is one function or one constant. A copy is a change that will be made in one place only.

Once is about one piece of knowledge, not about code that looks alike: two pieces that change for different reasons stay two. A wrong shared function is worse than a copy.

```ts
// Bad: the rule in the prompt and again in the config check
const twice = chosen.filter(isClipboardAction).length > 1

// Good: one function that both call
const problem = actionsProblem(chosen, count)
```

## G8: A small public interface

Export what the users need and no more. `protected` and an export are promises: a helper is neither.

## G9: No dead code

A branch that cannot run, a variable that is not read, an import that is not used: deleted.

## G10: Declared where it is used

A variable not at the top of the function, lines before its first use. A helper of a file below the function that first calls it, so the file reads from the top down: the export first, then its steps in the order they are called.

## G11: Consistent

What is done one way in the repo is done that way: the same word, the same order of arguments, the same shape of file.

## G16: No obscured intent

Clear before clever. A dense expression gets a name (G19) or a function.

```ts
// Bad
return a[1] === false ? 1 : b[1] === false ? -1 : a[1] === true ? 1 : b[1] === true ? -1 : 0

// Good: the same, under a name that says it
objSortKeys(values, valuesBeforeFlags)
```

## G19: Explanatory variables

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

## G23: A type that decides, not a chain of `if`

A chain of `if` on a kind, that grows with each kind, is a table by the kind or an interface with an implementation each. Here: a record by a union of literals, or a Strategy (`ConfigDataStrategy`).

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

## G25: Named constants

A number or a text that means something has a name, beside what it is about.

```ts
// Bad
if (fspaths.length > 25) {
}

// Good
const MAX_FILES_TO_OPEN = 25
```

## G28: Named conditions

```ts
// Bad
if (!open || Date.now() - builtAt > config.reindexAfterMinutes * 60_000) {
}

// Good
if (isIndexOutdated(config, dirpath)) {
}
```

## G29: Positive conditions

`if (isValid)`, not `if (!isInvalid)`. A guard clause that leaves early is the exception.

## G31: Order that matters is in the code

When one step must come before another, the second takes what the first returns, so that they cannot be swapped.

```ts
// Bad: nothing says that the schema must be saved first
this.saveSchema()
this.load()

// Good
const line = readCommandLine(this, argv)
const errors = findCommandLineErrors(this, line)
```

## G36: One dot

Ask the object at hand, do not reach through it to the objects it holds.

```ts
// Bad
const dirpath = ctx.cmd.config.history.dirpath

// Good: what is needed is passed in, or asked for by one call
const dirpath = history.dirpath
```

A chain on one object that returns `this`, as a builder, is not reaching through: it is one object.

## S1: One reason to change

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

## E1: A catch takes what it expects

A `try` is for a known failure: catch that one, and let any other error through. A catch that turns every error into a default reads a file that does not parse as no file. Wrapped and thrown again, the error is kept as `cause`.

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
  throw error
}
```

## TS2: A union of literals, not loose strings

```ts
// Bad
function run(action: string) {}

// Good
type SearchAction = 'copyPaths' | 'copyCommand' | 'print'
function run(action: SearchAction) {}
```

## TS3: No `any` at a boundary

The type, or `unknown` and narrowing. What is exported has its types written out.

```ts
// Bad
function show(value: any): string {}

// Good
function show(value: unknown): string {}
```

## TS4: What is not changed is `readonly`

A parameter the function only reads is `readonly`: then the compiler keeps F2. A constant table is `as const`.

```ts
// Bad
function countFileTypes(fspaths: string[]) {}

// Good
function countFileTypes(fspaths: readonly string[]) {}
const LEVELS = ['error', 'warn', 'info'] as const
```
