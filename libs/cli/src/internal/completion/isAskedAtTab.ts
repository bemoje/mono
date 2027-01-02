const AT_TAB = ['completion', 'candidates', '--at-tab'] as const

/** Whether the words are those that the scripts of Tab completion call the app with. */
export function isAskedAtTab(argv: readonly string[]): boolean {
  return AT_TAB.every((item, index) => {
    return argv[index] === item
  })
}
