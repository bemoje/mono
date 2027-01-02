import { COMPLETION_SETUPS } from '../COMPLETION_SETUPS'
import type { ProfileRequest } from './ProfileRequest'
import path from 'node:path'

/** The profile that is to be changed: the one given, else the default one of the shell. */
export async function findProfilePath({ shell, profile }: ProfileRequest): Promise<string> {
  return profile === undefined ? await COMPLETION_SETUPS[shell].findProfile() : path.resolve(profile)
}
