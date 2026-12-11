import { auth, clearSession } from './auth'

const BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

let unauthorizedHandler = null
// main.js plugs in the redirect to /login when the API answers 401
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

async function request(method, path, body) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth.token) headers.Authorization = `Bearer ${auth.token}`

  let response
  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Cannot reach the server. Make sure the API is running.')
  }

  const data = response.status === 204 ? null : await response.json().catch(() => null)

  if (response.status === 401 && path !== '/auth/login') {
    clearSession()
    if (unauthorizedHandler) unauthorizedHandler()
  }
  if (!response.ok) {
    const error = new Error(data?.error || `Error ${response.status}`)
    error.status = response.status
    throw error
  }
  return data
}

function query(params) {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, value)
  })
  const text = search.toString()
  return text ? `?${text}` : ''
}

export default {
  // Authentication and profile
  login: (username, password) => request('POST', '/auth/login', { username, password }),
  me: () => request('GET', '/auth/me'),
  updateMe: (data) => request('PUT', '/auth/me', data),
  changePassword: (currentPassword, newPassword) =>
    request('PUT', '/auth/me/password', { currentPassword, newPassword }),

  // Roommates
  getUsers: (all = false) => request('GET', `/users${all ? '?all=true' : ''}`),
  createUser: (data) => request('POST', '/users', data),
  updateUser: (id, data) => request('PUT', `/users/${id}`, data),
  deactivateUser: (id) => request('DELETE', `/users/${id}`),

  // Planner
  getEvents: (params = {}) => request('GET', `/events${query(params)}`),
  createEvent: (data) => request('POST', '/events', data),
  updateEvent: (id, data) => request('PUT', `/events/${id}`, data),
  deleteEvent: (id) => request('DELETE', `/events/${id}`),
  toggleDone: (id) => request('PATCH', `/events/${id}/toggle-done`),
  joinEvent: (id) => request('POST', `/events/${id}/join`),
  leaveEvent: (id) => request('DELETE', `/events/${id}/join`),
}
