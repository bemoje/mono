/**
 * state is an object with a snapshot of the current state. The state object has two properties value and aborted. E.g { value: 'This is ', aborted: false }
 */
export type TStateObject = { value: string; aborted: boolean; exited: boolean }
