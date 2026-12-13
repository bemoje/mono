<script setup lang="ts">
import type { SiteRow } from '../../../src/page/statusPage'
import type { SiteSection } from '../../../src/page/statusPage'
import ValueList from './ValueList.vue'
import { computed } from 'vue'
import { data } from '../stores/siteState'
import { flipSection } from '../stores/viewState'
import { isSectionOpen } from '../stores/viewState'
import { openDialog } from '../stores/viewState'

const props = defineProps<{ section: SiteSection; row: SiteRow; sectionKey: string }>()

const isOpen = computed(() => {
  return isSectionOpen(props.sectionKey, props.section)
})

/** A line that holds only what the live file says is left out while that file says nothing of its agent. */
const lines = computed(() => {
  const live = data.value?.live ?? {}
  return props.section.lines.filter((line) => {
    return !(
      line.value.length > 0 &&
      line.value.every((value) => {
        return 'live' in value && !live[value.agent]
      })
    )
  })
})
</script>

<template>
  <div>
    <div
      v-if="section.sum !== undefined"
      class="f sum"
      tabindex="0"
      role="button"
      :aria-expanded="isOpen"
      @click="flipSection(sectionKey, section)"
      @keydown.enter.prevent="flipSection(sectionKey, section)"
      @keydown.space.prevent="flipSection(sectionKey, section)">
      <span>
        <v-icon class="chevron" :class="{ down: isOpen }" icon="$next" size="x-small" />
        <b>{{ section.label }}</b>
      </span>
      <span class="dim">{{ section.sum }}</span>
    </div>
    <div v-else-if="section.label" class="label">{{ section.label }}</div>
    <template v-if="section.sum === undefined || isOpen">
      <div v-for="(line, index) in lines" :key="index" class="f">
        <span><ValueList :values="line.key" :row="row" /></span>
        <span><ValueList :values="line.value" :row="row" /></span>
      </div>
      <div v-if="section.more && section.dialog" class="f">
        <span />
        <span>
          <a href="#" @click.prevent="openDialog(row, section.dialog)">{{ section.more }}</a>
        </span>
      </div>
    </template>
  </div>
</template>

<style scoped>
.f {
  display: grid;
  grid-template-columns: 130px minmax(0, 1fr);
  column-gap: 12px;
  align-items: baseline;
  min-height: 22px;
  overflow-wrap: anywhere;
}

.f > :first-child {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.sum {
  margin-top: 4px;
  cursor: pointer;
  border-radius: 3px;
}

.sum:hover {
  background: rgba(var(--v-theme-primary), 0.06);
}

.sum b {
  font-weight: 600;
  color: rgb(var(--v-theme-on-surface));
}

.chevron {
  margin-right: 5px;
  opacity: 0.6;
}

.down {
  transform: rotate(90deg);
}

.label {
  margin-top: 8px;
  font-size: 11.5px;
  font-weight: 600;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
</style>
