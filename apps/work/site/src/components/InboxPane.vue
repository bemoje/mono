<script setup lang="ts">
import AgentSummary from './AgentSummary.vue'
import type { InboxRow } from '../utils/inboxRows'
import MatterPane from './MatterPane.vue'
import PieceSummary from './PieceSummary.vue'
import QuestionPane from './QuestionPane.vue'
import { current } from '../stores/inboxState'
import { gone } from '../stores/inboxState'

/**
 * What the selected row of the Inbox shows, by its kind. A question's `answer` slot is where Task 9 mounts
 * `AnswerPane`, and a matter's `actions` slot where the keys of a thing that needs the owner go; an agent has its
 * own pane in Task 11. When the selected thing went away, the pane says what became of it first.
 */
function nameOf(row: InboxRow): string {
  return row.thing.kind === 'line' ? `line ${row.label}` : row.label
}

function dismiss(): void {
  gone.value = undefined
}
</script>

<template>
  <div v-if="gone" class="banner p-quiet gone" role="status">
    <span class="grow">
      <b>{{ gone.words }}</b>
      {{ current ? `The pane shows ${nameOf(current)} instead.` : 'Nothing is left to show.' }}
    </span>
    <button class="link" type="button" @click="dismiss">Dismiss</button>
  </div>
  <QuestionPane v-if="current?.thing.kind === 'question'" :question="current.thing.question" />
  <AgentSummary v-else-if="current?.thing.kind === 'agent'" :row="current" />
  <PieceSummary v-else-if="current?.thing.kind === 'piece'" :piece="current.thing.piece" />
  <MatterPane v-else-if="current" :row="current" />
  <div v-else class="pb"><p class="meta">Nothing is selected: nothing in the list matches.</p></div>
</template>
