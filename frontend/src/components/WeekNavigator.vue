<template>
  <div class="week-nav d-flex flex-wrap align-items-center gap-2">
    <div class="btn-group" role="group" aria-label="Change week">
      <button
        type="button"
        class="btn btn-outline-primary"
        aria-label="Previous week"
        title="Previous week"
        @click="$emit('change-week', -1)"
      >
        <i class="bi bi-chevron-left" aria-hidden="true"></i>
      </button>
      <button
        type="button"
        class="btn btn-outline-primary"
        :disabled="isCurrentWeek"
        @click="$emit('change-week', 0)"
      >
        Today
      </button>
      <button
        type="button"
        class="btn btn-outline-primary"
        aria-label="Next week"
        title="Next week"
        @click="$emit('change-week', 1)"
      >
        <i class="bi bi-chevron-right" aria-hidden="true"></i>
      </button>
    </div>
    <h2 class="h5 mb-0 week-range" aria-live="polite">{{ rangeLabel }}</h2>
  </div>
</template>

<script>
import { formatWeekRange, startOfWeek } from '@/utils/dates'

export default {
  name: 'WeekNavigator',
  props: {
    weekStart: { type: Date, required: true },
  },
  // -1: previous week, 1: next week, 0: back to the current week
  emits: ['change-week'],
  computed: {
    rangeLabel() {
      return formatWeekRange(this.weekStart)
    },
    isCurrentWeek() {
      return this.weekStart.getTime() === startOfWeek().getTime()
    },
  },
}
</script>
