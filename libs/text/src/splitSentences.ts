/**
 * Intelligently split a string into sentences.
 * @throws Will throw an error if the input is not a string.
 * @param text Text to split into sentences.
 * @example ```ts
 * splitSentences('Hello world. How are you?');
 * //=> ['Hello world.', 'How are you?']
 * ```
 */
export async function splitSentences(text: string): Promise<string[]> {
  if (!text) {
    return []
  }
  const { split } = await import('sentence-splitter')
  return split(text)
    .filter((node) => {
      return node.type === 'Sentence'
    })
    .map((node) => {
      return node.raw
    })
}
