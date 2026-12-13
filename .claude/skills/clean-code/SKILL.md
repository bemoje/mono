---
name: clean-code
description: Use when writing, changing, editing, testing, organizing files, naming, reviewing or refactoring TypeScript in this repo. The Clean Code rules as this repo keeps them, with a reference for each group.
---

# Clean code

The rules of `Robert C. Martin`'s `Clean Code` principles, adapted for TypeScript, by his ids. Each group has a reference beside this file, with what the rule means and an example: read it before working on what it is about. Where the README or CLAUDE.md says otherwise, they win, and the reference says where.

## Names: [names.md](./names.md)

- **N1** Descriptive names
- **N2** At the level of abstraction of what is named
- **N3** The standard word, where there is one
- **N4** Unambiguous
- **N5** As long as the scope is wide
- **N6** No type, scope or owner encoded in the name
- **N7** A side effect is in the name

## Functions: [functions.md](./functions.md)

- **F1** At most three arguments
- **F2** What was passed is not changed
- **F3** No flag arguments
- **F4** No dead functions
- **G30** One thing
- **G34** One level of abstraction

## General: [general.md](./general.md)

- **G3** Boundary conditions are handled
- **G4** No safety overridden
- **G5** Said once
- **G8** A small public interface
- **G9** No dead code
- **G10** Declared where it is used, a helper below its caller
- **G11** Consistent
- **G16** No obscured intent
- **G19** Explanatory variables
- **G23** A type that decides, not a chain of `if`
- **G25** Named constants
- **G28** Named conditions
- **G29** Positive conditions
- **G31** Order that matters is in the code
- **G36** One dot: no reaching through objects
- **S1** One reason to change
- **E1** A catch takes what it expects
- **TS2** A union of literals, not loose strings
- **TS3** No `any` at a boundary
- **TS4** What is not changed is `readonly`

## Comments: [comments.md](./comments.md)

- **C1** No history, author or date
- **C2** No comment that is out of date
- **C3** No comment that repeats the code
- **C4** Written well, and short
- **C5** No commented-out code
- **C6** No banners

## Tests: [tests.md](./tests.md)

- **T1** What can break is tested
- **T2** Coverage is looked at
- **T3** Also what is trivial
- **T4** A skipped test is a question
- **T5** The boundaries
- **T6** All around a bug
- **T7** A pattern in what fails
- **T8** A pattern in what is not covered
- **T9** Fast, and on its own

## How to use it

- Writing or changing code: keep the rules, and say nothing of it.
- Leave what you touch cleaner than it was, within what you change. A cleanup beyond it is a suggestion to the owner, not an edit.
- Refactoring changes no behaviour: the tests pass before and after, unchanged.
- Not a helper for one plain line, and not a rule kept where it makes the code harder to read: say which, and why not.
