<script setup lang="ts">
/**
 * What the selected row of the Inbox shows, by its kind. A question and a law proposal are answered in the pane
 * (`AnswerForm`), a put-off thing, a doubt and a breach are settled by `MatterActions`; an agent has its own pane,
 * `AgentPane`. When the selected thing went away, the pane says what became of it first, and keeps the owner's unsent
 * draft of it in sight.
 */
import AgentPane from './AgentPane.vue'
import AnswerForm from './AnswerForm.vue'
import type { InboxRow } from '../utils/inboxRows'
import MatterActions from './MatterActions.vue'
import MatterPane from './MatterPane.vue'
import PieceSummary from './PieceSummary.vue'
import ProposalYesNote from './ProposalYesNote.vue'
import QuestionPane from './QuestionPane.vue'
import { answerDraftKey } from '../stores/draftState'
import { answerableOf } from '../utils/answerable'
import { choiceDraftKey } from '../stores/draftState'
import { computed } from 'vue'
import { selectedRow } from '../stores/inboxState'
import { drafts } from '../stores/draftState'
import { gone } from '../stores/inboxState'
import { lastReceiptLabel } from '../stores/writeState'
import { receipts } from '../stores/writeState'
import { useCopy } from '../composables/useCopy'

const { copied, failed: copyFailed, copy } = useCopy()

const receipt = computed(() => {
  return selectedRow.value ? receipts[selectedRow.value.name] : undefined
})

const insteadWords = computed(() => {
  return selectedRow.value
    ? `The pane shows ${labelOfRow(selectedRow.value)} instead.`
    : 'Nothing is left to show.'
})

/** Whether the thing went away by the owner's own answer or settling here: Claude hears of it. */
const isOwnWrite = computed(() => {
  return Boolean(gone.value && lastReceiptLabel.value && gone.value.label === lastReceiptLabel.value)
})

/** What the owner had typed of an answer to the thing that went away. */
const goneDraft = computed(() => {
  const name = gone.value?.name ?? ''
  const [words, option] = [drafts[answerDraftKey(name)], drafts[choiceDraftKey(name)]]
  return [option === undefined ? '' : `option ${Number(option) + 1}`, words ?? ''].filter(Boolean).join(': ')
})

const copyGoneDraftWords = computed(() => {
  if (copied.value) {
    return 'Copied'
  }
  return copyFailed.value ? 'Not copied' : 'Copy'
})

const answerable = computed(() => {
  return selectedRow.value ? answerableOf(selectedRow.value) : undefined
})

/** What the banner calls a row: a line of the order is `line 3`. */
function labelOfRow(row: InboxRow): string {
  return row.thing.kind === 'line' ? `line ${row.label}` : row.label
}

function dismissGoneNotice(): void {
  gone.value = undefined
}

function copyGoneDraft(): void {
  void copy(goneDraft.value)
}
</script>

<template>
  <div v-if="gone" class="banner p-quiet gone" role="status">
    <span class="grow">
      <b>{{ gone.words }}</b>
      {{ insteadWords }}
      <template v-if="isOwnWrite">Claude hears of it with your next chat message.</template>
      <ProposalYesNote v-if="isOwnWrite && gone.isProposal" :name="gone.name" />
      <template v-if="goneDraft">Your draft is kept: "{{ goneDraft }}"</template>
    </span>
    <button v-if="goneDraft" class="link" type="button" @click="copyGoneDraft">
      {{ copyGoneDraftWords }}
    </button>
    <button class="link" type="button" @click="dismissGoneNotice">Dismiss</button>
  </div>
  <QuestionPane
    v-if="selectedRow?.thing.kind === 'question' && answerable"
    :question="selectedRow.thing.question"
    :receipt>
    <template #answer><AnswerForm :key="answerable.name" :thing="answerable" /></template>
  </QuestionPane>
  <AgentPane
    v-else-if="selectedRow?.thing.kind === 'agent'"
    :key="selectedRow.thing.agent.id"
    :agent="selectedRow.thing.agent"
    :piece-handle="selectedRow.thing.work" />
  <PieceSummary v-else-if="selectedRow?.thing.kind === 'piece'" :piece="selectedRow.thing.piece" />
  <MatterPane v-else-if="selectedRow" :row="selectedRow" :receipt>
    <template #actions>
      <AnswerForm v-if="answerable" :key="answerable.name" :thing="answerable" />
      <MatterActions v-else :key="selectedRow.name" :row="selectedRow" />
    </template>
  </MatterPane>
  <div v-else class="pb"><p class="meta">Nothing is selected: nothing in the list matches.</p></div>
</template>
