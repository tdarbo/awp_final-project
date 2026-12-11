<template>
  <section class="card task-stats h-100" aria-labelledby="task-stats-title">
    <div class="card-body">
      <h2 id="task-stats-title" class="h6 d-flex align-items-center gap-2">
        <i class="bi bi-bar-chart-fill text-warning" aria-hidden="true"></i>Tâches de la semaine
      </h2>

      <p v-if="!total" class="text-body-secondary small mb-0">Aucune tâche cette semaine 🎉</p>
      <template v-else>
        <div class="d-flex justify-content-between small mb-1">
          <span>{{ done }} / {{ total }} faite{{ done > 1 ? 's' : '' }}</span>
          <strong>{{ percent }} %</strong>
        </div>
        <div
          class="progress"
          role="progressbar"
          aria-label="Progression des tâches de la semaine"
          :aria-valuenow="percent"
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div class="progress-bar" :class="progressClass" :style="{ width: percent + '%' }"></div>
        </div>

        <ul class="list-unstyled mt-3 mb-0 small">
          <li v-for="row in perUser" :key="row.user.id" class="d-flex align-items-center gap-2 mb-2">
            <UserAvatar :user="row.user" :size="22" />
            <span class="flex-grow-1 text-truncate">{{ row.user.displayName }}</span>
            <span class="text-nowrap" :class="{ 'text-success fw-semibold': row.done === row.total }">
              {{ row.done }}/{{ row.total }}
            </span>
          </li>
        </ul>
        <p v-if="unassigned" class="small text-body-secondary mb-0">
          {{ unassigned }} tâche{{ unassigned > 1 ? 's' : '' }} non assignée{{ unassigned > 1 ? 's' : '' }}
        </p>
      </template>
    </div>
  </section>
</template>

<script>
import UserAvatar from './UserAvatar.vue'

export default {
  name: 'TaskStats',
  components: { UserAvatar },
  props: {
    // Tâches (type chore) de la semaine affichée
    chores: { type: Array, required: true },
  },
  computed: {
    total() {
      return this.chores.length
    },
    done() {
      return this.chores.filter((chore) => chore.isDone).length
    },
    percent() {
      return this.total ? Math.round((this.done / this.total) * 100) : 0
    },
    progressClass() {
      if (this.percent === 100) return 'bg-success'
      if (this.percent >= 50) return 'bg-info'
      return 'bg-warning'
    },
    // « Qui a fait quoi » : tâches faites / assignées par coloc
    perUser() {
      const rows = new Map()
      this.chores.forEach((chore) => {
        if (!chore.assignee) return
        const row = rows.get(chore.assignee.id) || { user: chore.assignee, done: 0, total: 0 }
        row.total += 1
        if (chore.isDone) row.done += 1
        rows.set(chore.assignee.id, row)
      })
      return [...rows.values()].sort(
        (a, b) => b.done - a.done || a.user.displayName.localeCompare(b.user.displayName)
      )
    },
    unassigned() {
      return this.chores.filter((chore) => !chore.assignee).length
    },
  },
}
</script>
