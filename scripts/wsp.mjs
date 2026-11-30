import { wsForeach } from './wsForeach.mjs'

// Parallel: up to 10 workspaces at a time.
wsForeach('wsp', ['--parallel', '--jobs', '10', '--topological'])
