import { COMPLETION_SETUPS } from '../COMPLETION_SETUPS'
import type { ProfileRequest } from './ProfileRequest'
import path from 'node:path'

/** Gives the path of the profile to change: the one that the user typed, or else the default profile of the shell. */
export async function findProfilePath({ shell, profile }: ProfileRequest): Promise<string> {
  return profile === undefined ? await COMPLETION_SETUPS[shell].findProfile() : path.resolve(profile)
}
