---
'@bemoje/monorepo': major
'@bemoje/devkit': minor
---

`platform-check` fails on a glob of a tag that names a place where no file is: after a folder is moved or removed, the tag would take nothing and say nothing. A glob is of a place when it has a wildcard or a placeholder and no `**/` in front (`libs/node/src/internal/**`, `<lib>/src/*/**`, also with `!`). A glob of a name anywhere (`**/*.benchmark.*`) is not checked. The files are those git holds or does not ignore.

For `@bemoje/monorepo`: **Changed:** the third argument of `getRepoFileProblems` is what `getRepoTags` returns (`tags` and `placeholders`), not its `tags` alone.
