<script setup lang="ts">
import CloseWorkForm from './CloseWorkForm.vue'
import GateTail from './GateTail.vue'
import HoldForm from './HoldForm.vue'
import IsAt from './IsAt.vue'
import KeyCap from './KeyCap.vue'
import MarkdownText from './MarkdownText.vue'
import RecordPane from './RecordPane.vue'
import type { SiteWorkPage } from '../../../src/server/siteTypes'
import StartControl from './StartControl.vue'
import StartForm from './StartForm.vue'
import { computed } from 'vue'
import { openFormName } from '../stores/placeState'
import { openRecordForm } from '../stores/recordState'
import { sayDeclined } from '../stores/declinedState'
import { useKeys } from '../composables/useKeys'
import { wordsOfHtml } from '../utils/paperHtml'

// The head of a work's page: what it is, where it is, and what the owner can do
// with it. Each form opens in place under it.
const props = defineProps<{ work: SiteWorkPage }>()

const isEnded = computed(() => {
  return props.work.isAt.at === 'end'
})

const target = computed(() => {
  const { name, handle, title } = props.work
  return { label: name, handle, title: wordsOfHtml(title.html) }
})

const isHeld = computed(() => {
  return props.work.isAt.at === 'hold'
})

const askedAt = computed(() => {
  return props.work.isAt.at === 'hold' ? props.work.isAt.startAskedAt : undefined
})

const pillClass = computed(() => {
  const { isAt, waitsOn } = props.work
  if (isAt.at === 'end') {
    return isAt.outcome === 'done' ? 'p-done' : 'p-idle'
  }
  if (isAt.at === 'hold') {
    return 'p-quiet'
  }
  return waitsOn.length ? 'p-attn' : 'p-run'
})

const isRunning = computed(() => {
  return !isEnded.value && !isHeld.value && props.work.isAt.at !== 'task'
})

// A gate with no agent is shown with its subtask, when the work has one
const ownGate = computed(() => {
  const hasGateSubtask = props.work.subtasks.some((subtask) => {
    return subtask.kind === 'gate'
  })
  return hasGateSubtask ? undefined : props.work.gate
})

function openCloseForm(): boolean {
  if (isEnded.value) {
    return sayDeclined(`${props.work.name} is closed already.`)
  }
  openFormName.value = 'close'
  return true
}

function openHoldForm(): boolean {
  if (isEnded.value || isHeld.value) {
    return sayDeclined(`${props.work.name} is ${isEnded.value ? 'closed' : 'on hold already'}.`)
  }
  openFormName.value = 'hold'
  return true
}

function openStartForm(): boolean {
  if (askedAt.value) {
    return sayDeclined(`You asked to start ${props.work.name} before.`)
  }
  if (!isHeld.value) {
    return sayDeclined(`${props.work.name} is not on hold.`)
  }
  openFormName.value = 'start'
  return true
}

useKeys('work', { closeWork: openCloseForm, hold: openHoldForm, start: openStartForm })
</script>

<template>
  <header class="work-head">
    <span class="mono quiet">{{ work.name }}</span>
    <h1 class="h1"><MarkdownText inline :text="work.title" /></h1>
    <span :class="['pill', 'state', pillClass]">
      <span v-if="isRunning">running:</span>
      <IsAt :is-at="work.isAt" />
    </span>
    <span v-if="!isEnded" class="row wrap push">
      <button class="btn" type="button" @click="openRecordForm">
        Record <KeyCap scope="everywhere" action="record" />
      </button>
      <button v-if="!isHeld" class="btn" type="button" @click="openHoldForm">
        Hold <KeyCap scope="work" action="hold" />
      </button>
      <StartControl v-else :asked-at="askedAt" has-key @start="openStartForm" />
      <button class="btn" type="button" @click="openCloseForm">
        Close <KeyCap scope="work" action="closeWork" />
      </button>
    </span>
  </header>
  <p v-for="(blocked, at) in work.blockedOn" :key="at" class="c-attn">
    Blocked on <MarkdownText inline :text="blocked" />
  </p>
  <ul v-if="work.isAt.at === 'no-definition'" class="problems">
    <li v-for="problem in work.isAt.problems" :key="problem">{{ problem }}</li>
  </ul>
  <div v-if="openFormName === 'record'" class="card formbox"><RecordPane /></div>
  <div v-else-if="openFormName === 'hold'" class="card formbox"><HoldForm :target="target" /></div>
  <div v-else-if="openFormName === 'start'" class="card formbox"><StartForm :target="target" /></div>
  <div v-else-if="openFormName === 'close'" class="card formbox"><CloseWorkForm :item="work" /></div>
  <GateTail v-if="ownGate" :key="ownGate.run" :gate="ownGate" />
</template>
