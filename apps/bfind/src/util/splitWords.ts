/**
 * The words of a text, split on whitespace: what is typed in the prompt, and the contents of the files searched for
 * its terms, so that a term (which has no whitespace) is in a file exactly when it is in one of its words.
 */
export function splitWords(text: string): string[] {
  return text.split(/\s+/).filter(Boolean)
}
