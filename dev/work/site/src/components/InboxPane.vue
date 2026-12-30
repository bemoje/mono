<script setup lang="ts">
import AgentPane from './AgentPane.vue'
import AnswerForm from './AnswerForm.vue'
import MatterActions from './MatterActions.vue'
import MatterPane from './MatterPane.vue'
import ProposalYesNote from './ProposalYesNote.vue'
import QuestionPane from './QuestionPane.vue'
import { answerDraftKey } from '../stores/draftState'
import { answerableOf } from '../utils/answerable'
import { choiceDraftKey } from '../stores/draftState'
import { computed } from 'vue'
import { selectedRow } from '../stores/inboxState'
import { drafts } from '../stores/draftState'
import { gone } from '../stores/inboxState'
import { useCopy } from '../composables/useCopy'

const { copied, failed: copyFailed, copy } = useCopy()

const insteadWords = computed(() => {
  return selectedRow.value ? `The pane shows ${selectedRow.value.label} instead.` : 'Nothing is left to show.'
})

// When the selected thing went away, the pane says what became of it first, and
// keeps in sight what the owner had typed of an answer to it.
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
      <template v-if="gone.isOwnWrite">Claude hears of it with your next chat message.</template>
      <ProposalYesNote v-if="gone.isOwnWrite && gone.isProposal" :name="gone.name" />
      <template v-if="goneDraft">Your draft is kept: "{{ goneDraft }}"</template>
    </span>
    <button v-if="goneDraft" class="link" type="button" @click="copyGoneDraft">
      {{ copyGoneDraftWords }}
    </button>
    <button class="link" type="button" @click="dismissGoneNotice">Dismiss</button>
  </div>
  <QuestionPane v-if="selectedRow?.thing.kind === 'question' && answerable" :question="selectedRow.thing.question">
    <template #answer><AnswerForm :key="answerable.name" :thing="answerable" /></template>
  </QuestionPane>
  <AgentPane
    v-else-if="selectedRow?.thing.kind === 'agent'"
    :key="selectedRow.thing.agent.id"
    :agent="selectedRow.thing.agent"
    :work-handle="selectedRow.thing.work" />
  <MatterPane v-else-if="selectedRow" :row="selectedRow">
    <template #actions>
      <AnswerForm v-if="answerable" :key="answerable.name" :thing="answerable" />
      <MatterActions v-else :key="selectedRow.name" :row="selectedRow" />
    </template>
  </MatterPane>
  <div v-else class="pb"><p class="meta">Nothing is selected: nothing in the list matches.</p></div>
</template>
