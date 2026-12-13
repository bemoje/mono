<script setup lang="ts">
import type { SiteRow } from '../../../src/page/statusPage'
import { lawFormOf } from '../stores/formState'
import { showForm } from '../stores/formState'
import { useWrite } from '../composables/useWrite'

const props = defineProps<{ row: SiteRow }>()

const { busy, error, write } = useWrite()

async function settle(how: 'done' | 'dropped'): Promise<void> {
  await write('/api/events', { type: 'settled', event: props.row.acts?.settle, how })
}
</script>

<template>
  <div class="acts">
    <template v-if="row.acts?.settle">
      <v-btn size="small" variant="outlined" class="text-none" :disabled="busy" @click="settle('done')"
        >Done</v-btn
      >
      <v-btn size="small" variant="outlined" class="text-none" :disabled="busy" @click="settle('dropped')"
        >Drop</v-btn
      >
    </template>
    <v-btn
      v-if="row.acts?.close"
      size="small"
      variant="outlined"
      class="text-none"
      @click="showForm({ name: 'close-piece', work: row.acts.close, title: row.title })"
      >Close the piece</v-btn
    >
    <template v-if="row.acts?.law">
      <v-btn size="small" variant="outlined" class="text-none" @click="showForm(lawFormOf(row.acts.law))"
        >Change</v-btn
      >
      <v-btn
        size="small"
        variant="outlined"
        class="text-none"
        @click="showForm({ name: 'repeal', number: row.acts.law })"
        >Repeal</v-btn
      >
    </template>
    <v-alert v-if="error" type="error" variant="tonal" density="compact">{{ error }}</v-alert>
  </div>
</template>

<style scoped>
.acts {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin: 6px 0;
}
</style>
