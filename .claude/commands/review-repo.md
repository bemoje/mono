---
description: Review the repo against its own docs and rules: mend the docs, index the rules, open a work for what the repo does not uphold
argument-hint: '[a part of the repo, "docs only" or "changed"; nothing means all]'
---

What the user wrote after `/review-repo`: $ARGUMENTS

With no text: all of it, every doc and the whole repo. A part named there (a workspace, a folder) limits steps 2 and 6 to it; "docs only" ends after step 4; "changed" takes what changed since the last review (the commit its `note` event names, `git diff --name-only <commit>..HEAD`).

Sub agents read and sweep, as few as can be: one a group of docs, one a group of rules. You decide. Every change is a task or a work, as `CLAUDE.md` says.

1. **Read** what says how the repo works: `CLAUDE.md`, `.claude/laws.md`, `.claude/commands/*.md`, `.claude/skills/*/SKILL.md` and what they link, and every `README.md` git holds. Each sentence that counts is one of two, taken with its file and line:
   - a **fact**: what is (a path, a command, a name, what a tool does);
   - a **rule**: what should be.
2. **Facts against the repo.** Check each: the path is there, the command answers `--help`, the name exists, the link leads somewhere. A fact that is wrong is a stale doc, not a fault of the repo.
3. **Docs against docs.** Find what is said in two places, two places that disagree, and a rule nothing can follow any more.
4. **Mend the docs**, as one task: every stale fact, and every repeat made a link to the one place that owns it. Not mended but asked, each a `Q<n>`:
   - two rules that disagree: which holds is the owner's;
   - anything in the owner's instructions of `CLAUDE.md`;
   - anything in a law, as a `law-proposal`.
5. **The index**, once the docs agree: every rule, with
   - where it is written, one place;
   - whether it is **checkable** (a yes or no for each place in the repo) or **taste**;
   - what **holds** it: the ESLint rule, the gate step or the test that fails when it is broken, by name, or nothing. Look it up; do not guess.
6. **Sweep** each rule that is checkable and held by nothing: the places that break it, each with file and line. Not swept: a rule something holds (the gate that passes is the proof), and a taste rule (it is for the review of new code).
7. **The work.** `yarn work spec --title "Repo review <date>"`. Its definition always has a `review` and an `owner-review` among its subtasks, so it is built in its own worktree, with a pull request that the owner merges, never you. Its spec holds the index as a table, and for each swept rule its places and one proposal, the first of these that fits:
   - a check that holds it from now on (an ESLint rule in `dev/eslint`; a devkit gate step only for what ESLint cannot see), and the places mended;
   - the places mended, when no check can see it;
   - the rule dropped or reworded, when the repo is right and the rule is not: a `Q<n>`.

   The index is in the spec and nowhere in the repo. Then the yes to the spec, as [/work](work.md) says.

8. `yarn work event note` with the commit that was reviewed. Report: the docs mended, each question, how many rules are held, taste and swept, and the work.
