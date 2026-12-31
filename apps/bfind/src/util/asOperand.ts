/** The path as a program takes it for one: a word that starts with a dash it reads as an option. */
export function asOperand(fspath: string): string {
  return fspath.startsWith('-') ? `./${fspath}` : fspath
}
