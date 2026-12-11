<template>
  <div class="admin-users">
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
      <div>
        <h1 class="h3 mb-0">Colocataires</h1>
        <p v-if="!loading" class="text-body-secondary small mb-0">
          {{ activeCount }} compte{{ activeCount > 1 ? 's' : '' }} actif{{ activeCount > 1 ? 's' : '' }}
          <template v-if="inactiveCount"> · {{ inactiveCount }} désactivé{{ inactiveCount > 1 ? 's' : '' }}</template>
        </p>
      </div>
      <button type="button" class="btn btn-primary" @click="openForm(null)">
        <i class="bi bi-person-plus me-1" aria-hidden="true"></i>Nouveau coloc
      </button>
    </div>

    <div v-if="success" class="alert alert-success alert-dismissible" role="status">
      {{ success }}
      <button type="button" class="btn-close" aria-label="Fermer le message" @click="success = ''"></button>
    </div>
    <div v-if="error" class="alert alert-danger" role="alert">{{ error }}</div>

    <div v-if="loading" class="text-center py-5">
      <div class="spinner-border text-primary" role="status">
        <span class="visually-hidden">Chargement des comptes…</span>
      </div>
    </div>

    <template v-else>
      <!-- Desktop : tableau -->
      <div class="card d-none d-md-block">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <caption class="visually-hidden">Comptes de la colocation</caption>
            <thead class="table-light">
              <tr>
                <th scope="col">Nom</th>
                <th scope="col">Identifiant</th>
                <th scope="col">Couleur</th>
                <th scope="col">Statut</th>
                <th scope="col" class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="user in sortedUsers" :key="user.id" :class="{ 'table-secondary text-body-secondary': !user.isActive }">
                <td>
                  <div class="d-flex align-items-center gap-2">
                    <UserAvatar :user="user" :size="32" />
                    <span class="fw-semibold">{{ user.displayName }}</span>
                    <span v-if="user.role === 'admin'" class="badge text-bg-warning">admin</span>
                    <span v-if="user.id === auth.user.id" class="badge text-bg-light border">vous</span>
                  </div>
                </td>
                <td><code>{{ user.username }}</code></td>
                <td>
                  <span class="color-dot me-1" :style="{ backgroundColor: user.color }" aria-hidden="true"></span>
                  <code>{{ user.color }}</code>
                </td>
                <td>
                  <span class="badge" :class="user.isActive ? 'text-bg-success' : 'text-bg-secondary'">
                    {{ user.isActive ? 'Actif' : 'Désactivé' }}
                  </span>
                </td>
                <td class="text-end text-nowrap">
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-secondary me-1"
                    :aria-label="'Modifier ' + user.displayName"
                    @click="openForm(user)"
                  >
                    <i class="bi bi-pencil me-1" aria-hidden="true"></i>Modifier
                  </button>
                  <button
                    v-if="canDeactivate(user)"
                    type="button"
                    class="btn btn-sm"
                    :class="user.isActive ? 'btn-outline-danger' : 'btn-outline-success'"
                    :disabled="pendingId === user.id"
                    :aria-label="(user.isActive ? 'Désactiver ' : 'Réactiver ') + user.displayName"
                    @click="toggleActive(user)"
                  >
                    <i class="bi me-1" :class="user.isActive ? 'bi-person-slash' : 'bi-person-check'" aria-hidden="true"></i>
                    {{ user.isActive ? 'Désactiver' : 'Réactiver' }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Mobile : cartes -->
      <ul class="list-unstyled d-md-none d-flex flex-column gap-2 mb-0">
        <li v-for="user in sortedUsers" :key="user.id" class="card" :class="{ 'opacity-75': !user.isActive }">
          <div class="card-body p-3">
            <div class="d-flex align-items-center gap-2 mb-2">
              <UserAvatar :user="user" :size="40" />
              <div class="min-w-0 flex-grow-1">
                <div class="fw-semibold text-truncate">
                  {{ user.displayName }}
                  <span v-if="user.role === 'admin'" class="badge text-bg-warning">admin</span>
                </div>
                <code class="small">{{ user.username }}</code>
              </div>
              <span class="badge" :class="user.isActive ? 'text-bg-success' : 'text-bg-secondary'">
                {{ user.isActive ? 'Actif' : 'Désactivé' }}
              </span>
            </div>
            <div class="d-flex gap-2">
              <button type="button" class="btn btn-sm btn-outline-secondary flex-fill" @click="openForm(user)">
                <i class="bi bi-pencil me-1" aria-hidden="true"></i>Modifier
              </button>
              <button
                v-if="canDeactivate(user)"
                type="button"
                class="btn btn-sm flex-fill"
                :class="user.isActive ? 'btn-outline-danger' : 'btn-outline-success'"
                :disabled="pendingId === user.id"
                @click="toggleActive(user)"
              >
                {{ user.isActive ? 'Désactiver' : 'Réactiver' }}
              </button>
            </div>
          </div>
        </li>
      </ul>
    </template>

    <UserForm
      v-if="form.open"
      :user="form.user"
      :can-deactivate="!form.user || canDeactivate(form.user)"
      @saved="onSaved"
      @cancel="closeForm"
    />
  </div>
</template>

<script>
import UserAvatar from '@/components/UserAvatar.vue'
import UserForm from '@/components/UserForm.vue'
import api from '@/services/api'
import { auth, setUser } from '@/services/auth'

export default {
  name: 'AdminUsersView',
  components: { UserAvatar, UserForm },
  data() {
    return {
      auth,
      users: [],
      loading: true,
      error: '',
      success: '',
      pendingId: null,
      form: { open: false, user: null },
    }
  },
  computed: {
    // Actifs d'abord, puis par nom
    sortedUsers() {
      return [...this.users].sort(
        (a, b) => Number(b.isActive) - Number(a.isActive) || a.displayName.localeCompare(b.displayName)
      )
    },
    activeCount() {
      return this.users.filter((user) => user.isActive).length
    },
    inactiveCount() {
      return this.users.length - this.activeCount
    },
  },
  created() {
    this.fetchUsers()
  },
  methods: {
    async fetchUsers() {
      this.loading = true
      this.error = ''
      try {
        this.users = await api.getUsers(true)
      } catch (err) {
        this.error = err.message
      } finally {
        this.loading = false
      }
    },
    // Ni l'admin, ni soi-même ne peuvent être désactivés
    canDeactivate(user) {
      return user.role !== 'admin' && user.id !== this.auth.user.id
    },
    upsert(user) {
      const exists = this.users.some((u) => u.id === user.id)
      this.users = exists ? this.users.map((u) => (u.id === user.id ? user : u)) : [...this.users, user]
      if (user.id === this.auth.user.id) setUser(user)
    },
    async toggleActive(user) {
      if (user.isActive && !window.confirm(`Désactiver le compte de ${user.displayName} ? Il ne pourra plus se connecter.`)) {
        return
      }
      this.pendingId = user.id
      this.error = ''
      this.success = ''
      try {
        const updated = await api.updateUser(user.id, { isActive: !user.isActive })
        this.upsert(updated)
        this.success = `${updated.displayName} est ${updated.isActive ? 'réactivé·e' : 'désactivé·e'}.`
      } catch (err) {
        this.error = err.message
      } finally {
        this.pendingId = null
      }
    },
    openForm(user) {
      this.success = ''
      this.form = { open: true, user }
    },
    closeForm() {
      this.form = { open: false, user: null }
    },
    onSaved({ user, created, passwordChanged }) {
      this.upsert(user)
      this.closeForm()
      if (created) this.success = `Compte « ${user.username} » créé : il peut se connecter dès maintenant.`
      else this.success = `${user.displayName} mis·e à jour${passwordChanged ? ' (mot de passe réinitialisé)' : ''}.`
    },
  },
}
</script>
