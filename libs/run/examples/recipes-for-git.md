# Recipes for git

Small functions over git, as a script or a tool would have them. Every example assumes `import { run, runSync } from '@bemoje/run'`.

## The current branch and commit

```ts
const { stdout: branch } = await run('git', ['branch', '--show-current'])
const { stdout: commit } = await run('git', ['rev-parse', '--short', 'HEAD'])
```

## Is the working tree clean?

```ts
async function isClean(): Promise<boolean> {
  const { stdout } = await run('git', ['status', '--porcelain'])
  return stdout === ''
}
```

## The changed files

`-z` separates names by a null character, so a name with a space or a line break is safe.

```ts
async function changedFiles(since = 'HEAD'): Promise<string[]> {
  const { stdout } = await run('git', ['diff', '--name-only', '-z', since])
  return stdout.split('\0').filter(Boolean)
}
```

## Is this folder a repo?

An exit code as an answer.

```ts
async function isRepo(cwd: string): Promise<boolean> {
  const { exitCode } = await run('git', ['rev-parse', '--git-dir'], { cwd, reject: false })
  return exitCode === 0
}
```

## The root of the repo

```ts
const root = runSync('git', ['rev-parse', '--show-toplevel']).stdout
```

## Does a branch exist?

```ts
async function hasBranch(name: string): Promise<boolean> {
  const { exitCode } = await run('git', ['show-ref', '--verify', '--quiet', `refs/heads/${name}`], {
    reject: false,
  })
  return exitCode === 0
}
```

## Commit with a message from a user

The message is one argument, whatever is in it.

```ts
async function commitAll(message: string): Promise<void> {
  await run('git', ['add', '--all'])
  await run('git', ['commit', '--message', message])
}
await commitAll('fix: "quotes", $dollars and `backticks` are fine')
```

## A long message from stdin

```ts
const message = 'feat: a new parser\n\nIt reads empty files, and files with a byte order mark.'
await run('git', ['commit', '--file', '-'], { input: message })
```

## The log as objects

A format with separators that cannot be in the data.

```ts
async function recentCommits(count: number): Promise<{ hash: string; author: string; subject: string }[]> {
  const { stdout } = await run('git', ['log', `-${count}`, '--format=%h%x1f%an%x1f%s'], { lines: true })
  return stdout.map((line) => {
    const [hash, author, subject] = line.split('\x1f')
    return { hash, author, subject }
  })
}
```

## A file as it was

```ts
const { stdout: oldPackageJson } = await run('git', ['show', 'HEAD~1:package.json'], { stripFinalNewline: false })
```

## Fetch with a time limit

A network step that should not hang a script.

```ts
await run('git', ['fetch', '--tags', '--prune'], { timeout: 30_000 })
```

## Push, and say why it failed

```ts
import { ExecaError } from '@bemoje/run'

try {
  await run('git', ['push', 'origin', 'HEAD'])
} catch (error) {
  if (error instanceof ExecaError && error.message.includes('non-fast-forward')) {
    throw new Error('The remote has commits you do not have: pull first', { cause: error })
  }
  throw error
}
```

## Without a password prompt

In a script nobody can answer a prompt. Tell git not to ask.

```ts
await run('git', ['fetch'], { env: { GIT_TERMINAL_PROMPT: '0' }, timeout: 30_000 })
```

## An interactive rebase

git opens an editor and reads the terminal, so the child must own it.

```ts
await run('git', ['rebase', '--interactive', 'HEAD~3'], { stdio: 'inherit' })
```

## The same command in many repos

```ts
const repos = ['../api', '../web', '../docs']
const results = await Promise.all(repos.map((cwd) => run('git', ['pull', '--ff-only'], { cwd, reject: false })))
for (const [index, result] of results.entries()) {
  console.log(`${repos[index]}: ${result.failed ? result.stderr : 'up to date'}`)
}
```

## The files of a commit as an archive

```ts
await run('git', ['archive', '--format=zip', 'HEAD'], { stdout: { file: 'source.zip' } })
```
