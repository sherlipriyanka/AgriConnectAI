/**
 * src/data/store.js
 *
 * Thin client-side store: persists the logged-in user in localStorage,
 * and delegates everything else to the Express REST API + Socket.io server.
 */
import { api } from '../api'
import { io } from 'socket.io-client'

// ─── Socket connection (singleton) ───────────────────────────────────────────
export const socket = io('http://localhost:4000', { autoConnect: true })

// ─── Auth (localStorage only) ────────────────────────────────────────────────
export const getUser = () => {
  try { return JSON.parse(localStorage.getItem('user')) } catch { return null }
}

export const loginUser = async (name, mobile, role, language, otp) => {
  const { data } = await api.post('/auth/login', { name, mobile, role, language, otp })
  localStorage.setItem('user', JSON.stringify(data.user))
  window.dispatchEvent(new Event('agri-update'))
  return data.user
}

export const logoutUser = () => {
  localStorage.removeItem('user')
  window.dispatchEvent(new Event('agri-update'))
}

export const subscribe = (callback) => {
  const handleUpdate = () => callback()
  const handleSocketUpdate = () => callback()

  window.addEventListener('agri-update', handleUpdate)
  window.addEventListener('storage', handleUpdate)
  socket.on('data-update', handleSocketUpdate)

  return () => {
    window.removeEventListener('agri-update', handleUpdate)
    window.removeEventListener('storage', handleUpdate)
    socket.off('data-update', handleSocketUpdate)
  }
}

// ─── Listings ─────────────────────────────────────────────────────────────────
export const getListings = () => api.get('/listings').then((r) => r.data)

export const addListing = (listing) => api.post('/listings', listing).then((r) => r.data)

export const removeListing = (id) => api.delete(`/listings/${id}`)

// ─── Bids ──────────────────────────────────────────────────────────────────────
export const placeBid = (listingId, bid) =>
  api.post(`/listings/${listingId}/bids`, bid).then((r) => r.data)

export const acceptBid = (listingId, bidId) =>
  api
    .post(`/listings/${listingId}/bids/${bidId}/accept`)
    .then((r) => ({ ok: true, ...r.data }))
    .catch((e) => ({ ok: false, error: e.response?.data?.error ?? e.message }))

// ─── Wallet ───────────────────────────────────────────────────────────────────
export const getWallet = (mobile) => api.get(`/wallet/${mobile}`).then((r) => r.data)

export const getAllWallets = () => api.get('/wallets').then((r) => r.data)

export const addFunds = (mobile, amount, method) =>
  api.post(`/wallet/${mobile}/add-funds`, { amount, method }).then((r) => r.data)

// ─── Points ───────────────────────────────────────────────────────────────────
export const getPoints = (mobile) =>
  api.get(`/points/${mobile}`).then((r) => r.data.points)

// ─── Orders ───────────────────────────────────────────────────────────────────
export const getOrders = (mobile) => api.get(`/orders/${mobile}`).then((r) => r.data)

export const placeOrder = (order) => api.post('/orders', order).then((r) => r.data)

// ─── Users (admin) ───────────────────────────────────────────────────────────
export const getUsers = () => api.get('/users').then((r) => r.data)

export const removeUser = (mobile, role) => api.delete(`/users/${mobile}/${role}`)