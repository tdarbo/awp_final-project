import { createRouter, createWebHistory } from 'vue-router'
import { auth, setUser } from '@/services/auth'
import api from '@/services/api'
import LoginView from '@/views/LoginView.vue'
import PlanningView from '@/views/PlanningView.vue'

import { APP_NAME } from '@/config'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: { public: true, guestOnly: true, title: 'Log in' },
  },
  { path: '/', name: 'planning', component: PlanningView, meta: { title: 'Planner' } },
  {
    path: '/admin/users',
    name: 'admin-users',
    component: () => import('@/views/AdminUsersView.vue'),
    meta: { admin: true, title: 'Roommates' },
  },
  {
    path: '/profile',
    name: 'profile',
    component: () => import('@/views/ProfileView.vue'),
    meta: { title: 'My profile' },
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  linkExactActiveClass: 'active',
})

router.beforeEach(async (to) => {
  // On first load, re-validate the token and fetch the up-to-date role
  if (auth.token && !auth.verified) {
    try {
      setUser(await api.me())
    } catch {
      // 401: the session was already cleared by api.js; network error: keep the cached user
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
  document.title = to.meta.title ? `${to.meta.title} · ${APP_NAME}` : APP_NAME
})

export default router
