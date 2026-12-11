import { reactive } from 'vue'

// Shared session state (logged-in user).
// A reactive() object imported by Options API components in their data():
// the "simple state management" pattern from the Vue docs, without Pinia.
const TOKEN_KEY = 'roomate.token'
const USER_KEY = 'roomate.user'

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY))
  } catch {
    return null
  }
}

export const auth = reactive({
  token: localStorage.getItem(TOKEN_KEY),
  user: readStoredUser(),
  verified: false, // has the user been re-validated with the API since page load?
  flash: '', // message shown on the login page (e.g. session expired)
})

export function setSession(token, user) {
  auth.token = token
  localStorage.setItem(TOKEN_KEY, token)
  setUser(user)
  auth.verified = true
}

export function setUser(user) {
  auth.user = user
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearSession() {
  auth.token = null
  auth.user = null
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}
