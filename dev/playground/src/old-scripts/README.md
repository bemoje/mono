# Old scripts

Scripts that were in `scripts/` and that nothing in the repo runs any more. They are kept here to look things up in, not to run: each one was written to be run from the repo root.

| File | What it did | What does it now |
| --- | --- | --- |
| `release.sh` | `yarn release`: checked the changesets, ran ci, committed and pushed its fixes, built and published. | The steps of `.github/workflows/release.yml`, and the `/release` command. |
| `ci.sh` | `yarn ci`. | The `ci` script of the root package.json. |
| `publish-all.mjs` | Logged in to npm and published every workspace whose version was not on npm. | `yarn npmPublish:libs` and `yarn npmPublish:apps`. |
| `npmEnsureLoggedIn.mjs` | `npm login` unless already logged in. | Nothing: publishing uses `NPM_TOKEN` (`scripts/npmPublish.sh`). |
