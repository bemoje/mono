/** What an install or an uninstall changes in the text of a profile. */
export type ProfileChange = {
  text: string
  /** The lines that are taken out, or that stand only in the new block now. */
  taken: string
  /**
   * The numbers of the lines that have a line of the app in them and stay, because they hold more, or are part of
   * something longer.
   */
  left: readonly number[]
}
