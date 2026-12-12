<!-- Made from .claude/laws.json by the site (yarn work serve) or by yarn work laws: edit that, not this. -->

A law is in doubt when its check cannot be shown today. In doubt, an `IRREVERSIBLE` law is kept, and the owner is asked.

A `COSTLY` or `UNTIDY` law in doubt: go by judgment, say so, and record it (`yarn work event law-doubted`).

**LAW-1. A law is never followed silently. Whoever acts on a law says its number, which `when` holds now, that no `unless` holds, and what was looked at today for its `check`. If that cannot be shown, the law is in doubt: its severity says what happens then, and the doubt goes to the owner.** `COSTLY`

- When `USING_A_LAW`: A law is the reason for doing or refusing something.
  - Why: The reader starts every session without the context a law was made in, so a law followed without checking is followed blindly.
  - Check: The reader is still a model with no memory between sessions.
- If broken: A stale law shaped the work; find what it changed and bring the law to the owner.

**LAW-2. Nothing goes to npm except by the steps of `/release`, in their order, and from `main`: what is published is what `main` holds, committed and pushed.** `IRREVERSIBLE`

- When `PUBLISHING`: Running `yarn publish`, `npm publish` or anything else that puts a package on npm.
  - Why: A published version cannot be taken back, one built from a working tree that is not pushed can never be built again, and a release from another branch puts on npm what `main` does not hold.
  - Check: `.claude/commands/release.md` still stops on any branch but `main` at its start (its step 1) and again right before the builds (its step 13), still pushes (its step 12) before it builds and publishes (its step 13), and npm still refuses to publish a version twice.
- If broken: A version on npm that no pushed commit holds; tell the owner at once: it can only be deprecated and followed by a new version.

**LAW-3. Never read or print the value of a variable of `.env`, only whether its name is there.** `IRREVERSIBLE`

- When `TOUCHING_SECRETS`: Reading `.env` or a file named `.env.*`, printing the environment, or running a command that prints a token.
  - Why: What is read lands in the transcript, and the transcript leaves this machine.
  - Check: Git still ignores `.env` and `.env.*` (`.gitignore`, under "private"), the npm token is still kept there (`/release`, step 3), and transcripts still leave the machine.
- If broken: A leaked token; tell the owner at once so it is revoked on npm and made anew.

**LAW-4. Never force a push: no `--force`, no `--force-with-lease`, no `+` in front of a ref.** `COSTLY`

- When `PUSHING`: Running `git push`.
  - Why: A forced push replaces what the origin holds, and the origin is the only copy of the pushed history beside this machine.
  - Check: Nothing on GitHub refuses a forced push to `dev` or `main`: the repository has no branch protection.
- If broken: Commits gone from the origin; find them in `git reflog` on this machine, push them back, and tell the owner.
