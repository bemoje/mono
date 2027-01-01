/**
 * Raised when a build finds or saves otherwise than before: an index of an earlier version is outdated. One of a later
 * version is not, or two versions of bfind on one machine would each build anew what the other built. 2: every path is
 * indexed, also one whose inode was taken for that of another.
 */
export const INDEX_VERSION = 2
