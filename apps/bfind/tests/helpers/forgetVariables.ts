/** Deletes the variables of bfind that the machine has: those of its options, and those that its shell wrapper sets. */
export function forgetVariables(): void {
  for (const name of Object.keys(process.env)) {
    if (name.toUpperCase().startsWith('BFIND_')) {
      Reflect.deleteProperty(process.env, name)
    }
  }
}
