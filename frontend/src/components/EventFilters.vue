<template>
  <div class="event-filters d-flex flex-wrap align-items-center gap-3">
    <div class="btn-group" role="group" aria-label="Filter by type">
      <template v-for="option in typeOptions" :key="option.value">
        <input
          :id="'filter-type-' + option.value"
          type="radio"
          class="btn-check"
          name="filter-type"
          autocomplete="off"
          :value="option.value"
          :checked="filters.type === option.value"
          @change="$emit('update-filter', { key: 'type', value: option.value })"
        >
        <label class="btn btn-sm" :class="'btn-outline-' + option.variant" :for="'filter-type-' + option.value">
          <i v-if="option.icon" class="bi me-1" :class="option.icon" aria-hidden="true"></i>{{ option.label }}
        </label>
      </template>
    </div>

    <div class="form-check form-switch mb-0">
      <input
        id="filter-mine"
        class="form-check-input"
        type="checkbox"
        role="switch"
        :checked="filters.mineOnly"
        :disabled="filters.type === 'outing'"
        @change="$emit('update-filter', { key: 'mineOnly', value: $event.target.checked })"
      >
      <label class="form-check-label" for="filter-mine">Only my chores</label>
    </div>
  </div>
</template>

<script>
export default {
  name: 'EventFilters',
  props: {
    // { type: 'all' | 'outing' | 'chore', mineOnly: boolean }
    filters: { type: Object, required: true },
  },
  emits: ['update-filter'],
  data() {
    return {
      typeOptions: [
        { value: 'all', label: 'All', variant: 'secondary', icon: '' },
        { value: 'outing', label: 'Outings', variant: 'info', icon: 'bi-geo-alt' },
        { value: 'chore', label: 'Chores', variant: 'warning', icon: 'bi-check2-square' },
      ],
    }
  },
}
</script>
