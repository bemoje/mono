# pkg-runner

A CLI tool to run npm/yarn scripts with an interactive prompt to select which script(s) to run.

## Features

- **Interactive multi-select prompt** - Browse and select one or more scripts from your `package.json` with a searchable, scrollable list.
- **Search with highlighting** - Type to filter scripts by name ([Search and filter](#search-and-filter)).
- **Script preview as hints** - Each script's command is displayed as a hint next to its name, with automatic line-wrapping to fit the terminal width.
- **Auto-detects package manager** - `yarn run`, `pnpm run` or `npm run`, by the `packageManager` of your `package.json`.
- **Forward CLI arguments** - To the selected scripts ([Forward arguments to scripts](#forward-arguments-to-scripts)).
- **Keyboard driven** - See [Keyboard shortcuts](#keyboard-shortcuts).
- **Sequential execution** - Runs selected scripts one at a time, stopping on the first non-zero exit code.

## Installation

```sh
npm install -g pkg-runner
```

## Usage

Run `pkg-runner` in any directory that contains a `package.json` with scripts:

```sh
pkg-runner
```

### Forward arguments to scripts

Any arguments after `pkg-runner` are forwarded as they are to each selected script, with no need for a `--`, but `-h` and `--help`, which print the help of `pkg-runner`:

```sh
# Passes --watch to the selected script(s)
pkg-runner --watch
```

### Search and filter

Type in the prompt to filter scripts by name. Case is ignored, and what matches is highlighted. The search supports:

- **Multiple keywords** - Space-separated terms are matched with AND logic (all must match).
- **Alternation** - Use `|` to match any of the given terms (OR logic).
- **A whole script name** - Shows only that script, and the selected ones.

### Keyboard shortcuts

| Key       | Action                                             |
| --------- | -------------------------------------------------- |
| `↑` / `↓` | Navigate the list                                  |
| `Space`   | Toggle selection of the focused item               |
| `Ctrl+A`  | Select or deselect all currently filtered items    |
| `Enter`   | Confirm selection (or select-and-confirm if none)  |
| `Ctrl+C`  | Clear the search, keeping the selection, else exit |

## License

Released under the MIT License.
