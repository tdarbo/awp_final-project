<template>
  <div class="login-page d-flex align-items-center justify-content-center">
    <div class="card shadow-sm login-card w-100">
      <div class="card-body p-4">
        <div class="text-center mb-4">
          <img :src="logoUrl" alt="" width="56" height="56" class="mb-2">
          <h1 class="h3 mb-1">{{ colocName }}</h1>
          <p class="text-body-secondary mb-0">Connectez-vous pour accéder au planning</p>
        </div>

        <div v-if="flash" class="alert alert-warning py-2" role="alert">{{ flash }}</div>
        <div v-if="error" class="alert alert-danger py-2" role="alert">{{ error }}</div>

        <form novalidate @submit.prevent="submit">
          <div class="mb-3">
            <label for="login-username" class="form-label">Identifiant</label>
            <input
              id="login-username"
              v-model.trim="username"
              class="form-control"
              autocomplete="username"
              autocapitalize="none"
              required
              autofocus
            >
          </div>
          <div class="mb-4">
            <label for="login-password" class="form-label">Mot de passe</label>
            <div class="input-group">
              <input
                id="login-password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                class="form-control"
                autocomplete="current-password"
                required
              >
              <button
                type="button"
                class="btn btn-outline-secondary"
                :aria-label="showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
                :aria-pressed="showPassword ? 'true' : 'false'"
                @click="showPassword = !showPassword"
              >
                <i class="bi" :class="showPassword ? 'bi-eye-slash' : 'bi-eye'" aria-hidden="true"></i>
              </button>
            </div>
          </div>
          <button type="submit" class="btn btn-primary w-100" :disabled="!canSubmit">
            <span v-if="loading" class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
            Se connecter
          </button>
        </form>
      </div>
    </div>
  </div>
</template>

<script>
import api from '@/services/api'
import { auth, setSession } from '@/services/auth'
import { COLOC_NAME, LOGO_URL } from '@/config'

export default {
  name: 'LoginView',
  data() {
    return {
      colocName: COLOC_NAME,
      logoUrl: LOGO_URL,
      username: '',
      password: '',
      showPassword: false,
      loading: false,
      error: '',
      flash: '',
    }
  },
  computed: {
    canSubmit() {
      return this.username.length > 0 && this.password.length > 0 && !this.loading
    },
  },
  created() {
    // Message laissé par une déconnexion forcée (401)
    this.flash = auth.flash
    auth.flash = ''
  },
  methods: {
    async submit() {
      if (!this.canSubmit) return
      this.loading = true
      this.error = ''
      try {
        const { token, user } = await api.login(this.username, this.password)
        setSession(token, user)
        const redirect = this.$route.query.redirect
        const safe = typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')
        this.$router.push(safe ? redirect : { name: 'planning' })
      } catch (err) {
        this.error = err.message
        this.password = ''
      } finally {
        this.loading = false
      }
    },
  },
}
</script>
