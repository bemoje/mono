/** What a command that records ends with: the status file written again, and what needs the lead's attention. */
import { attentionLines } from '../status/attention'
import { pruneEventsAndWriteStatus } from '../status/statusFile'
import { runGit } from '../git/runGit'
import { toError } from '@bemoje/object/toError'

/** What a command that records ends with: `refreshStatusForLead`, its lines printed to stderr. */
export function refreshStatusAndPrintAttention(mainCheckout: string): void {
  for (const line of refreshStatusForLead(mainCheckout)) {
    console.error(line)
  }
}

/**
 * The status file written again, and what needs the lead's attention as lines for stderr. A failure here does not
 * fail the command, whose own work is done: the next command writes the status file.
 */
function refreshStatusForLead(mainCheckout: string): string[] {
  try {
    const lines = attentionLines(pruneEventsAndWriteStatus(mainCheckout, runGit), 'lead')
    return lines.length > 0 ? ['Needs your attention (the lead):', ...lines] : []
  } catch (error) {
    return [`The status file was not made again: ${toError(error).message}`]
  }
}
