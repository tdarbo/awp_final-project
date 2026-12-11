import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap-icons/font/bootstrap-icons.css'
import './assets/styles.css'

import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { setUnauthorizedHandler } from './services/api'
import { auth } from './services/auth'

// On an API 401 (expired token, deactivated account…): back to the login page
setUnauthorizedHandler(() => {
  auth.flash = 'Your session has expired or your account was deactivated. Please log in again.'
  if (auth.verified && router.currentRoute.value.name !== 'login') {
    router.push({ name: 'login' })
  }
})

createApp(App).use(router).mount('#app')
