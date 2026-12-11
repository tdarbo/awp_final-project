<template>
  <article
    class="event-card"
    :class="[`event-${event.type}`, { done: event.isDone, overdue: overdue }]"
    :style="{ borderLeftColor: ownerColor }"
  >
    <div class="d-flex align-items-start gap-2">
      <span class="event-icon" :title="isChore ? 'Tâche' : 'Sortie'">
        <i class="bi" :class="isChore ? 'bi-check2-square' : 'bi-geo-alt-fill'" aria-hidden="true"></i>
        <span class="visually-hidden">{{ isChore ? 'Tâche' : 'Sortie' }}</span>
      </span>
      <div class="flex-grow-1 min-w-0">
        <h3 class="event-title">{{ event.title }}</h3>
        <div class="event-meta">
          <i class="bi bi-clock me-1" aria-hidden="true"></i>{{ timeLabel }}
        </div>
        <div v-if="event.location" class="event-meta text-truncate">
          <i class="bi bi-pin-map me-1" aria-hidden="true"></i>{{ event.location }}
        </div>
      </div>
      <UserAvatar v-if="owner" :user="owner" :size="26" />
    </div>

    <p v-if="event.description" class="event-description">{{ event.description }}</p>

    <div class="d-flex flex-wrap align-items-center gap-1 mt-1">
      <span v-if="overdue" class="badge text-bg-danger">En retard</span>
      <span v-else-if="event.isDone" class="badge text-bg-success">Fait</span>
      <span v-if="isChore && !event.assignee" class="badge text-bg-light border">Non assignée</span>
      <span v-if="isOuting && event.participants.length" class="avatar-stack ms-auto" :title="participantNames">
        <UserAvatar v-for="person in event.participants" :key="person.id" :user="person" :size="20" />
      </span>
    </div>

    <div v-if="hasActions" class="event-actions">
      <button
        v-if="isChore && canToggle"
        type="button"
        class="btn btn-sm"
        :class="event.isDone ? 'btn-outline-secondary' : 'btn-success'"
        :disabled="busy"
        :aria-label="event.isDone ? `Marquer « ${event.title} » comme non faite` : `Marquer « ${event.title} » comme faite`"
        :title="event.isDone ? 'Marquer comme non faite' : 'Marquer comme faite'"
        @click="$emit('toggle-done', event)"
      >
        <i class="bi" :class="event.isDone ? 'bi-arrow-counterclockwise' : 'bi-check-lg'" aria-hidden="true"></i>
      </button>
      <button
        v-if="isOuting"
        type="button"
        class="btn btn-sm"
        :class="isParticipant ? 'btn-info' : 'btn-outline-info'"
        :disabled="busy"
        :aria-pressed="isParticipant ? 'true' : 'false'"
        @click="$emit(isParticipant ? 'leave' : 'join', event)"
      >
        <i class="bi" :class="isParticipant ? 'bi-person-check-fill' : 'bi-person-plus'" aria-hidden="true"></i>
        {{ isParticipant ? 'Inscrit·e' : 'Je participe' }}
      </button>
      <button
        v-if="canEdit"
        type="button"
        class="btn btn-sm btn-outline-secondary"
        :disabled="busy"
        :aria-label="`Modifier « ${event.title} »`"
        title="Modifier"
        @click="$emit('edit', event)"
      >
        <i class="bi bi-pencil" aria-hidden="true"></i>
      </button>
      <button
        v-if="canEdit"
        type="button"
        class="btn btn-sm btn-outline-danger"
        :disabled="busy"
        :aria-label="`Supprimer « ${event.title} »`"
        title="Supprimer"
        @click="$emit('delete', event)"
      >
        <i class="bi bi-trash" aria-hidden="true"></i>
      </button>
    </div>
  </article>
</template>

<script>
import UserAvatar from './UserAvatar.vue'
import { formatEventTime, isOverdue } from '@/utils/dates'

export default {
  name: 'EventCard',
  components: { UserAvatar },
  props: {
    event: { type: Object, required: true },
    currentUser: { type: Object, required: true },
    busy: { type: Boolean, default: false },
  },
  emits: ['toggle-done', 'join', 'leave', 'edit', 'delete'],
  computed: {
    isChore() {
      return this.event.type === 'chore'
    },
    isOuting() {
      return this.event.type === 'outing'
    },
    overdue() {
      return isOverdue(this.event)
    },
    timeLabel() {
      return formatEventTime(this.event)
    },
    // Tâche : la personne assignée ; sortie : l'organisateur
    owner() {
      return (this.isChore && this.event.assignee) || this.event.creator
    },
    ownerColor() {
      return this.owner?.color || '#adb5bd'
    },
    isAdmin() {
      return this.currentUser.role === 'admin'
    },
    canEdit() {
      return this.isAdmin || this.event.createdById === this.currentUser.id
    },
    canToggle() {
      return this.canEdit || this.event.assigneeId === this.currentUser.id
    },
    isParticipant() {
      return this.event.participants.some((person) => person.id === this.currentUser.id)
    },
    participantNames() {
      return 'Participants : ' + this.event.participants.map((p) => p.displayName).join(', ')
    },
    hasActions() {
      return this.isOuting || this.canToggle
    },
  },
}
</script>
