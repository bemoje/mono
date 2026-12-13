<script setup lang="ts">
import type { Refusal } from '../utils/refusals'
import WriteBanner from './WriteBanner.vue'
import { computed } from 'vue'
import { connectionLost } from '../stores/siteData'
import { hasFilterFieldFocus } from '../stores/filterFieldState'
import { writeUnderWay } from '../stores/writeState'
import { useKeys } from '../composables/useKeys'

/**
 * What the forms in the pane share (a law, an event): the head, the refusal or the Not live banner, the footer with
 * the one key that sends. While a write is under way nothing is sent twice and Esc waits; Esc dismisses a refusal
 * first, then closes the form and keeps the draft; Cancel closes it and drops the draft.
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
  return props.canSend && !writeUnderWay.value && !connectionLost.value
})

useKeys('form', {
  send: () => {
    if (!isSendable.value) {
      return false
    }
    emit('send')
    return true
  },
})

/** Esc in the list's filter field is the filter's, though the form was opened after it. */
useKeys(
  'form',
  {
    close: () => {
      if (writeUnderWay.value) {
        return true
      }
      if (props.refusal) {
        emit('dismiss')
      } else {
        emit('close')
      }
      return true
    },
  },
  () => {
    return !hasFilterFieldFocus.value
  }
)
</script>

<template>
  <div class="ph">
    <b>{{ title }}</b><span class="meta">{{ note }}</span
    ><slot name="ref"></slot><span class="kbd push">Esc</span>
  </div>
  <div class="pb form">
    <WriteBanner :refusal="refusal" kept="Everything you typed is kept." @dismiss="emit('dismiss')" />
    <slot></slot>
  </div>
  <div class="pf">
    <button class="btn pri" type="button" :disabled="!isSendable" @click="emit('send')">
      {{ isBusy ? busyWord : action }} <span class="kbd">Ctrl Enter</span>
    </button>
    <button
      class="btn gh"
      type="button"
      :disabled="Boolean(writeUnderWay)"
      title="Close it and drop what is typed"
      @click="emit('discard')">
      Cancel
    </button>
    <span class="meta push"><slot name="note"></slot></span>
  </div>
</template>
