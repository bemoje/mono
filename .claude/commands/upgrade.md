---
description: Raise the dependencies, each major worth it a task of its own, then commit and push
argument-hint: '[what to do differently]'
---

What the user wrote after `/upgrade`: $ARGUMENTS

Follow it where it differs from the steps.

- `yarn dk report outdated`. It fails: stop. Keep the list.
- In range: `yarn up -R <names>`, every name of its "in range" group. Then `git status --short` lists only `yarn.lock`; a changed `package.json`: stop, and say which. No changeset: `yarn dk changeset status` does not count `yarn.lock`, and nothing published carries it, but for a published app whose build bundles its dependencies (`bundleDependencies`): that one gets a patch. Commit as [/commit](commit.md) says.
- Beyond the range: raise to the version of the "raise to" column, not `latest`; "newer held" says why the newer ones are not. For each, read its release notes or changelog. Worth doing when it fixes a security issue, the installed major is no longer maintained, or it brings something the repo uses or removes a workaround. Not when it is only churn. Each one worth doing is a task of its own on `dev`, as [/task](task.md) says, one at a time.
- Held: not touched. A peer range that forbids a version, and a patch that pins a package, need no entry: `yarn dk report outdated` finds them. A major judged not worth doing for a lasting reason that no check knows is an entry of `holds` in `repo.config.ts`, with its reason, in the commit of the upgrades. `yarn dk constraints` only warns when a workspace declares one past its bound. Only the owner removes one.

Then commit and push as [/push](push.md) says, its gate included. Report what was raised, the majors done and those left out with why.
