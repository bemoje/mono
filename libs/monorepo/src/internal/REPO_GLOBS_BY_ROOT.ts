import type { RepoGlobs } from '../types/RepoGlobs'

/** The globs of each repo root, made once in a process, which is one run (`loadRepoGlobs`). */
export const REPO_GLOBS_BY_ROOT = new Map<string, RepoGlobs>()
