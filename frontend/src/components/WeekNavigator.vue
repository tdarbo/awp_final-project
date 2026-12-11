<template>
  <div class="week-nav d-flex flex-wrap align-items-center gap-2">
    <div class="btn-group" role="group" aria-label="Changer de semaine">
      <button
        type="button"
        class="btn btn-outline-primary"
        aria-label="Semaine précédente"
        title="Semaine précédente"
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
        Aujourd'hui
      </button>
      <button
        type="button"
        class="btn btn-outline-primary"
        aria-label="Semaine suivante"
        title="Semaine suivante"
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
  // -1 : semaine précédente, 1 : suivante, 0 : retour à la semaine courante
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
