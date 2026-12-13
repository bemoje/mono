<script setup lang="ts">
import type { Refusal } from '../utils/answerWords'
import { connectionLost } from '../stores/siteData'
import { notLiveWords } from '../utils/answerWords'

/**
 * What a form says of its write: the server's refusal, or else that the server is not live. `kept` says what stays
 * in the form (`Everything you typed is kept.`).
 */
defineProps<{ refusal?: Refusal | undefined; kept: string }>()
const emit = defineEmits<{ dismiss: [] }>()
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
  <div v-else-if="connectionLost" class="banner p-quiet" role="status">
    <span> <b>Not live.</b> {{ notLiveWords(connectionLost) }} {{ kept }} </span>
  </div>
</template>
