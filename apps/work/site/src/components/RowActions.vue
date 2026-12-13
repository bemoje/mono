<script setup lang="ts">
import type { SiteRow } from '../../../src/page/statusPage'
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
