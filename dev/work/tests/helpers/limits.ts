// A gate runs every test file at once: what takes a second alone may take many

/** Of a test that starts a process or a thread of its own. */
export const PROCESS_TEST_MS = 60_000
/** Of a wait for the system to do what was asked of it: tell of a change, end a killed process. */
export const SYSTEM_WAIT_MS = 20_000
