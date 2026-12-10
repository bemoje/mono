---
name: clean-code
description: Use when writing, changing, reviewing or refactoring TypeScript in this repo. The Clean Code rules that matter here, with ids to name a violation by.
---

# Clean code

The rules of Robert C. Martin's Clean Code catalog that apply to TypeScript, as this repo keeps them. Where the README or CLAUDE.md says otherwise, they win.

## Functions

- **F1** At most three parameters. More go in one options object.
- **F2** No output arguments: return the result, do not fill in what was passed.
- **F3** No boolean positional argument that picks a behaviour: two functions, or a named option.
- **F4** One thing, at one level of abstraction. A function that reads as steps calls a named function for each step.
- **F5** Guard clauses and early returns, not nesting.
- **F6** Delete a function nothing calls.

## Names

- **N1** A name says what the thing is or does, also a side effect: `saveSchema`, not `handle`.
- **N2** As long as its scope is wide: `i` in three lines, a full name for what a whole file uses.
- **N3** One word for one idea across the code. No type or scope encoded in the name.
- **N4** A boolean reads as a statement: `isGiven`, `hasErrors`.

## Statements

- **S1** Name a step: an explanatory variable for a part of an expression that is not plain.
- **S2** Name a condition: `if (isOutdated(index))`, not the four comparisons.
- **S3** Positive conditions: `if (isValid)`, not `if (!isInvalid)`.
- **S4** A named constant for a number or a string that means something. A union of literals, not loose strings.
- **S5** Declare a variable where it is used.
- **S6** Say it once: the same logic in two places is one function.
- **S7** Reach through one object, not a chain of them: ask the object for what is needed.
- **S8** No dead code, no commented-out code.

## Types

- **T1** No `any` at a boundary: the type, or `unknown` and narrowing.
- **T2** The public interface is as small as its users need, and typed explicitly.
- **T3** Do not work around a safety (a cast, `!`, a disabled rule) without a comment that says why it holds.

## Comments

- **C1** A comment says why, or what cannot be read from the code. Not what the next line does.
- **C2** Change or delete a comment with the code it is about.
- **C3** No history, author or date: git has them.

## Tests

- **X1** Test what can break, the boundaries first: empty, one, the last, none.
- **X2** Near a bug, test all around it.
- **X3** A test that is skipped is a question to answer, not to keep.

## Not this

- A helper for one plain line: inline it.
- A comment for every line.
- A rule kept where it makes the code harder to read: say which, and why not.

## How to use it

- Writing or changing code: keep the rules, and say nothing of it.
- Reviewing or refactoring: name each violation by its id and the line, then what replaces it: `F4 parseArgv: reads, validates and builds the result. A function for each.`
- Refactoring changes no behaviour: the tests pass before and after, unchanged.
