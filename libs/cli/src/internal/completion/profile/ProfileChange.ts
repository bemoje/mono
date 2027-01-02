/** What an install or an uninstall makes of the text of a profile. */
export type ProfileChange = {
  text: string
  /** what is in it no more, or only in the new block */
  taken: string
  /** the numbers of the lines that hold one of the app, but are more, or part of more: they stay */
  left: readonly number[]
}
