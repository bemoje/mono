<script setup lang="ts">
/** The head of a work's page: its name, title, state, subtasks done, stage, what it owes next, and what the owner does with it. */
import KeyCap from './KeyCap.vue'
import { openCloseForm } from '../stores/workPageState'
import { computed } from 'vue'
import { nowMs } from '../stores/siteData'
import { openRecordForm } from '../stores/recordState'
import { workInView } from '../stores/workPageState'
import { NO_DEFINITION_WORDS } from '../utils/workLook'
import { workLook } from '../utils/workLook'
import { reviewWords } from '../utils/workLook'
import { stageWords } from '../utils/workLook'
import { workNameOf } from '../utils/workNames'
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
  if (!work || work.closed) {
    return undefined
  }
  return {
    words: stageWords(work),
    owed: work.owed,
    reviews: reviewWords(work),
    isDefined: work.definition !== undefined,
  }
})
</script>

<template>
  <div v-if="workInView && workLookNow" class="phead">
    <span class="ref">{{ workNameOf(workInView) }}</span>
    <h1 class="h1">{{ workInView.title }}</h1>
    <span :class="['pill', `p-${workLookNow.tone}`]"
      ><span :class="workLookNow.mark"></span>{{ workLookNow.pill }}</span
    >
    <span v-if="progress" class="row">
      <span class="bar"><i :style="{ width: progressWidth(progress) }"></i></span>
      <span class="meta mono">{{ progress.done }} of {{ progress.all }}</span>
    </span>
    <span v-else class="meta">no plan yet</span>
    <span class="grow"></span>
    <button class="btn gh" type="button" :disabled="!workInView.design" @click="showPaper(workInView.design)">
      Design <KeyCap scope="work" action="design" />
    </button>
    <button class="btn gh" type="button" :disabled="!workInView.plan" @click="showPaper(workInView.plan)">
      Plan <KeyCap scope="work" action="plan" />
    </button>
    <template v-if="!workInView.closed">
      <button class="btn" type="button" @click="openRecordForm">
        Record <KeyCap scope="everywhere" action="record" />
      </button>
      <button class="btn gh" type="button" @click="openCloseForm">
        Close <KeyCap scope="work" action="closeWork" />
      </button>
    </template>
    <div v-if="stage" class="pstage">
      <p>
        <b>Stage</b> {{ stage.words }}<span v-if="stage.reviews" class="meta">, reviews: {{ stage.reviews }}</span>
      </p>
      <p class="ink2">Owes next: {{ stage.owed }}</p>
      <p v-if="!stage.isDefined" class="ink2">{{ NO_DEFINITION_WORDS }}</p>
    </div>
  </div>
</template>
