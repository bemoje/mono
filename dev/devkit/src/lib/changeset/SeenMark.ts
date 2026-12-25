/** A note that some changed files of a workspace were seen and alter nothing that is built or published. */
export interface SeenMark {
  /** The commit of the last release of the workspace that the files were compared with ('' when it has none). */
  since: string
  /** Each file, as a path from the repo root, with the hash of its content as it was seen (`hashOfFile`). */
  files: Record<string, string>
  /** One line: why they alter nothing. */
  why: string
}
