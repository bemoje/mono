<script setup lang="ts">
import AgentPane from './AgentPane.vue'
import AnswerPane from './AnswerPane.vue'
import type { InboxRow } from '../utils/inboxRows'
import MatterActions from './MatterActions.vue'
import MatterPane from './MatterPane.vue'
import PieceSummary from './PieceSummary.vue'
import QuestionPane from './QuestionPane.vue'
import { answerableOfProposal } from '../utils/answerable'
import { answerableOfQuestion } from '../utils/answerable'
import { computed } from 'vue'
import { selectedRow } from '../stores/inboxState'
import { drafts } from '../stores/placeState'
import { gone } from '../stores/inboxState'
import { lastReceiptLabel } from '../stores/writeState'
import { receipts } from '../stores/writeState'
import { useCopy } from '../composables/useCopy'

/**
 * What the selected row of the Inbox shows, by its kind. A question and a law proposal are answered in the pane
 * (`AnswerPane`), a put-off thing, a doubt and a breach are settled by `MatterActions`; an agent has its own pane,
 * `AgentPane`. When the selected thing went away, the pane says what became of it first, and keeps the owner's unsent
 * draft of it in sight.
 */
const { copied, copy } = useCopy()

function nameOf(row: InboxRow): string {
  return row.thing.kind === 'line' ? `line ${row.label}` : row.label
}

function dismiss(): void {
  gone.value = undefined
}

const receipt = computed(() => {
  return selectedRow.value ? receipts[selectedRow.value.name] : undefined
})

/** Claude hears of what the owner answered or settled here with their next chat message. */
const isOwnWrite = computed(() => {
  return Boolean(gone.value && lastReceiptLabel.value && gone.value.words.startsWith(`${lastReceiptLabel.value} `))
})

/** What the owner had typed of an answer to the thing that went away. */
const goneDraft = computed(() => {
  const name = gone.value?.name
  const [words, option] = [drafts[`answer/${name}`], drafts[`choice/${name}`]]
  return [option === undefined ? '' : `option ${Number(option) + 1}`, words ?? ''].filter(Boolean).join(': ')
})

function copyDraft(): void {
  void copy(goneDraft.value)
}

const answerable = computed(() => {
  const row = selectedRow.value
  if (row?.thing.kind === 'question') {
    return answerableOfQuestion(row.thing.question, row.name)
  }
  return row?.thing.kind === 'proposal' ? answerableOfProposal(row.thing.event, row.name) : undefined
})
</script>

<template>
  <div v-if="gone" class="banner p-quiet gone" role="status">
    <span class="grow">
      <b>{{ gone.words }}</b>
      {{ selectedRow ? `The pane shows ${nameOf(selectedRow)} instead.` : 'Nothing is left to show.' }}
      <template v-if="isOwnWrite">Claude hears of it with your next chat message.</template>
      <template v-if="goneDraft">Your draft is kept: "{{ goneDraft }}"</template>
    </span>
    <button v-if="goneDraft" class="link" type="button" @click="copyDraft">
      {{ copied ? 'Copied' : 'Copy' }}
    </button>
    <button class="link" type="button" @click="dismiss">Dismiss</button>
  </div>
  <QuestionPane
    v-if="selectedRow?.thing.kind === 'question' && answerable"
    :question="selectedRow.thing.question"
    :receipt>
    <template #answer><AnswerPane :key="answerable.name" :thing="answerable" /></template>
  </QuestionPane>
  <AgentPane
    v-else-if="selectedRow?.thing.kind === 'agent'"
    :key="selectedRow.thing.agent.id"
    :agent="selectedRow.thing.agent"
    :work="selectedRow.thing.work" />
  <PieceSummary v-else-if="selectedRow?.thing.kind === 'piece'" :piece="selectedRow.thing.piece" />
  <MatterPane v-else-if="selectedRow" :row="selectedRow" :receipt>
    <template #actions>
      <AnswerPane v-if="answerable" :key="answerable.name" :thing="answerable" />
      <MatterActions v-else :key="selectedRow.name" :row="selectedRow" />
    </template>
  </MatterPane>
  <div v-else class="pb"><p class="meta">Nothing is selected: nothing in the list matches.</p></div>
</template>
