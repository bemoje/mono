<script setup lang="ts">
import type { EventField } from '../../../src/events/workEvents'
import { closeForm } from '../stores/formState'
import { computed } from 'vue'
import { data } from '../stores/siteState'
import { reactive } from 'vue'
import { ref } from 'vue'
import { shownForm } from '../stores/formState'
import { useWrite } from '../composables/useWrite'

const { busy, error, write } = useWrite()
const type = ref('note')
const work = ref<string | null>(null)
/** What is typed in each field of one text, and in each field of a list. */
const texts = reactive<Record<string, string>>({ who: 'owner' })
const lists = reactive<Record<string, string[]>>({})

const types = computed(() => {
  return Object.keys(data.value?.eventFields ?? {})
})
const fields = computed((): [string, EventField][] => {
  return Object.entries(data.value?.eventFields[type.value] ?? {})
})
const pieces = computed(() => {
  return (data.value?.rows ?? []).flatMap((row) => {
    const handle = row.acts?.close
    return handle ? [{ title: `${handle}: ${row.title}`, value: handle }] : []
  })
})

function labelOf(name: string, field: EventField): string {
  return field.required ? `${name} *` : name
}

/** The fields filled in, each as its kind: what is left empty is not sent. */
function filled(): Record<string, unknown> {
  return Object.fromEntries(
    fields.value.flatMap(([name, field]): [string, unknown][] => {
      if (field.kind === 'texts') {
        return lists[name]?.length ? [[name, lists[name]]] : []
      }
      const text = texts[name]?.trim()
      if (!text) {
        return []
      }
      return [[name, field.kind === 'number' ? Number(text) : text]]
    })
  )
}

async function save(): Promise<void> {
  const body = { type: type.value, ...filled(), ...(work.value ? { work: work.value } : {}) }
  if (await write('/api/events', body)) {
    for (const [name] of fields.value) {
      delete texts[name]
      delete lists[name]
    }
    texts.who = 'owner'
    closeForm()
  }
}
</script>

<template>
  <v-dialog :model-value="shownForm?.name === 'event'" max-width="640" @update:model-value="closeForm">
    <v-card title="Record an event">
      <v-form @submit.prevent="save">
        <v-card-text>
          <v-select v-model="type" :items="types" label="Type" density="compact" />
          <template v-for="[name, field] in fields" :key="`${type}/${name}`">
            <v-select
              v-if="field.values"
              v-model="texts[name]"
              :items="field.values"
              :label="labelOf(name, field)"
              density="compact" />
            <v-combobox
              v-else-if="field.kind === 'texts'"
              v-model="lists[name]"
              :label="`${labelOf(name, field)}, one by one, Enter after each`"
              density="compact"
              multiple
              chips
              closable-chips />
            <v-text-field
              v-else-if="field.kind === 'number'"
              v-model="texts[name]"
              :label="labelOf(name, field)"
              type="number"
              density="compact" />
            <v-textarea
              v-else
              v-model="texts[name]"
              :label="labelOf(name, field)"
              density="compact"
              rows="1"
              auto-grow />
          </template>
          <v-select v-model="work" :items="pieces" label="The piece it belongs to" density="compact" clearable />
          <v-alert v-if="error" type="error" variant="tonal" density="compact">{{ error }}</v-alert>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="closeForm">Cancel</v-btn>
          <v-btn type="submit" color="primary" variant="flat" :loading="busy">Record</v-btn>
        </v-card-actions>
      </v-form>
    </v-card>
  </v-dialog>
</template>
