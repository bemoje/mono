<script setup lang="ts">
/**
 * The head of the page of a work or a task: its name, title, state and what the owner does with it; a work's subtasks
 * done, stage and what it owes next; a task's why it cannot close yet.
 */
import KeyCap from './KeyCap.vue'
import { openCloseForm } from '../stores/workPageState'
import { computed } from 'vue'
import { nowMs } from '../stores/siteData'
import { openRecordForm } from '../stores/recordState'
import { workInView } from '../stores/workPageState'
import { designInView } from '../stores/workPageState'
import { specInView } from '../stores/workPageState'
import { planInView } from '../stores/workPageState'
import { NO_DEFINITION_WORDS } from '../utils/workLook'
import { workLook } from '../utils/workLook'
import { stageWords } from '../utils/workLook'
import { workOrTaskNameOf } from '../utils/workNames'
import { workAgentState } from '../utils/workLook'
import { subtaskProgress } from '../utils/workLook'
import { progressWidth } from '../utils/workLook'
import { showPaper } from '../stores/workPageState'
import { siteFacts } from '../stores/siteData'

const progress = computed(() => {
  return workInView.value ? subtaskProgress(workInView.value) : undefined
})

const workLookNow = computed(() => {
  return workInView.value && siteFacts.value
    ? workLook(workInView.value, workAgentState(workInView.value, nowMs.value), progress.value)
    : undefined
})

const stage = computed(() => {
  const work = workInView.value
  if (work?.kind !== 'work' || work.closed) {
    return undefined
  }
  return {
    words: stageWords(work),
    owed: work.owed,
    isDefined: work.definition !== undefined,
  }
})

/** Why an open task may not close as done yet. */
const closeRefusal = computed(() => {
  const task = workInView.value
  return task?.kind === 'task' && !task.closed ? task.closeRefusal : undefined
})
</script>

<template>
  <div v-if="workInView && workLookNow" class="phead">
    <span class="ref">{{ workOrTaskNameOf(workInView) }}</span>
    <h1 class="h1">{{ workInView.title }}</h1>
    <span :class="['pill', `p-${workLookNow.tone}`]"
      ><span :class="workLookNow.mark"></span>{{ workLookNow.pill }}</span
    >
    <span v-if="progress" class="row">
      <span class="bar"><i :style="{ width: progressWidth(progress) }"></i></span>
      <span class="meta mono">{{ progress.done }} of {{ progress.all }}</span>
    </span>
    <span v-else-if="workInView.kind === 'work'" class="meta">no subtasks yet</span>
    <span class="grow"></span>
    <template v-if="workInView.kind === 'work'">
      <button class="btn gh" type="button" :disabled="!specInView" @click="showPaper(specInView)">
        Spec <KeyCap scope="work" action="spec" />
      </button>
      <button class="btn gh" type="button" :disabled="!designInView" @click="showPaper(designInView)">
        Design <KeyCap scope="work" action="design" />
      </button>
      <button class="btn gh" type="button" :disabled="!planInView" @click="showPaper(planInView)">
        Plan <KeyCap scope="work" action="plan" />
      </button>
    </template>
    <template v-if="!workInView.closed">
      <button class="btn" type="button" @click="openRecordForm">
        Record <KeyCap scope="everywhere" action="record" />
      </button>
      <button class="btn gh" type="button" @click="openCloseForm">
        Close <KeyCap scope="work" action="closeWork" />
      </button>
    </template>
    <div v-if="stage" class="pstage">
      <p><b>Stage</b> {{ stage.words }}</p>
      <p class="ink2">Owes next: {{ stage.owed }}</p>
      <p v-if="!stage.isDefined" class="ink2">{{ NO_DEFINITION_WORDS }}</p>
    </div>
    <div v-else-if="closeRefusal" class="pstage">
      <p class="ink2">Cannot close as done yet: {{ closeRefusal }}.</p>
    </div>
  </div>
</template>
