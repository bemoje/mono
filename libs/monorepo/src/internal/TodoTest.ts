/** A test that is only named: `it.todo('...')`, `test.todo('...')`, `describe.todo('...')`. */
export type TodoTest = { readonly filepath: string; readonly line: number; readonly name: string }
