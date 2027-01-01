/** What completion takes in one shell. */
export type CompletionSetup = {
  /** the name of the shell */
  title: string
  /** the file that the shell loads at each start */
  profile: string
  /** what that file has, to load the script of the app */
  profileLine: (name: string) => string
  /** the script that completes the app when it is typed by one of the names, the first that of the program */
  script: (names: readonly string[]) => string
  /** the words typed, of those that the script hands over */
  wordsOf: (handed: readonly string[]) => string[]
}
