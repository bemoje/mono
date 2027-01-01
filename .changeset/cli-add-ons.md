---
'@bemoje/cli': major
---

`Command.use` takes an add-on, a function of the command that returns it with what it added. What adds a middleware is `addMiddleware` now: write `cmd.addMiddleware(fn)` where `cmd.use(fn)` was.

An add-on registers for the moments, which hold for its command and the commands below it: `beforeRead`, called once before the first word is read or help is rendered, and `expand`, which makes more of the options given.

`runCli` also logs what the parsing of the command line throws, and sets the exit code, in place of rejecting.
