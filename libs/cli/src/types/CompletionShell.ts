import type { completion } from '../completion'

/** A shell that the `completion` plugin supports. `'powershell'` is both PowerShell 7 and Windows PowerShell 5.1. */
export type CompletionShell = 'powershell' | 'bash'
