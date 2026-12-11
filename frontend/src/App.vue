<template>
  <a class="visually-hidden-focusable skip-link" :href="'#' + mainId">Skip to content</a>
  <AppNavbar v-if="auth.token && auth.user" :app-name="appName" />
  <main :id="mainId" class="container-lg py-3 py-md-4" tabindex="-1">
    <!-- Private pages are unmounted as soon as the session is cleared
         (logout, 401) so they never render without a user -->
    <router-view v-if="$route.meta.public || auth.user" />
  </main>
</template>

<script>
import AppNavbar from './components/AppNavbar.vue'
import { auth } from './services/auth'
import { APP_NAME } from './config'

export default {
  name: 'App',
  components: { AppNavbar },
  data() {
    return {
      auth,
      appName: APP_NAME,
      mainId: 'main-content',
    }
  },
}
</script>
