<script setup lang="ts">
import KeyCap from './KeyCap.vue'
import { countOf } from '../utils/countOf'
import type { SiteWork } from '../../../src/server/siteFacts'
import { ago } from '../utils/times'
import { computed } from 'vue'
import { goTo } from '../stores/placeState'
import { nowMs } from '../stores/siteData'
import { openCloseForm } from '../stores/workPageState'
import { workAgentsWords } from '../utils/workLook'
import { workNameOf } from '../utils/workNames'
import { stageWords } from '../utils/workLook'
import { subtaskProgress } from '../utils/workLook'
import { siteFacts } from '../stores/siteData'
import { useKeys } from '../composables/useKeys'

/** A work, read: where its subtasks are, its commits, its agents, its decisions. Its page is `Enter`. */
const props = defineProps<{ work: SiteWork }>()

const progress = computed(() => {
  return subtaskProgress(props.work)
})

const isAllDone = computed(() => {
  return progress.value !== undefined && progress.value.done === progress.value.all
})

const decisions = computed(() => {
  return (siteFacts.value?.events ?? []).filter((event) => {
    return event.type === 'decision' && event.work === props.work.handle
  })
})

const lastDecision = computed(() => {
  const last = decisions.value.at(-1)
  return last?.type === 'decision' ? last.what : ''
})

const agentsWords = computed(() => {
  return workAgentsWords(props.work, nowMs.value)
})

function openPage(): void {
  goTo(workNameOf(props.work))
}

/** Its page opens with the question of how it ends in the pane: nothing is sent from here. */
function openPageWithCloseForm(): boolean {
  if (props.work.closed) {
    return false
  }
  goTo(workNameOf(props.work))
  return openCloseForm()
}

useKeys('work', { closeWork: openPageWithCloseForm })
</script>

<template>
  <div class="ph">
    <span class="ref">{{ workNameOf(work) }}</span>
    <span class="h2">{{ work.title }}</span>
    <span v-if="progress" :class="['pill push', isAllDone ? 'p-done' : 'p-idle']"
      ><span class="dot"></span>{{ progress.done }} of {{ progress.all }}</span
    >
  </div>
  <div class="pb">
    <p v-if="isAllDone">Every subtask is done. Claude closes the work when you have looked at it.</p>
    <p v-else-if="progress">
      {{ progress.done }} of {{ countOf(progress.all, 'subtask') }} {{ progress.all === 1 ? 'is' : 'are' }} done.
    </p>
    <p v-else>No plan yet.</p>
    <p v-for="item in work.forClaude" :key="item" class="ink2">For Claude: {{ item }}</p>
    <dl class="dl">
      <template v-if="stageWords(work)">
        <dt>Stage</dt>
        <dd>{{ stageWords(work) }}</dd>
      </template>
      <template v-if="work.commits.length">
        <dt>Commits</dt>
        <dd>{{ work.commits.length }}, the last {{ ago(nowMs, work.commits[0]?.at ?? '') }}</dd>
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
      <button v-if="!work.closed" class="btn gh" type="button" @click="openPageWithCloseForm">
        Close it now <KeyCap scope="work" action="closeWork" />
      </button>
    </div>
  </div>
</template>
