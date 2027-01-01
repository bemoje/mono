/**
 * What Windows says of a file that another process holds: also that the right to it is missing, which elsewhere does
 * not pass with time.
 */
export const WINDOWS_HELD_CODES = ['EACCES', 'EPERM', 'EBUSY'] as const
