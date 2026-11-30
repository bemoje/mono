import { wsForeach } from './wsForeach'

// Parallel: up to 10 workspaces at a time.
wsForeach('wsp', ['--parallel', '--jobs', '10', '--topological'])
