import repo from '../../../../../repo.config.ts'
import upath from 'upath'

/** The playground's source, from the repo root: a git repo of its own, which mono ignores. */
export const PLAYGROUND_SRC = upath.join(repo.kinds.dev, 'playground', repo.workspace.src)
