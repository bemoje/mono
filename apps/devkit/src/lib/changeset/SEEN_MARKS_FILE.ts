import repo from '../../../../../repo.config.ts'

/** The file of the marks of `changeset seen`, from the repo root. It is not a .md file, so the changesets CLI does not take it for a changeset. */
export const SEEN_MARKS_FILE = `${repo.paths.changesets}/seen.json`
