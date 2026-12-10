---
'@bemoje/cli': major
---

`execute()` of a parse result no longer logs the errors of a command line that is not valid, nor sets the exit code of the process to 1: it rejects with a `CommandLineError`, which has the `errors`. So a command logs no error and leaves the process as it is, and what an error means is for the caller, as for a command that is called as a function or many times at once.

`runCli(cli, { argv?, stack? })` is the new entry of a CLI: it parses the command line of the process and runs it, and logs an error (of the command line, or thrown) in red and sets the exit code to 1, without throwing or ending the process. Where an entry file ended with `cli.parseArgv().execute()`, end it with `runCli(cli)`.
