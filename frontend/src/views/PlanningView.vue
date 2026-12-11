<template>
  <div class="planning">
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
      <div>
        <h1 class="h3 mb-0">Planning</h1>
        <p class="text-body-secondary small mb-0">
          Bonjour {{ auth.user.displayName }} ! {{ myPendingLabel }}
        </p>
      </div>
      <button type="button" class="btn btn-primary" @click="openCreate(null)">
        <i class="bi bi-plus-lg me-1" aria-hidden="true"></i>Nouvel événement
      </button>
    </div>

    <div class="row g-3 mb-3">
      <div class="col-md-7 col-lg-8">
        <div class="card h-100">
          <div class="card-body d-flex flex-column gap-3">
            <WeekNavigator :week-start="weekStart" @change-week="changeWeek" />
            <EventFilters :filters="filters" @update-filter="updateFilter" />
          </div>
        </div>
      </div>
      <div class="col-md-5 col-lg-4">
        <TaskStats :chores="weekChores" />
      </div>
    </div>

    <div v-if="error" class="alert alert-danger d-flex flex-wrap align-items-center gap-2" role="alert">
      <i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
      <span class="flex-grow-1">{{ error }}</span>
      <button type="button" class="btn btn-sm btn-outline-danger" @click="fetchEvents">Réessayer</button>
    </div>

    <div v-if="loading && !events.length" class="text-center py-5">
      <div class="spinner-border text-primary" role="status">
        <span class="visually-hidden">Chargement du planning…</span>
      </div>
    </div>

    <template v-else>
      <div v-if="!filteredEvents.length && !error" class="alert alert-light border text-center" role="status">
        {{ emptyMessage }}
      </div>

      <div class="week-grid" :class="{ 'is-loading': loading }" :aria-busy="loading ? 'true' : 'false'">
        <section
          v-for="day in days"
          :key="day.key"
          class="day-column"
          :class="{ today: day.isToday, past: day.isPast, empty: !day.events.length }"
          :aria-labelledby="'day-' + day.key"
        >
          <header class="day-header">
            <h2 :id="'day-' + day.key" class="day-title">
              <span class="day-name">{{ day.weekday }}</span>
              <span class="day-date">{{ day.dateLabel }}</span>
              <span v-if="day.isToday" class="badge rounded-pill text-bg-primary ms-1">Aujourd'hui</span>
            </h2>
            <button
              type="button"
              class="btn btn-sm btn-link day-add p-0"
              :aria-label="'Ajouter un événement le ' + day.fullLabel"
              title="Ajouter"
              @click="openCreate(day.date)"
            >
              <i class="bi bi-plus-circle" aria-hidden="true"></i>
            </button>
          </header>
          <div class="day-body">
            <EventCard
              v-for="event in day.events"
              :key="event.id"
              :event="event"
              :current-user="auth.user"
              :busy="pendingId === event.id"
              @toggle-done="toggleDone"
              @join="join"
              @leave="leave"
              @edit="openEdit"
              @delete="remove"
            />
            <p v-if="!day.events.length" class="day-empty">Rien de prévu</p>
          </div>
        </section>
      </div>
    </template>

    <EventForm
      v-if="form.open"
      :event="form.event"
      :users="users"
      :current-user-id="auth.user.id"
      :default-start="form.defaultStart"
      @saved="onSaved"
      @cancel="closeForm"
    />
  </div>
</template>

<script>
import WeekNavigator from '@/components/WeekNavigator.vue'
import EventFilters from '@/components/EventFilters.vue'
import EventCard from '@/components/EventCard.vue'
import EventForm from '@/components/EventForm.vue'
import TaskStats from '@/components/TaskStats.vue'
import api from '@/services/api'
import { auth } from '@/services/auth'
import {
  addDays,
  eventCoversDay,
  formatLongDay,
  formatShortDay,
  formatWeekday,
  isOverdue,
  isSameDay,
  startOfDay,
  startOfWeek,
} from '@/utils/dates'

