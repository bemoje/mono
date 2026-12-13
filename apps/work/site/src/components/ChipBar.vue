<script setup lang="ts" generic="Id extends string">
import type { ListChip } from '../utils/listChips'
import { nextChipId } from '../utils/listChips'
import { useKeys } from '../composables/useKeys'

/**
 * The chips a list is narrowed by, one of them on; `f` turns on the next. A chip shows its count in the class
 * `countClassOf` gives, and no count where it gives none.
 */
const props = defineProps<{
  chips: readonly ListChip<Id>[]
  active: Id
  counts: ReadonlyMap<string, number>
  countClassOf: (id: Id) => string | undefined
}>()
const emit = defineEmits<{ choose: [id: Id] }>()

useKeys('list', {
  nextChip: () => {
    const next = nextChipId(props.chips, props.active)
    if (next !== undefined) {
      emit('choose', next)
    }
  },
})
</script>

<template>
  <button
    v-for="chip in chips"
    :key="chip.id"
    type="button"
    :class="['chip', { on: active === chip.id }]"
    :aria-pressed="active === chip.id"
    @click="emit('choose', chip.id)">
    {{ chip.label }}
    <span v-if="countClassOf(chip.id)" :class="countClassOf(chip.id)">{{ counts.get(chip.id) ?? 0 }}</span>
  </button>
</template>
