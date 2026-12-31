import { isFileSystemError } from '../fileSystemError'
import { toError } from '@bemoje/fn/toError'
import fs from 'node:fs'
import path from 'node:path'
import { stringField } from './hookInput'

const TRANSCRIPT_EXTENSION = '.jsonl'

/**
 * Claude Code's ID of the call that started the sub agent `agent`, which its dispatch is recorded with: from the file
 * that Claude Code keeps of each beside the transcript of its session, from its start. None when that cannot be read: its
 * docs do not promise the file.
 */
export function callOfAgent(hookInput: unknown, agent: string): string | undefined {
  const transcript = stringField(hookInput, 'transcript_path')
  if (!transcript) {
    return undefined
  }
  const session = path.join(path.dirname(transcript), path.basename(transcript, TRANSCRIPT_EXTENSION))
  return stringField(readJson(path.join(session, 'subagents', `agent-${agent}.meta.json`)), 'toolUseId')
}

function readJson(file: string): unknown {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    if (!isFileSystemError(error) && !(error instanceof SyntaxError)) {
      throw toError(error)
    }
    return undefined
  }
}
