<script setup lang="ts">
import KeyCap from './KeyCap.vue'
import { nowMs } from '../stores/shellData'
import { timeText } from '../utils/times'

defineProps<{
  /** When the owner asked before: it is asked once. */
  askedAt?: string
  /** Shows the key that starts it, where the page has one. */
  hasKey?: boolean
}>()
const emit = defineEmits<{ start: [] }>()
</script>

<template>
  <span v-if="askedAt" class="meta">
    You asked {{ timeText(nowMs, askedAt) }} to start it: Claude hears of it with your next chat message.
  </span>
  <button v-else class="btn" type="button" @click="emit('start')">
    Start <KeyCap v-if="hasKey" scope="work" action="start" />
  </button>
</template>
