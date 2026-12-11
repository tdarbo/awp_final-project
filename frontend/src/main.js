import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap-icons/font/bootstrap-icons.css'
import './assets/styles.css'

import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { setUnauthorizedHandler } from './services/api'
import { auth } from './services/auth'

// Sur un 401 de l'API (token expiré, compte désactivé…) : retour à la connexion
setUnauthorizedHandler(() => {
  auth.flash = 'Votre session a expiré ou votre compte a été désactivé. Reconnectez-vous.'
  if (auth.verified && router.currentRoute.value.name !== 'login') {
    router.push({ name: 'login' })
  }
})

createApp(App).use(router).mount('#app')
