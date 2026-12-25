<script setup lang="ts">
import KeyCap from './KeyCap.vue'
import type { Refusal } from '../utils/refusals'
import WriteBanner from './WriteBanner.vue'
import { computed } from 'vue'
import { connectionLost } from '../stores/siteData'
import { hasFilterFieldFocus } from '../stores/filterFieldState'
import { dismissOrClose } from '../stores/writeState'
import { isAnyWriteUnderWay } from '../stores/writeState'
import { useKeys } from '../composables/useKeys'

/**
 * What the forms in the pane share (a law, an event): the head, the refusal or the Not live banner, the footer with
 * the one key that sends. While a write is under way nothing is sent twice and Esc waits; Esc dismisses a refusal
 * first, then closes the form and keeps the draft; Cancel closes it and drops the draft.
 */
const props = defineProps<{
  title: string
  /** Says more of the form, after its title: `on`, `numbers are never reused`. */
  subtitle: string
  /** The send button's words: `Make LAW-6`. */
  sendLabel: string
  /** Its words while its write is under way: `Making`. */
  sendingLabel: string
  /** Whether what is filled in is enough to send. */
  canSend: boolean
  /** Whether this form's own write is under way. */
  isSending: boolean
  refusal?: Refusal | undefined
}>()
const emit = defineEmits<{ send: []; close: []; dismiss: []; discard: [] }>()

const isSendable = computed(() => {
  return props.canSend && !isAnyWriteUnderWay.value && !connectionLost.value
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
      dismissOrClose(props.refusal, {
        dismiss: () => {
          emit('dismiss')
        },
        close: () => {
          emit('close')
        },
      })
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
    <b>{{ title }}</b><span class="meta">{{ subtitle }}</span
    ><slot name="ref"></slot><KeyCap class="push" scope="form" action="close" />
  </div>
  <div class="pb form">
    <WriteBanner :refusal="refusal" kept="Everything you typed is kept." @dismiss="emit('dismiss')" />
    <slot></slot>
  </div>
  <div class="pf">
    <button class="btn pri" type="button" :disabled="!isSendable" @click="emit('send')">
      {{ isSending ? sendingLabel : sendLabel }} <KeyCap scope="form" action="send" />
    </button>
    <button
      class="btn gh"
      type="button"
      :disabled="isAnyWriteUnderWay"
      title="Close it and drop what is typed"
      @click="emit('discard')">
      Cancel
    </button>
    <span class="meta push"><slot name="note"></slot></span>
  </div>
</template>
