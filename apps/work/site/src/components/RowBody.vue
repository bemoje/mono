<script setup lang="ts">
import AnswerOptions from './AnswerOptions.vue'
import RowActions from './RowActions.vue'
import RowSection from './RowSection.vue'
import type { SiteRow } from '../../../src/page/statusPage'

defineProps<{ row: SiteRow }>()
</script>

<template>
  <div class="body">
    <AnswerOptions v-if="row.answerAs && row.options && row.filter === 'open'" :row="row" />
    <RowActions v-if="row.acts" :row="row" />
    <div :class="row.blocks.length > 1 ? 'side' : 'one'">
      <div v-for="(block, blockIndex) in row.blocks" :key="blockIndex" :class="{ narrow: blockIndex > 0 }">
        <RowSection
          v-for="(section, sectionIndex) in block"
          :key="sectionIndex"
          :section="section"
          :row="row"
          :section-key="`${row.tab}/${row.id}/${blockIndex}-${sectionIndex}`" />
      </div>
    </div>
    <RowSection
      v-if="row.record.length"
      :section="{ label: 'Record', lines: row.record }"
      :row="row"
      :section-key="`${row.tab}/${row.id}/record`" />
  </div>
</template>

<style scoped>
.body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px 16px 12px 34px;
  border-top: 1px solid rgba(var(--v-border-color), 0.06);
}

.body > * {
  max-width: 1100px;
}

.body > .side {
  display: grid;
  grid-template-columns: minmax(0, 520px) minmax(0, 480px) minmax(0, 560px);
  column-gap: 40px;
  align-items: start;
  max-width: none;
}

.narrow :deep(.f) {
  grid-template-columns: 72px minmax(0, 1fr);
}

.narrow :deep(.f > span:last-child) {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

@media (max-width: 1560px) {
  .body > .side {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
