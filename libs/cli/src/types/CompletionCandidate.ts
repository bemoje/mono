/** One suggestion at the cursor: the text that goes on the command line, and what the shell says about it. */
export type CompletionCandidate = {
  /** What is put on the command line when the user picks the candidate. */
  text: string
  /** What the help says about the candidate. It is empty when the help says nothing. */
  description: string
  /** What a menu shows for the candidate, where that is not `text`: `-v, --verbose` for `--verbose`. */
  term?: string
}
