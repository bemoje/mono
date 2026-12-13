<script setup lang="ts">
import type { Refusal } from '../utils/answerWords'
import { computed } from 'vue'
import { lost } from '../stores/workData'

/**
 * What a form says of its write: the server's refusal, or else that the server is not live. `kept` says what stays
 * in the form (`Everything you typed is kept.`).
 */
defineProps<{ refusal?: Refusal | undefined; kept: string }>()
const emit = defineEmits<{ dismiss: [] }>()

const lostWords = computed(() => {
  return lost.value?.why === 'restarted'
    ? 'The server was started again: reload this page to go on.'
    : 'Nothing can be sent until the server is back.'
})
</script>

<template>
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
      <b>{{ refusal.head }}</b> {{ refusal.reason }} {{ kept }}
    </span>
    <button class="link" type="button" @click="emit('dismiss')">Dismiss</button>
  </div>
  <div v-else-if="lost" class="banner p-quiet" role="status">
    <span> <b>Not live.</b> {{ lostWords }} {{ kept }} </span>
  </div>
</template>
