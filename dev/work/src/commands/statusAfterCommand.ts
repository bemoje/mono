/** What a command that records ends with: the status file written again, and what needs the lead's attention. */
import { approvalPromptLines } from './approvalPromptLines'
import { attentionLines } from '../status/attention'
import { refreshStatus } from '../status/statusFile'
import { runGit } from '../git/runGit'
import { toError } from '@bemoje/fn/toError'

/** What a command that records ends with: `refreshStatusForLead`, its lines printed to stderr. */
export async function refreshStatusAndPrintAttention(mainCheckout: string): Promise<void> {
  for (const line of await refreshStatusForLead(mainCheckout)) {
    console.error(line)
  }
}

/**
 * The status file written again, then what needs the lead's attention and the owner reviews to ask, as lines for
 * stderr. A failure here does not
 * fail the command, whose own work is done: the next command writes the status file.
 */
async function refreshStatusForLead(mainCheckout: string): Promise<string[]> {
  try {
    const lines = attentionLines(refreshStatus(mainCheckout, runGit), 'lead')
    const attention = lines.length > 0 ? ['Needs your attention (the lead):', ...lines] : []
    return [...attention, ...(await approvalPromptLines(mainCheckout))]
  } catch (error) {
    return [`The status file was not made again: ${toError(error).message}`]
  }
}
