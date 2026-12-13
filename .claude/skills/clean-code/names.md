# Names (N1-N7)

## N1: Descriptive names

A name says what the thing is. One that needs a comment to be understood is the wrong name.

```ts
// Bad
const d = 600_000
function proc(list: string[]) {}

// Good
const REINDEX_AFTER_MS = 600_000
function countFileTypes(fspaths: string[]) {}
```

## N2: At the level of abstraction of what is named

The name says what it is for the caller, not how it is made.

```ts
// Bad: the structure
function getMapOfNameToCount() {}

// Good: the idea
function countFileTypes() {}
```

## N3: The standard word, where there is one

The name of a design pattern, of the domain, or the word the repo already uses for the idea. Here: `fspath`, `dirpath`, `filepath`; `Strategy` for a strategy; `is`/`has` for a boolean. One word for one idea: not `fetch`, `get` and `load` for the same thing.

## N4: Unambiguous

```ts
// Bad: of what, to what?
function rename(source: string, target: string) {}

// Good
function renameFile(oldPath: string, newPath: string) {}
```

A boolean reads as a statement: `isGiven`, `hasSubcommands`, not `flag` or `check`.

## N5: As long as the scope is wide

```ts
// Good: three lines of scope
const total = counts.reduce((sum, n) => sum + n, 0)

// Bad: used by a whole file
const MAX = 25

// Good
const MAX_FILES_TO_OPEN = 25
```

## N6: No type, scope or owner encoded in the name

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

No `I` in front of a new interface. `ICommand` and `IHelp` of `@bemoje/cli` are from before and stay.

## N7: A side effect is in the name

```ts
// Bad: also writes the file when there is none
function getConfig(): Config {}

// Good: `load` is the repo's word for read, fill in the defaults and save
function loadConfig(): Config {}
```

A function that changes what it is given, writes a file or sets the exit code says so: `saveSchema`, `addFilesOfPATH`, `markEndOfOptions`.
