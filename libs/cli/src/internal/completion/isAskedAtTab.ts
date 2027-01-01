const AT_TAB = ['completion', 'candidates', '--at-tab'] as const

/** Whether the words are those that the scripts of Tab completion call the app with. */
export function isAskedAtTab(words: readonly string[]): boolean {
  return AT_TAB.every((word, index) => {
    return words[index] === word
  })
}
