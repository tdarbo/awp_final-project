import { createRouter, createWebHistory } from 'vue-router'
import { auth, setUser } from '@/services/auth'
import api from '@/services/api'
import LoginView from '@/views/LoginView.vue'
import PlanningView from '@/views/PlanningView.vue'

import { COLOC_NAME } from '@/config'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: { public: true, guestOnly: true, title: 'Connexion' },
  },
  { path: '/', name: 'planning', component: PlanningView, meta: { title: 'Planning' } },
  {
    path: '/admin/users',
    name: 'admin-users',
    component: () => import('@/views/AdminUsersView.vue'),
    meta: { admin: true, title: 'Colocataires' },
  },
  {
    path: '/profil',
    name: 'profile',
    component: () => import('@/views/ProfileView.vue'),
    meta: { title: 'Mon profil' },
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  linkExactActiveClass: 'active',
})

router.beforeEach(async (to) => {
  // Au premier chargement, on revalide le token et on récupère le rôle à jour
  if (auth.token && !auth.verified) {
    try {
      setUser(await api.me())
    } catch {
      // 401 : la session a déjà été effacée par api.js ; erreur réseau : on garde l'utilisateur en cache
    }
    auth.verified = true
  }

  const loggedIn = Boolean(auth.token)
  if (!to.meta.public && !loggedIn) {
    return { name: 'login', query: to.fullPath !== '/' ? { redirect: to.fullPath } : {} }
  }
  if (to.meta.guestOnly && loggedIn) return { name: 'planning' }
  if (to.meta.admin && auth.user?.role !== 'admin') return { name: 'planning' }
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · ${COLOC_NAME}` : COLOC_NAME
})

export default router
