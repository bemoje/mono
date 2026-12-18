<script setup lang="ts">
import KeyCap from './KeyCap.vue'
import { countOf } from '../utils/countOf'
import type { SiteWorkOrTask } from '../../../src/server/siteFacts'
import { ago } from '../utils/times'
import { computed } from 'vue'
import { goTo } from '../stores/placeState'
import { nowMs } from '../stores/siteData'
import { openCloseForm } from '../stores/workPageState'
import { workAgentsWords } from '../utils/workLook'
import { workOrTaskNameOf } from '../utils/workNames'
import { stageWords } from '../utils/workLook'
import { subtaskProgress } from '../utils/workLook'
import { siteFacts } from '../stores/siteData'
import { useKeys } from '../composables/useKeys'

/**
 * A work or a task, read: a work's subtasks, its stage, the commits, the agents and the decisions. A task's page
 * says why it cannot close yet. The page is `Enter`.
 */
const props = defineProps<{ item: SiteWorkOrTask }>()

const progress = computed(() => {
  return subtaskProgress(props.item)
})

const isAllDone = computed(() => {
  return progress.value !== undefined && progress.value.done === progress.value.all
})

const decisions = computed(() => {
  return (siteFacts.value?.events ?? []).filter((event) => {
    return event.type === 'decision' && (event.work ?? event.task) === props.item.handle
  })
})

const lastDecision = computed(() => {
  const last = decisions.value.at(-1)
  return last?.type === 'decision' ? last.what : ''
})

const agentsWords = computed(() => {
  return workAgentsWords(props.item, nowMs.value)
})

const lastGatePass = computed(() => {
  return props.item.gatePasses.at(-1)
})

/** Why an open task may not close as done yet. */
const closeRefusal = computed(() => {
  return props.item.kind === 'task' && !props.item.closed ? props.item.closeRefusal : undefined
})

function openPage(): void {
  goTo(workOrTaskNameOf(props.item))
}

/** Its page opens with the question of how it ends in the pane: nothing is sent from here. */
function openPageWithCloseForm(): boolean {
  if (props.item.closed) {
    return false
  }
  goTo(workOrTaskNameOf(props.item))
  return openCloseForm()
}

useKeys('work', { closeWork: openPageWithCloseForm })
</script>

<template>
  <div class="ph">
    <span class="ref">{{ workOrTaskNameOf(item) }}</span>
    <span class="h2">{{ item.title }}</span>
    <span v-if="progress" :class="['pill push', isAllDone ? 'p-done' : 'p-idle']"
      ><span class="dot"></span>{{ progress.done }} of {{ progress.all }}</span
    >
  </div>
  <div class="pb">
    <template v-if="item.kind === 'work'">
      <p v-if="isAllDone">Every subtask is done. Claude closes the work when you have looked at it.</p>
      <p v-else-if="progress">
        {{ progress.done }} of {{ countOf(progress.all, 'subtask') }} {{ progress.all === 1 ? 'is' : 'are' }} done.
      </p>
      <p v-else>No subtasks yet.</p>
    </template>
    <p v-else-if="item.closed">
      The task is closed{{ item.closed.outcome === 'done' ? '' : ': it was given up' }}.
    </p>
    <p v-else-if="closeRefusal">It cannot close as done yet: {{ closeRefusal }}.</p>
    <p v-else>It may close as done: nothing holds it.</p>
    <p v-for="line in item.forClaude" :key="line" class="ink2">For Claude: {{ line }}</p>
    <dl class="dl">
      <template v-if="stageWords(item)">
        <dt>Stage</dt>
        <dd>{{ stageWords(item) }}</dd>
      </template>
      <template v-if="item.commits.length">
        <dt>Commits</dt>
        <dd>{{ item.commits.length }}, the last {{ ago(nowMs, item.commits[0]?.at ?? '') }}</dd>
      </template>
      <template v-if="lastGatePass">
        <dt>Gate</dt>
        <dd>yarn {{ lastGatePass.gate }} passed {{ ago(nowMs, lastGatePass.at) }}</dd>
      </template>
      <dt>Agents</dt>
      <dd>{{ agentsWords }}</dd>
      <template v-if="decisions.length">
        <dt>Decisions</dt>
        <dd>{{ decisions.length }}, the last: {{ lastDecision }}</dd>
      </template>
    </dl>
    <div class="row">
      <button class="btn" type="button" @click="openPage">Its story <KeyCap scope="list" action="open" /></button>
      <button v-if="!item.closed" class="btn gh" type="button" @click="openPageWithCloseForm">
        Close it now <KeyCap scope="work" action="closeWork" />
      </button>
    </div>
  </div>
</template>
