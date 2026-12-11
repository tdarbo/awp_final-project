<template>
  <div class="profile">
    <h1 class="h3 mb-3">Mon profil</h1>
    <div class="row g-3">
      <div class="col-md-6">
        <section class="card h-100" aria-labelledby="profile-title">
          <div class="card-body">
            <h2 id="profile-title" class="h5 mb-3">Informations</h2>
            <div v-if="profileMessage" class="alert py-2" :class="profileOk ? 'alert-success' : 'alert-danger'" role="status">
              {{ profileMessage }}
            </div>
            <form novalidate @submit.prevent="saveProfile">
              <div class="mb-3">
                <label class="form-label" for="profile-username">Identifiant</label>
                <input id="profile-username" class="form-control" :value="auth.user.username" disabled>
              </div>
              <div class="mb-3">
                <label class="form-label" for="profile-name">Nom affiché</label>
                <input id="profile-name" v-model="displayName" class="form-control" maxlength="80" required>
              </div>
              <div class="mb-3">
                <label class="form-label" for="profile-color">Ma couleur</label>
                <div class="d-flex align-items-center gap-3">
                  <input id="profile-color" v-model="color" type="color" class="form-control form-control-color">
                  <UserAvatar :user="{ displayName: displayName || '?', color }" :size="40" />
                  <code>{{ color }}</code>
                </div>
              </div>
              <button type="submit" class="btn btn-primary" :disabled="!profileChanged || !displayName.trim() || savingProfile">
                <span v-if="savingProfile" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
                Enregistrer
              </button>
            </form>
          </div>
        </section>
      </div>

      <div class="col-md-6">
        <section class="card h-100" aria-labelledby="password-title">
          <div class="card-body">
            <h2 id="password-title" class="h5 mb-3">Changer de mot de passe</h2>
            <div v-if="passwordMessage" class="alert py-2" :class="passwordOk ? 'alert-success' : 'alert-danger'" role="status">
              {{ passwordMessage }}
            </div>
            <form novalidate @submit.prevent="savePassword">
              <div class="mb-3">
                <label class="form-label" for="pwd-current">Mot de passe actuel</label>
                <input id="pwd-current" v-model="currentPassword" type="password" class="form-control" autocomplete="current-password">
              </div>
              <div class="mb-3">
                <label class="form-label" for="pwd-new">Nouveau mot de passe</label>
                <input
                  id="pwd-new"
                  v-model="newPassword"
                  type="password"
                  class="form-control"
                  :class="{ 'is-invalid': newPassword && newPassword.length < 6 }"
                  autocomplete="new-password"
                >
                <div class="invalid-feedback">Au moins 6 caractères.</div>
              </div>
              <div class="mb-3">
                <label class="form-label" for="pwd-confirm">Confirmation</label>
                <input
                  id="pwd-confirm"
                  v-model="confirmPassword"
                  type="password"
                  class="form-control"
                  :class="{ 'is-invalid': confirmPassword && confirmPassword !== newPassword }"
                  autocomplete="new-password"
                >
                <div class="invalid-feedback">Les mots de passe ne correspondent pas.</div>
              </div>
              <button type="submit" class="btn btn-primary" :disabled="!canChangePassword">
                <span v-if="savingPassword" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
                Changer le mot de passe
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script>
import UserAvatar from '@/components/UserAvatar.vue'
import api from '@/services/api'
import { auth, setUser } from '@/services/auth'

export default {
  name: 'ProfileView',
  components: { UserAvatar },
  data() {
    return {
      auth,
      displayName: auth.user.displayName,
      color: auth.user.color,
      savingProfile: false,
      profileMessage: '',
      profileOk: true,
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
      savingPassword: false,
      passwordMessage: '',
      passwordOk: true,
    }
  },
  computed: {
    profileChanged() {
      return this.displayName.trim() !== this.auth.user.displayName || this.color !== this.auth.user.color
    },
    canChangePassword() {
      return (
        this.currentPassword.length > 0 &&
        this.newPassword.length >= 6 &&
        this.newPassword === this.confirmPassword &&
        !this.savingPassword
      )
    },
  },
  methods: {
    async saveProfile() {
      this.savingProfile = true
      this.profileMessage = ''
      try {
        setUser(await api.updateMe({ displayName: this.displayName.trim(), color: this.color }))
        this.profileOk = true
        this.profileMessage = 'Profil mis à jour.'
      } catch (err) {
        this.profileOk = false
        this.profileMessage = err.message
      } finally {
        this.savingProfile = false
      }
    },
    async savePassword() {
      if (!this.canChangePassword) return
      this.savingPassword = true
      this.passwordMessage = ''
      try {
        await api.changePassword(this.currentPassword, this.newPassword)
        this.passwordOk = true
        this.passwordMessage = 'Mot de passe modifié.'
        this.currentPassword = this.newPassword = this.confirmPassword = ''
      } catch (err) {
        this.passwordOk = false
        this.passwordMessage = err.message
      } finally {
        this.savingPassword = false
      }
    },
  },
}
</script>
