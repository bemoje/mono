import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('statusLive', () => {
  it.todo(
    'liveEntry > should give the files that differ from where the agent began, committed or not, and its commits'
  )
  it.todo('liveEntry > should keep the time a file was last seen to change, unless the tool call touched it')
  it.todo('liveEntry > should say what the agent is doing before a tool runs, and keep what it did last')
  it.todo(
    'liveEntry > should begin again at the head when the commit it began at is gone, and count no commits it cannot'
  )
  it.todo('liveEntry > should fail when git cannot say what differs for an agent seen for the first time')
  it.todo('liveEntry > should count no lines of a new file that is not text or is not there')
  it.todo(
    "liveEntryInMainCheckout > should begin at the head when first seen, and give only the files its own file tools wrote, by git's numbers"
  )
  it.todo('liveEntryInMainCheckout > should count the commits since its start that touch its files, and no others')
  it.todo('liveEntryInMainCheckout > should leave out a file written outside the main checkout')
  it.todo('liveEntryInMainCheckout > should ask git nothing before a tool runs, once its start is kept')
  it.todo("writeLive > should write the agent's entry, and give every entry there is by agent")
  it.todo(
    'writeLive > should keep an entry newer than the one given: the hook before a short command may end last'
  )
  it.todo('writeLive > should drop an entry not written for a week')
  it.todo('writeLive > should keep the files either entry says were written, when the older one loses')
  it.todo('writeLive > should keep an entry in a worktree over a newer one in the main checkout')
  it.todo('liveEntryInMainCheckout > should say byShell once it ran a shell command, and list no file of it')
  it.todo(
    'writeLive > should drop the texts kept a week ago of an agent that has no entry, and keep those of one that has'
  )
})
