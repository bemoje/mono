---
description: Commit everything that is changed, with a changeset for every published workspace that needs one
argument-hint: '[commit message, or what to do differently]'
---

# Commit

Commit everything that is changed in the working tree as one commit on the current branch, and make sure that the commit leaves no published workspace with unreleased changes and no changeset.

What the user wrote after `/commit`: $ARGUMENTS

When that reads like a commit message, use it as the message. When it reads like an instruction ("minor for cli", "only the string lib", "two commits"), follow it where it differs from the steps below. When it is empty, decide everything yourself.

Run every command from the repo root: `yarn changeset` is a script of the root package.json (it runs the `changeset` command of devkit, `yarn dk changeset`), and yarn does not find it from a workspace folder.

## 1. See what there is

- `git status --short` and `git diff HEAD` (staged and unstaged together) for what changed. Read the diff: the message and the changesets are written from it, not from the file names.
- `git log --oneline -10` for how messages are worded here.

Everything that is not ignored gets committed. If an untracked file looks like it does not belong in the repo (a credential, a dump of data, a scratch file), stop and ask before going on.

A clean working tree is not the end: step 2 may still find workspaces that earlier commits left without a changeset. Then the commit holds only the changesets.

## 2. Find out which workspaces need a changeset

`yarn changeset status` prints one line for each published workspace that has something unreleased: its name, its version, a verdict, and why. A published workspace is a lib or an app that is not private. A workspace that is private (a new lib is, until `"private"` is taken out of its package.json) is not published and never listed.

It counts what the workspace's build reads and that differs from the commit that last changed its version:

- the files in its `src` folder that a build publishes (not tests, examples, benchmarks, temp or wip files),
- its `README.md`, `tsconfig.json` and `tsup.config.mjs`, and the files that an app's build settings publish as they are (`"devkit": { "build": { "copy": [...] } }` in its package.json),
- the fields of its package.json that reach the published one, and an app's build settings (`devkit.build`),
- of an app, of every lib it carries in its bundle: the `src` folder and the dependencies. A lib carries no other lib: it depends on them, and a change in one reaches the libs above it through the range of their dependency.

So it also lists workspaces that this commit does not touch, when an earlier commit changed them without a changeset. It does not list a workspace for a changed test, CHANGELOG.md, devDependency or script, or for a change in a lib it depends on, and those need no changeset.

| Verdict              | What to do                                                                                    |
| -------------------- | --------------------------------------------------------------------------------------------- |
| `NEEDS A CHANGESET`  | Write one, step 3.                                                                            |
| `ok: changeset`      | A changeset names it. Nothing, with the one exception in step 3.                              |
| `ok: bumped by hand` | Its version was changed in package.json. Nothing: a changeset on top would bump it twice.     |
| `DOUBLE BUMP`        | Stop. Commit nothing, show the user those lines and the two ways out that the command prints. |

The table decides. Do not write a changeset for a workspace it does not list, with one exception.

**What every build reads.** Below the table, the command may list files that changed since the last release and that it counts for no workspace: the build commands of devkit and every file they load (it follows their imports), the root tsconfig files, and the fields of the root package.json that the builds read. Such a change may alter every published package or none, and only its diff tells which. Read the diff (the command prints how). When it alters what is built or published, write a changeset for the workspaces it alters (step 3), also the ones the table does not list. When it does not (a refactoring, a message, when a build is skipped), write none.

## 3. Write the changesets

A changeset is a markdown file in `.changeset/`: the workspaces it bumps and by how much, then the text that goes into the changelog of each of them.

```md
---
'@bemoje/string': patch
'@bemoje/cli': minor
---

`strReplaceAll` now handles patterns with flags.
```

The names are the package names as the table prints them (`@bemoje/string`, `@bemoje/devkit`): the same in the repo and on npm.

**Apps that only carry a changed lib.** When the reason in the table is nothing but `bundles ...`, the app's own code is unchanged. Run `yarn changeset rebundle`: it writes one patch changeset for all of them.

**Every other workspace.** Write `.changeset/<what-changed-in-kebab-case>.md` yourself.

- One file for each change that belongs together. Workspaces that changed for the same reason share a file, each with its own bump. Unrelated changes get a file each, because the text of a file goes into the changelog of every workspace it names.
- The bump is what the change means to someone who uses the package:
  - `patch`: a fix, or a change they cannot notice.
  - `minor`: something new (an export, an option) that breaks nothing.
  - `major`: they have to change their code: an export removed or renamed, a signature or a behaviour changed.
- The text is for that same person: what is different for them, naming the function or option. It is not the commit message and has no `fix:` in front.
- To see everything a changeset has to cover for a workspace, not just this commit's part of it:

  ```sh
  git log -1 --format=%H -G '^\s*"version":' -- libs/string/package.json   # the commit of its last release
  git diff <that commit> -- libs/string/src                                 # what is unreleased since
  ```

**The exception for `ok: changeset`.** When this commit changes something that step 2 counts for a workspace that already has a changeset, read that changeset. If its text does not cover the new change, or the new change needs a bigger bump, write one more changeset for it. Several changesets for one workspace add up to one release: the biggest bump counts and every text becomes a changelog entry.

`yarn changeset add --all` is not for here: it gives every workspace the same bump and the same text, and it commits by itself.

Then run `yarn changeset status` again. It has to exit 0 with no `NEEDS A CHANGESET` left.

## 4. Commit

```sh
git add --all
git commit -m "<type>: <what changed>"
```

The message follows the recent history: a conventional commit, `fix:`, `feat:`, `refactor:`, `docs:`, `test:` or `chore:`, then what changed, in one line. Add a body only when the reason for the change is not plain from the line. A commit that holds nothing but changesets is `chore: add changesets`.

Do not push.

## 5. Report

Say what was committed: the hash and the message, each changeset that was written with its workspaces and bumps, and why any bump is a `major`. Say that nothing was pushed. If you stopped before committing, say at which step and what is left as it was.
