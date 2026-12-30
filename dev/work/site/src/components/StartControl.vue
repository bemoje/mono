<script setup lang="ts">
import KeyCap from './KeyCap.vue'
import { ago } from '../utils/times'
import { nowMs } from '../stores/siteData'
import { openStartForm } from '../stores/holdState'
import { startTarget } from '../stores/holdState'
</script>

<template>
  <p v-if="startTarget?.askedAt" class="ink2">
    You asked {{ ago(nowMs, startTarget.askedAt) }} to start it: Claude hears of it with your next chat message.
  </p>
  <button v-else-if="startTarget" class="btn" type="button" @click="openStartForm">
    Start <KeyCap scope="work" action="start" />
  </button>
</template>
