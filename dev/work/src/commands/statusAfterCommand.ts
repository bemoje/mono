import { approvalPromptLines } from './approvalPromptLines'
import { attentionLines } from '../status/attention'
import { refreshStatus } from '../status/statusFile'
import { runGit } from '../git/runGit'
import { toError } from '@bemoje/fn/toError'

/**
 * What a command that records ends with: the status file written again, then what needs the lead's attention and the
 * owner reviews to ask, printed to stderr.
 */
export function refreshStatusAndPrintAttention(mainCheckout: string): void {
  for (const line of refreshStatusForLead(mainCheckout)) {
    console.error(line)
  }
}

// A failure here does not fail the command, whose own work is done: the next
// command writes the status file
function refreshStatusForLead(mainCheckout: string): string[] {
  try {
    const lines = attentionLines(refreshStatus(mainCheckout, runGit), 'lead')
    const attention = lines.length > 0 ? ['Needs your attention (the lead):', ...lines] : []
    return [...attention, ...approvalPromptLines(mainCheckout)]
  } catch (error) {
    return [`The status file was not made again: ${toError(error).message}`]
  }
}
