import type { GivenOption } from '@bemoje/cli/GivenOption'

// The start of a Windows path, as `C:/`: Git Bash makes one of a word that
// starts with `/`, also after `!`
const WINDOWS_PATH = /^!*[A-Za-z]:\//

/**
 * Throws for a regex of the content, also one that is taken out, that Git Bash made a Windows path, as it does of a
 * word of the command line: `/usememo/i` becomes `C:/Program Files/Git/usememo/i`, and its backslashes slashes. It
 * leaves `\/usememo/i` as it is.
 */
export function assertNoRegexMadePath(given: readonly GivenOption[]): void {
  if (!process.env.MSYSTEM) {
    return
  }
  const madePath = given
    .flatMap(({ option, values }) => {
      return option.name === 'text' ? values : []
    })
    .find((regex) => {
      return WINDOWS_PATH.test(regex)
    })
  if (madePath) {
    throw new Error(
      `Git Bash made a regex a path: ${madePath}. Write a backslash before it, as in '\\/usememo/i', which it leaves as it is.`
    )
  }
}
