<script setup lang="ts">
import { copied } from '../stores/inboxState'
import { counts } from '../stores/inboxState'
import { current } from '../stores/inboxState'
</script>

<template>
  <span v-if="copied">Copied {{ copied }}</span>
  <span><span class="kbd">j</span> <span class="kbd">k</span> move</span>
  <span v-if="current?.thing.kind === 'piece'"><span class="kbd">Enter</span> its story</span>
  <span v-if="counts.needs"><span class="kbd">u</span> next that needs you</span>
  <span v-else><span class="kbd">g</span> <span class="kbd">a</span> today's activity</span>
  <span><span class="kbd">/</span> filter</span>
  <span><span class="kbd">?</span> all keys</span>
</template>
