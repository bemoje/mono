import type { LawBook } from '../laws/Law'

/**
 * The laws of this repository: the one list. CLAUDE.md shows the standing ones as a section made from it
 * (`yarn work law-sections`), a sub agent is given the same text, and a test fails on a section that is stale and on
 * a citation of a law that does not stand. Only the owner makes, changes or repeals one.
 */
export const LAW_BOOK: LawBook = {
  whens: {
    USING_A_LAW: {
      what: 'A law is the reason for doing or refusing something.',
      seenBy: 'the reader',
    },
    PUBLISHING: {
      what: 'Running `yarn publish`, `npm publish` or anything else that puts a package on npm.',
      seenBy: 'the reader',
    },
    TOUCHING_SECRETS: {
      what: 'Reading `.env` or a file named `.env.*`, printing the environment, or running a command that prints a token.',
      seenBy: 'the reader',
    },
    PUSHING: {
      what: 'Running `git push`.',
      seenBy: 'the reader',
    },
  },
  laws: [
    {
      number: 1,
      law: 'A law is never followed silently. Whoever acts on a law says its number, which `when` holds now, that no `unless` holds, and what was looked at today for its `check`. If that cannot be shown, the law is in doubt: its severity says what happens then, and the doubt goes to the owner.',
      when: [
        {
          when: 'USING_A_LAW',
          reason:
            'The reader starts every session without the context a law was made in, so a law followed without checking is followed blindly.',
          check: 'The reader is still a model with no memory between sessions.',
        },
      ],
      unless: [],
      severity: 'COSTLY',
      consequence: 'A stale law shaped the work; find what it changed and bring the law to the owner.',
      enforced: { by: 'reminder', through: 'yarn work event' },
      made: '2026-12-12',
    },
    {
      number: 2,
      law: 'Nothing goes to npm except by the steps of `/release`, in their order: what is published is what is committed and pushed.',
      when: [
        {
          when: 'PUBLISHING',
          reason:
            'A published version cannot be taken back, and one built from a working tree that is not pushed can never be built again.',
          check:
            '`.claude/commands/release.md` still pushes (its step 6) before it builds and publishes (its step 7), and npm still refuses to publish a version twice.',
        },
      ],
      unless: [],
      severity: 'IRREVERSIBLE',
      consequence:
        'A version on npm that no pushed commit holds; tell the owner at once: it can only be deprecated and followed by a new version.',
      enforced: { by: 'reader' },
      made: '2026-12-12',
    },
    {
      number: 3,
      law: 'Never read or print the value of a variable of `.env`, only whether its name is there.',
      when: [
        {
          when: 'TOUCHING_SECRETS',
          reason: 'What is read lands in the transcript, and the transcript leaves this machine.',
          check:
            'Git still ignores `.env` and `.env.*` (`.gitignore`, under "private"), the npm token is still kept there (`/release`, step 1), and transcripts still leave the machine.',
        },
      ],
      unless: [],
      severity: 'IRREVERSIBLE',
      consequence: 'A leaked token; tell the owner at once so it is revoked on npm and made anew.',
      enforced: { by: 'reader' },
      made: '2026-12-12',
    },
    {
      number: 4,
      law: 'Never force a push: no `--force`, no `--force-with-lease`, no `+` in front of a ref.',
      when: [
        {
          when: 'PUSHING',
          reason:
            'A forced push replaces what the origin holds, and the origin is the only copy of the pushed history beside this machine.',
          check:
            'Nothing on GitHub refuses a forced push to `dev` or `main`: the repository has no branch protection.',
        },
      ],
      unless: [],
      severity: 'COSTLY',
      consequence:
        'Commits gone from the origin; find them in `git reflog` on this machine, push them back, and tell the owner.',
      enforced: { by: 'reader' },
      made: '2026-12-12',
    },
  ],
}
