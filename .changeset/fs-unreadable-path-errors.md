---
'@bemoje/fs': minor
---

New `isUnreadableError` and `isDeadPathError` tell whether what was thrown says that a path cannot be read or leads nowhere. `resolveDirpathGlobs` now also tells `onUnresolvable` of a directory that it cannot list for a glob, such as `X` in `X/*`, and of a match after a wildcard that it cannot look at, such as another user's `AppData` for `C:/Users/*/AppData`. It throws when either fails in a way that is not expected. `resolveDirpathGlobs` and `deleteOlderThan` leave out a path that is too long to follow instead of throwing.
