---
'@mono/stacktrace': major
---

Importing the package now turns pretty stack traces on by itself: the index exports `./main`, which calls `enablePrettyStackTrace()` when it is loaded. Before, importing the package did nothing until `enablePrettyStackTrace()` was called.

Code that imports the package and also calls `enablePrettyStackTrace()` now registers the handler twice, so an uncaught error is printed twice: drop the call. Code that imports only `prettyStackTrace` to format an error itself now gets the `uncaughtException` handler as well.
