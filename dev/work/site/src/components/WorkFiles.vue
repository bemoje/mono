<script setup lang="ts">
import type { SiteFile } from '../../../src/server/siteTypes'
import { computed } from 'vue'

const props = defineProps<{ files: readonly SiteFile[] }>()

const LETTERS = { added: 'A', changed: 'M', deleted: 'D' } as const

const uncommittedCount = computed(() => {
  return props.files.filter((file) => {
    return !file.isCommitted
  }).length
})
</script>

<template>
  <section class="sec">
    <h2 class="lbl">
      Files
      <span>{{ files.length }}{{ uncommittedCount ? `, ${uncommittedCount} not committed` : '' }}</span>
    </h2>
    <div class="card files-card mono">
      <p v-for="file in files" :key="file.path" class="file">
        <b :class="['letter', file.state]" :title="file.state">{{ LETTERS[file.state] }}</b>
        <span>
          {{ file.path }}
          <span v-if="file.plus" class="c-done">+{{ file.plus }}</span>
          {{ ' ' }}
          <span v-if="file.minus" class="c-err">-{{ file.minus }}</span>
          {{ ' ' }}
          <span v-if="!file.isCommitted" class="c-attn">not committed</span>
        </span>
      </p>
      <p v-if="!files.length" class="meta">No file is changed.</p>
    </div>
  </section>
</template>
