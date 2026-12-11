<template>
  <ModalDialog :title="isEdit ? 'Edit event' : 'New event'" @close="cancel">
    <form class="d-flex flex-column flex-grow-1 min-h-0" novalidate @submit.prevent="submit">
      <div class="modal-body">
        <div v-if="error" class="alert alert-danger py-2" role="alert">{{ error }}</div>

        <fieldset class="mb-3">
          <legend class="form-label fs-6 mb-2">Type</legend>
          <div class="btn-group w-100" role="group">
            <template v-for="option in typeOptions" :key="option.value">
              <input
                :id="'event-type-' + option.value"
                v-model="form.type"
                type="radio"
                class="btn-check"
                name="event-type"
                autocomplete="off"
                :value="option.value"
              >
              <label class="btn" :class="'btn-outline-' + option.variant" :for="'event-type-' + option.value">
                <i class="bi me-1" :class="option.icon" aria-hidden="true"></i>{{ option.label }}
              </label>
            </template>
          </div>
        </fieldset>

        <div class="mb-3">
          <label for="event-title" class="form-label">Title <span class="text-danger">*</span></label>
          <input
            id="event-title"
            v-model="form.title"
            class="form-control"
            :class="{ 'is-invalid': showErrors && errors.title }"
            maxlength="120"
            :placeholder="isChore ? 'e.g. take out the bins' : 'e.g. pizza night'"
            required
          >
          <div class="invalid-feedback">{{ errors.title }}</div>
        </div>

        <div class="row g-3 mb-3">
          <div :class="isChore ? 'col-12' : 'col-sm-6'">
            <label for="event-start" class="form-label">
              {{ isChore ? 'Due' : 'Start' }} <span class="text-danger">*</span>
            </label>
            <input
              id="event-start"
              v-model="form.startAt"
              type="datetime-local"
              class="form-control"
              :class="{ 'is-invalid': showErrors && errors.startAt }"
              required
            >
            <div class="invalid-feedback">{{ errors.startAt }}</div>
          </div>
          <div v-if="!isChore" class="col-sm-6">
            <label for="event-end" class="form-label">End</label>
            <input
              id="event-end"
              v-model="form.endAt"
              type="datetime-local"
              class="form-control"
              :class="{ 'is-invalid': showErrors && errors.endAt }"
              :min="form.startAt"
            >
            <div class="invalid-feedback">{{ errors.endAt }}</div>
          </div>
        </div>

        <div v-if="isChore" class="mb-3">
          <label for="event-assignee" class="form-label">Assigned to</label>
          <select id="event-assignee" v-model="form.assigneeId" class="form-select">
            <option :value="null">Nobody (up for grabs)</option>
            <option v-for="user in assignableUsers" :key="user.id" :value="user.id">
              {{ user.displayName }}{{ user.id === currentUserId ? ' (me)' : '' }}
            </option>
          </select>
        </div>
        <div v-else class="mb-3">
          <label for="event-location" class="form-label">Location</label>
          <input
            id="event-location"
            v-model="form.location"
            class="form-control"
            maxlength="120"
            placeholder="e.g. living room, downtown cinema…"
          >
        </div>

        <div class="mb-1">
          <label for="event-description" class="form-label">Description</label>
          <textarea id="event-description" v-model="form.description" class="form-control" rows="2"></textarea>
        </div>
      </div>

      <div class="modal-footer">
        <button type="button" class="btn btn-outline-secondary" @click="cancel">Cancel</button>
        <button type="submit" class="btn btn-primary" :disabled="saving">
          <span v-if="saving" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
          {{ isEdit ? 'Save' : 'Create' }}
        </button>
      </div>
    </form>
  </ModalDialog>
</template>

<script>
import ModalDialog from './ModalDialog.vue'
import api from '@/services/api'
import { fromInputValue, toInputValue } from '@/utils/dates'

export default {
  name: 'EventForm',
  components: { ModalDialog },
  props: {
    // Event to edit; null to create one
    event: { type: Object, default: null },
    users: { type: Array, required: true },
    currentUserId: { type: Number, required: true },
    // Suggested date for a new event (day clicked in the planner)
    defaultStart: { type: Date, default: null },
  },
  emits: ['saved', 'cancel'],
  data() {
    const event = this.event
    return {
      form: {
        type: event?.type || 'chore',
        title: event?.title || '',
        startAt: toInputValue(event?.startAt || this.defaultStart || new Date()),
        endAt: toInputValue(event?.endAt),
        location: event?.location || '',
        assigneeId: event ? event.assigneeId : this.currentUserId,
        description: event?.description || '',
      },
      typeOptions: [
        { value: 'chore', label: 'Chore', variant: 'warning', icon: 'bi-check2-square' },
        { value: 'outing', label: 'Outing', variant: 'info', icon: 'bi-geo-alt' },
      ],
      showErrors: false,
      saving: false,
      error: '',
    }
  },
  computed: {
    isEdit() {
      return Boolean(this.event)
    },
    isChore() {
      return this.form.type === 'chore'
    },
    // Adds the current assignee if they were deactivated since (keeps the select consistent)
    assignableUsers() {
      const assignee = this.event?.assignee
      if (assignee && !this.users.some((user) => user.id === assignee.id)) {
        return [...this.users, assignee]
      }
      return this.users
    },
    // Client-side validation, before sending
    errors() {
      const errors = {}
      if (!this.form.title.trim()) errors.title = 'Title is required.'
      if (!this.form.startAt) errors.startAt = 'Date is required.'
      if (!this.isChore && this.form.endAt && this.form.startAt && this.form.endAt < this.form.startAt) {
        errors.endAt = 'End must be after start.'
      }
      return errors
    },
    isValid() {
      return Object.keys(this.errors).length === 0
    },
    payload() {
      const data = {
        type: this.form.type,
        title: this.form.title.trim(),
        description: this.form.description.trim() || null,
        startAt: fromInputValue(this.form.startAt),
      }
      if (this.isChore) {
        Object.assign(data, { location: null, endAt: null })
        // Only send the assignee if it changed (they may have been deactivated)
        if (!this.isEdit || this.form.assigneeId !== this.event.assigneeId) {
          data.assigneeId = this.form.assigneeId
        }
      } else {
        Object.assign(data, {
          location: this.form.location.trim() || null,
          endAt: fromInputValue(this.form.endAt),
          assigneeId: null,
        })
      }
      return data
    },
  },
  methods: {
    async submit() {
      this.showErrors = true
      if (!this.isValid || this.saving) return
      this.saving = true
      this.error = ''
      try {
        const saved = this.isEdit
          ? await api.updateEvent(this.event.id, this.payload)
          : await api.createEvent(this.payload)
        this.$emit('saved', saved)
      } catch (err) {
        this.error = err.message
      } finally {
        this.saving = false
      }
    },
    cancel() {
      if (!this.saving) this.$emit('cancel')
    },
  },
}
</script>
