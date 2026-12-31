# @bemoje/path

Cross-platform path utilities extending upath with validation, manipulation, and inspection helpers.

[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**PathTrieMap**](./src/PathTrieMap.ts): A trie of paths, given back joined with /, in no set order. Both separators split, `.` and empty segments go, and `..` takes the segment before it: `'./a//b/../c/'` is `a/c`, the current directory is `.` and the root is `/`. Case is kept. Of an array of segments, a first empty one is the root: `['', 'usr']` is `/usr`.
- [**cwd**](./src/cwd.ts): Join paths starting from process.cwd()
- [**dirnameDeep**](./src/dirnameDeep.ts): The path of the directory that is `depth` levels above the given path, relative when that is.
- [**filename**](./src/filename.ts): Returns the filename without its extension.
- [**hasBasename**](./src/hasBasename.ts): Checks if a file path has any of the specified basenames.
- [**hasExtname**](./src/hasExtname.ts): Checks if a file path has any of the specified file extensions. An extension is case-sensitive, with or without its leading dot (`'ts'`, `'.ts'`, `'d.ts'`); an empty one matches nothing.
- [**hasParentDirname**](./src/hasParentDirname.ts): Whether fspath is a subpath of a parent directory with the given name.
- [**isDotFile**](./src/isDotFile.ts): Whether the last segment of a path is a dotfile: a single dot with more after it, not `..` or a second dot.
- [**isExtValid**](./src/isExtValid.ts): Check if a file extension is valid. Invalid: - empty string - single dot: "." - illegal characters: <>"|?*:
- [**isRelative**](./src/isRelative.ts): Whether a path is a relative string, ie. not absolute.
- [**isSamePath**](./src/isSamePath.ts): Whether two paths name one directory or file: resolved, and in any case only where the file system ignores case (Windows).
- [**isUnc**](./src/isUnc.ts): Determines if a given filepath is a UNC path: two or more separators, a server and a share.
- [**isValidWin32**](./src/isValidWin32.ts): Check whether a provided windows filesystem path string is valid according to: https://msdn.microsoft.com/en-us/library/windows/desktop/aa365247(v=vs.85).aspx
- [**prefixFilename**](./src/prefixFilename.ts): Append string to the beginning of the filename.
- [**root**](./src/root.ts): Returns the root directory of a given path.
- [**suffixFilename**](./src/suffixFilename.ts): Append string to the end of the filename.
- [**toCwdRelative**](./src/toCwdRelative.ts): The path from the current working directory to the given path: the reverse of resolving it.
- [**toPathArray**](./src/toPathArray.ts): Splits a path, a string or segments, into its segments, the same on every platform. Both separators split, `.` and empty segments go, and `..` takes the segment before it. The current directory is `[]` and the root is `['']`: an absolute path starts with an empty segment, and a path to a server with two.
- [**toWin32**](./src/toWin32.ts): Ensures win32 backslashes are used instead of forward slashes.

Types:

- [**TrieNode**](./src/types/TrieNode.ts): A node of a trie of paths: the nodes below it by their segment, and under the key `'\0'` its value, if it has one.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/path
```

## Usage

### Working Directory Helpers

```ts
import { cwd, toCwdRelative } from '@bemoje/path'

// Join paths from cwd
cwd('src', 'index.ts') // /home/user/project/src/index.ts

// Convert absolute to cwd-relative
toCwdRelative('/home/user/project/src/index.ts') // 'src/index.ts'
```

### Filename Manipulation

```ts
import { prefixFilename, suffixFilename } from '@bemoje/path'

prefixFilename('path/to/file.ts', 'new-') // 'path/to/new-file.ts'
suffixFilename('path/to/file.ts', '.bak') // 'path/to/file.bak.ts'
```

### Path Inspection

```ts
import { hasExtname, hasBasename, hasParentDirname, isDotFile, isRelative, isUnc } from '@bemoje/path'

hasExtname('index.ts', ['ts', 'tsx']) // true
hasExtname.ts('index.ts') // true
hasExtname.json('config.json') // true

hasBasename('src/index.ts', 'index.ts') // true
hasParentDirname('src/lib/utils.ts', 'lib') // true

isDotFile('.gitignore') // true
isRelative('./src') // true
isUnc('\\\\server\\share') // true
```

### Validation

```ts
import { isValidWin32, isExtValid } from '@bemoje/path'

isValidWin32('C:\\Users\\file.txt') // true
isValidWin32('C:\\Users\\file<>.txt') // false

isExtValid('.ts') // true
isExtValid('') // false
isExtValid('.') // false
```

### Directory and Root Helpers

```ts
import { dirnameDeep, root, toWin32 } from '@bemoje/path'

dirnameDeep('a/b/c/d', 2) // 'a/b'
root('/home/user') // '/'
toWin32('path/to/file') // 'path\\to\\file'
```
