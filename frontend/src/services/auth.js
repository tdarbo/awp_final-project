import { reactive } from 'vue'

// État partagé de la session (utilisateur connecté).
// Objet reactive() importé par les composants Options API dans leur data() :
// schéma « simple state management » de la doc Vue, sans Pinia.
const TOKEN_KEY = 'coloc.token'
const USER_KEY = 'coloc.user'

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
  verified: false, // l'utilisateur a-t-il été revalidé auprès de l'API depuis le chargement ?
  flash: '', // message affiché sur la page de connexion (ex. session expirée)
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
