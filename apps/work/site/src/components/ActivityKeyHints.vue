<script setup lang="ts">
import { copied } from '../stores/activityState'
import { copyFailed } from '../stores/activityState'
import { selectedRow } from '../stores/activityState'
</script>

<template>
  <span v-if="copyFailed" class="c-err">Not copied: the browser refused</span>
  <span v-else-if="copied">Copied {{ copied }}</span>
  <span><span class="kbd">j</span> <span class="kbd">k</span> move</span>
  <span v-if="selectedRow?.pieceName"><span class="kbd">Enter</span> its piece</span>
  <span><span class="kbd">f</span> next filter</span>
  <span><span class="kbd">/</span> find</span>
  <span><span class="kbd">?</span> all keys</span>
</template>
