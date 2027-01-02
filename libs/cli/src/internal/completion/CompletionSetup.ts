/** What completion takes in one shell. */
export type CompletionSetup = {
  /** the name of the shell */
  title: string
  /** the file that the shell loads at each start */
  profile: string
  /** where that file of the user is */
  findProfile: () => Promise<string>
  /**
   * what that file has, to run a command of the app that prints the script: as it is written to one, and without
   * the check that the app is there
   */
  profileLines: (name: string, command: string) => readonly [checked: string, bare: string]
  /** a text, a comment or an escape of the language of that file, each of which may span lines */
  spans: RegExp
  /** the end of a line that is not whole without the next one */
  unfinished: RegExp
  /** what loads a profile in a shell that is open: the default one without a path */
  loadCommand: (filepath?: string) => string
  /** the script that completes the app when it is typed by one of the names, the first that of the program */
  script: (names: readonly string[]) => string
  /** the words typed, of those that the script hands over */
  wordsOf: (handed: readonly string[]) => string[]
}
