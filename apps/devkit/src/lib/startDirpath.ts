/**
 * The current working directory as it was when devkit started, before it entered the repo root (`enterRepoRoot`).
 * Imported first by main.ts, so that it is read before anything changes it.
 */
export const startDirpath = process.cwd()
