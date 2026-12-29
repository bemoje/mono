/**
 * The words of a camel case text. A word starts at an upper case letter that does not follow another, and everything
 * else stays in the word before it.
 * @example
 * splitCamelCase('someCamel10HTMLCase') //=> ['some', 'Camel10', 'HTMLCase']
 */
export function splitCamelCase(word: string): string[] {
  return word ? word.split(/(?=\p{Lu})(?<!\p{Lu}\p{M}*)/u) : []
}
