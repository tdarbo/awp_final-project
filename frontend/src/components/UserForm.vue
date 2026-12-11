<template>
  <ModalDialog :title="isEdit ? `Modifier ${user.displayName}` : 'Nouveau colocataire'" @close="cancel">
    <form class="d-flex flex-column flex-grow-1 min-h-0" novalidate @submit.prevent="submit">
      <div class="modal-body">
        <div v-if="error" class="alert alert-danger py-2" role="alert">{{ error }}</div>

        <div class="mb-3">
          <label for="user-username" class="form-label">Identifiant <span v-if="!isEdit" class="text-danger">*</span></label>
          <input
            id="user-username"
            v-model.trim="form.username"
            class="form-control"
            :class="{ 'is-invalid': showErrors && errors.username }"
            :disabled="isEdit"
            maxlength="50"
            autocomplete="off"
            autocapitalize="none"
            aria-describedby="user-username-help"
          >
          <div id="user-username-help" class="form-text">
            {{ isEdit ? 'L\'identifiant ne peut pas être modifié.' : 'Minuscules, chiffres, « . », « _ » ou « - ».' }}
          </div>
          <div class="invalid-feedback">{{ errors.username }}</div>
        </div>

        <div class="mb-3">
          <label for="user-display-name" class="form-label">Nom affiché <span class="text-danger">*</span></label>
          <input
            id="user-display-name"
            v-model="form.displayName"
            class="form-control"
            :class="{ 'is-invalid': showErrors && errors.displayName }"
            maxlength="80"
          >
          <div class="invalid-feedback">{{ errors.displayName }}</div>
        </div>

        <div class="mb-3">
          <label for="user-color" class="form-label">Couleur dans le planning</label>
          <div class="d-flex flex-wrap align-items-center gap-2">
            <input id="user-color" v-model="form.color" type="color" class="form-control form-control-color">
            <button
              v-for="preset in presetColors"
              :key="preset"
              type="button"
              class="color-swatch"
              :class="{ selected: form.color.toLowerCase() === preset }"
              :style="{ backgroundColor: preset }"
              :aria-label="'Choisir la couleur ' + preset"
              :aria-pressed="form.color.toLowerCase() === preset ? 'true' : 'false'"
              @click="form.color = preset"
            ></button>
            <UserAvatar :user="previewUser" :size="32" class="ms-auto" />
          </div>
        </div>

        <div class="mb-3">
          <label for="user-password" class="form-label">
            {{ isEdit ? 'Réinitialiser le mot de passe' : 'Mot de passe' }}
            <span v-if="!isEdit" class="text-danger">*</span>
          </label>
          <input
            id="user-password"
            v-model="form.password"
            type="text"
            class="form-control font-monospace"
            :class="{ 'is-invalid': showErrors && errors.password }"
            autocomplete="new-password"
            aria-describedby="user-password-help"
          >
          <div id="user-password-help" class="form-text">
            {{ isEdit ? 'Laisser vide pour ne pas changer. ' : '' }}6 caractères minimum, à transmettre au coloc.
          </div>
          <div class="invalid-feedback">{{ errors.password }}</div>
        </div>

        <div v-if="isEdit && canDeactivate" class="form-check form-switch">
          <input id="user-active" v-model="form.isActive" class="form-check-input" type="checkbox" role="switch">
          <label class="form-check-label" for="user-active">
            Compte actif
            <span v-if="!form.isActive" class="text-danger small">(ne pourra plus se connecter)</span>
          </label>
        </div>
      </div>

      <div class="modal-footer">
        <button type="button" class="btn btn-outline-secondary" @click="cancel">Annuler</button>
        <button type="submit" class="btn btn-primary" :disabled="saving">
          <span v-if="saving" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
          {{ isEdit ? 'Enregistrer' : 'Créer le compte' }}
        </button>
      </div>
    </form>
  </ModalDialog>
</template>

<script>
import ModalDialog from './ModalDialog.vue'
import UserAvatar from './UserAvatar.vue'
import api from '@/services/api'

const USERNAME_RE = /^[a-z0-9._-]+$/
const MIN_PASSWORD = 6

export default {
  name: 'UserForm',
  components: { ModalDialog, UserAvatar },
  props: {
    // Compte à modifier ; null pour une création
    user: { type: Object, default: null },
    // Faux pour l'admin et pour soi-même : on ne peut pas se désactiver
    canDeactivate: { type: Boolean, default: true },
  },
  emits: ['saved', 'cancel'],
  data() {
    return {
      form: {
        username: this.user?.username || '',
        displayName: this.user?.displayName || '',
        color: this.user?.color || '#3b82f6',
        password: '',
        isActive: this.user ? this.user.isActive : true,
      },
      presetColors: ['#e8590c', '#2b8a3e', '#1971c2', '#c2255c', '#862e9c', '#f08c00', '#0c8599', '#495057'],
      showErrors: false,
      saving: false,
      error: '',
    }
  },
  computed: {
    isEdit() {
      return Boolean(this.user)
    },
    previewUser() {
      return { displayName: this.form.displayName || '?', color: this.form.color }
    },
    errors() {
      const errors = {}
      const username = this.form.username.toLowerCase()
      if (!this.isEdit) {
        if (!username) errors.username = 'L\'identifiant est requis.'
        else if (!USERNAME_RE.test(username)) errors.username = 'Caractères autorisés : a-z, 0-9, . _ -'
      }
      if (!this.form.displayName.trim()) errors.displayName = 'Le nom est requis.'
      const password = this.form.password
      if ((!this.isEdit || password) && password.length < MIN_PASSWORD) {
        errors.password = `Au moins ${MIN_PASSWORD} caractères.`
      }
      return errors
    },
    isValid() {
      return Object.keys(this.errors).length === 0
    },
  },
  methods: {
    async submit() {
      this.showErrors = true
      if (!this.isValid || this.saving) return
      this.saving = true
      this.error = ''
      const data = {
        displayName: this.form.displayName.trim(),
        color: this.form.color,
      }
      if (this.form.password) data.password = this.form.password
      try {
        let saved
        if (this.isEdit) {
          if (this.canDeactivate && this.form.isActive !== this.user.isActive) data.isActive = this.form.isActive
          saved = await api.updateUser(this.user.id, data)
        } else {
          saved = await api.createUser({ ...data, username: this.form.username.toLowerCase() })
        }
        this.$emit('saved', { user: saved, created: !this.isEdit, passwordChanged: Boolean(data.password) })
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
