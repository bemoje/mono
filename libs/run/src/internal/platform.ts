/**
 * Which system this process runs on, asked here only: a test of the branch of another system says, through this
 * object, that it runs on that system.
 */
export const platform = {
  isWindows: (): boolean => {
    return process.platform === 'win32'
  },
}
