/** What a node is in: waiting on others, ready for a free place, running, or ended in one of the five ways. */
export type TaskState = 'waiting' | 'ready' | 'running' | 'passed' | 'failed' | 'skipped' | 'not run' | 'stopped'
