<template>
  <nav class="navbar navbar-expand-md navbar-dark app-navbar" aria-label="Navigation principale">
    <div class="container-lg">
      <router-link class="navbar-brand d-flex align-items-center gap-2" :to="{ name: 'planning' }" @click="close">
        <img :src="logoUrl" alt="" width="32" height="32">
        <span class="fw-semibold">{{ colocName }}</span>
      </router-link>

      <button
        class="navbar-toggler"
        type="button"
        aria-controls="main-nav"
        :aria-expanded="isOpen ? 'true' : 'false'"
        :aria-label="isOpen ? 'Fermer le menu' : 'Ouvrir le menu'"
        @click="isOpen = !isOpen"
      >
        <span class="navbar-toggler-icon"></span>
      </button>

      <div id="main-nav" class="collapse navbar-collapse" :class="{ show: isOpen }">
        <ul class="navbar-nav me-auto">
          <li class="nav-item">
            <router-link class="nav-link" :to="{ name: 'planning' }" @click="close">
              <i class="bi bi-calendar-week me-1" aria-hidden="true"></i>Planning
            </router-link>
          </li>
          <li v-if="isAdmin" class="nav-item">
            <router-link class="nav-link" :to="{ name: 'admin-users' }" @click="close">
              <i class="bi bi-people me-1" aria-hidden="true"></i>Colocataires
            </router-link>
          </li>
        </ul>

        <div class="d-flex flex-wrap align-items-center gap-2 py-2 py-md-0">
          <router-link
            :to="{ name: 'profile' }"
            class="navbar-user d-flex align-items-center gap-2 text-decoration-none"
            title="Mon profil"
            @click="close"
          >
            <UserAvatar :user="auth.user" :size="32" />
            <span>{{ auth.user.displayName }}</span>
            <span v-if="isAdmin" class="badge text-bg-warning">admin</span>
          </router-link>
          <button class="btn btn-outline-light btn-sm ms-md-2" type="button" @click="logout">
            <i class="bi bi-box-arrow-right me-1" aria-hidden="true"></i>Déconnexion
          </button>
        </div>
      </div>
    </div>
  </nav>
</template>

<script>
import UserAvatar from './UserAvatar.vue'
import { auth, clearSession } from '@/services/auth'
import { LOGO_URL } from '@/config'

export default {
  name: 'AppNavbar',
  components: { UserAvatar },
  props: {
    colocName: { type: String, required: true },
  },
  data() {
    return {
      auth,
      isOpen: false,
      logoUrl: LOGO_URL,
    }
  },
  computed: {
    isAdmin() {
      return this.auth.user?.role === 'admin'
    },
  },
  methods: {
    close() {
      this.isOpen = false
    },
    logout() {
      this.close()
      clearSession()
      this.$router.push({ name: 'login' })
    },
  },
}
</script>
