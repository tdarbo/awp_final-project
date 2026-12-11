<template>
  <a class="visually-hidden-focusable skip-link" :href="'#' + mainId">Aller au contenu</a>
  <AppNavbar v-if="auth.token && auth.user" :coloc-name="colocName" />
  <main :id="mainId" class="container-lg py-3 py-md-4" tabindex="-1">
    <!-- Les pages privées sont démontées dès que la session est effacée
         (déconnexion, 401) pour ne jamais s'afficher sans utilisateur -->
    <router-view v-if="$route.meta.public || auth.user" />
  </main>
</template>

<script>
import AppNavbar from './components/AppNavbar.vue'
import { auth } from './services/auth'
import { COLOC_NAME } from './config'

export default {
  name: 'App',
  components: { AppNavbar },
  data() {
    return {
      auth,
      colocName: COLOC_NAME,
      mainId: 'main-content',
    }
  },
}
</script>