export default {
  name: 'PlanningView',
  components: { WeekNavigator, EventFilters, EventCard, EventForm, TaskStats },
  data() {
    return {
      auth,
      weekStart: startOfWeek(),
      events: [],
      users: [],
      filters: { type: 'all', mineOnly: false },
      loading: false,
      error: '',
      pendingId: null,
      form: { open: false, event: null, defaultStart: null },
      requestId: 0,
    }
  },
  computed: {
    weekEnd() {
      return addDays(this.weekStart, 7)
    },
    filteredEvents() {
      return this.events.filter((event) => {
        if (this.filters.type !== 'all' && event.type !== this.filters.type) return false
        if (this.filters.mineOnly) {
          return event.type === 'chore' && event.assigneeId === this.auth.user.id
        }
        return true
      })
    },
    // Regroupement par jour (lundi → dimanche)
    days() {
      const today = startOfDay(new Date())
      return Array.from({ length: 7 }, (_, index) => {
        const date = addDays(this.weekStart, index)
        return {
          key: date.toISOString(),
          date,
          weekday: formatWeekday(date),
          dateLabel: formatShortDay(date),
          fullLabel: formatLongDay(date),
          isToday: isSameDay(date, today),
          isPast: date < today,
          events: this.filteredEvents.filter((event) => eventCoversDay(event, date)),
        }
      })
    },
    weekChores() {
      return this.events.filter((event) => event.type === 'chore')
    },
    myPendingLabel() {
      const mine = this.weekChores.filter((c) => c.assigneeId === this.auth.user.id && !c.isDone)
      const late = mine.filter((c) => isOverdue(c)).length
      if (!mine.length) return 'Aucune tâche en attente pour toi cette semaine.'
      const base = `${mine.length} tâche${mine.length > 1 ? 's' : ''} à faire cette semaine`
      return late ? `${base}, dont ${late} en retard.` : `${base}.`
    },
    emptyMessage() {
      if (this.filters.mineOnly) return 'Aucune tâche pour toi cette semaine 🎉'
      if (this.filters.type === 'chore') return 'Aucune tâche cette semaine 🎉'
      if (this.filters.type === 'outing') return 'Aucune sortie prévue cette semaine.'
      return 'Rien de prévu cette semaine 🎉'
    },
  },
  created() {
    this.fetchEvents()
    this.fetchUsers()
  },
  methods: {
    async fetchEvents() {
      const requestId = ++this.requestId
      this.loading = true
      this.error = ''
      try {
        const events = await api.getEvents({
          from: this.weekStart.toISOString(),
          to: this.weekEnd.toISOString(),
        })
        // Ignore une réponse arrivée après un changement de semaine
        if (requestId === this.requestId) this.events = events
      } catch (err) {
        if (requestId === this.requestId) this.error = err.message
      } finally {
        if (requestId === this.requestId) this.loading = false
      }
    },
    async fetchUsers() {
      try {
        this.users = await api.getUsers()
      } catch (err) {
        this.error = err.message
      }
    },
    changeWeek(offset) {
      this.weekStart = offset === 0 ? startOfWeek() : addDays(this.weekStart, offset * 7)
      this.fetchEvents()
    },
    updateFilter({ key, value }) {
      this.filters[key] = value
      if (key === 'type' && value === 'outing') this.filters.mineOnly = false
    },
    replaceEvent(updated) {
      this.events = this.events.map((event) => (event.id === updated.id ? updated : event))
    },
    // Exécute une action sur une carte en désactivant ses boutons
    async runAction(event, action) {
      this.pendingId = event.id
      this.error = ''
      try {
        this.replaceEvent(await action(event.id))
      } catch (err) {
        this.error = err.message
        if (err.status === 404) this.fetchEvents()
      } finally {
        this.pendingId = null
      }
    },
    toggleDone(event) {
      this.runAction(event, api.toggleDone)
    },
    join(event) {
      this.runAction(event, api.joinEvent)
    },
    leave(event) {
      this.runAction(event, api.leaveEvent)
    },
    async remove(event) {
      if (!window.confirm(`Supprimer « ${event.title} » ?`)) return
      this.pendingId = event.id
      this.error = ''
      try {
        await api.deleteEvent(event.id)
        this.events = this.events.filter((e) => e.id !== event.id)
      } catch (err) {
        this.error = err.message
      } finally {
        this.pendingId = null
      }
    },
    openCreate(date) {
      let defaultStart = null
      if (date) {
        defaultStart = new Date(date)
        defaultStart.setHours(18, 0, 0, 0)
      } else {
        defaultStart = new Date()
        defaultStart.setHours(defaultStart.getHours() + 1, 0, 0, 0)
      }
      this.form = { open: true, event: null, defaultStart }
    },
    openEdit(event) {
      this.form = { open: true, event, defaultStart: null }
    },
    closeForm() {
      this.form = { open: false, event: null, defaultStart: null }
    },
    onSaved() {
      this.closeForm()
      this.fetchEvents()
    },
  },
}
</script>
