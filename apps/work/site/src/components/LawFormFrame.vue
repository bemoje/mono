<script setup lang="ts">
import type { Refusal } from '../utils/answerWords'
import { computed } from 'vue'
import { lost } from '../stores/workData'
import { sending } from '../stores/writeState'
import { useKeys } from '../composables/useKeys'

/**
 * What the forms of the law book share: the head, the refusal or the Not live banner, the footer with the one key
 * that sends. While a write is under way nothing is sent twice and Esc waits; Esc dismisses a refusal first, then
 * closes the form and keeps the draft; Cancel closes it and drops the draft.
 */
const props = defineProps<{
  title: string
  note: string
  action: string
  busyWord: string
  canSend: boolean
  isBusy: boolean
  refusal?: Refusal | undefined
}>()
const emit = defineEmits<{ send: []; close: []; dismiss: []; discard: [] }>()

const isSendable = computed(() => {
  return props.canSend && !sending.value && !lost.value
})

const lostWords = computed(() => {
  return lost.value?.why === 'restarted'
    ? 'The server was started again: reload this page to go on.'
    : 'Nothing can be sent until the server is back.'
})

useKeys('form', {
  send: () => {
    if (!isSendable.value) {
      return false
    }
    emit('send')
    return true
  },
  close: () => {
    if (sending.value) {
      return true
    }
    if (props.refusal) {
      emit('dismiss')
    } else {
      emit('close')
    }
    return true
  },
})
</script>

<template>
  <div class="ph">
    <b>{{ title }}</b><span class="meta">{{ note }}</span
    ><span class="kbd push">Esc</span>
  </div>
  <div class="pb form">
    <div v-if="refusal" class="banner p-err" role="alert">
      <svg
        viewBox="0 0 24 24"
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        aria-hidden="true">
        <circle cx="12" cy="12" r="9"></circle>
        <path d="M12 8v5M12 16.5v.5"></path>
      </svg>
      <span class="grow">
        <b>{{ refusal.head }}</b> {{ refusal.reason }} Everything you typed is kept.
      </span>
      <button class="link" type="button" @click="emit('dismiss')">Dismiss</button>
    </div>
    <div v-else-if="lost" class="banner p-quiet" role="status">
      <span> <b>Not live.</b> {{ lostWords }} Everything you typed is kept. </span>
    </div>
    <slot></slot>
  </div>
  <div class="pf">
    <button class="btn pri" type="button" :disabled="!isSendable" @click="emit('send')">
      {{ isBusy ? busyWord : action }} <span class="kbd">Ctrl Enter</span>
    </button>
    <button
      class="btn gh"
      type="button"
      :disabled="Boolean(sending)"
      title="Close it and drop what is typed"
      @click="emit('discard')">
      Cancel
    </button>
    <span class="meta push"><slot name="note"></slot></span>
  </div>
</template>
