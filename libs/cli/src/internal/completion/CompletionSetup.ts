/** What differs between the shells in Tab completion. Each shell has one of these objects. */
export type CompletionSetup = {
  /** The name of the shell, as the help shows it. */
  title: string
  /** The file that the shell loads at each start, which is its profile, as a user writes it: `~/.bashrc`. */
  profile: string
  /** Finds the path of the profile of this user. */
  findProfile: () => Promise<string>
  /**
   * Gives the line for the profile that runs the `command` of the app and loads the script that it prints. It has two
   * forms: the first tests that the app is there before it runs it, and the second does not.
   */
  profileLines: (name: string, command: string) => readonly [checked: string, bare: string]
  /** Matches a text, a comment or an escape in the language of the profile. Each can go on over several lines. */
  spans: RegExp
  /** Matches the end of a line that goes on in the next line. */
  unfinished: RegExp
  /** Gives the command that loads a profile in a shell that is open. Without a path, it loads the default profile. */
  loadCommand: (filepath?: string) => string
  /**
   * Gives the script that completes the app. The first of the `names` is that of the program, and the others are its
   * aliases.
   */
  script: (names: readonly string[]) => string
  /** Gets what was typed out of what the script hands over. */
  argvOf: (handed: readonly string[]) => string[]
}
