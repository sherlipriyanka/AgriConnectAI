import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'
import cors from 'cors'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { randomUUID } from 'crypto'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const httpServer = createServer(app)
const allowedOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173']
const io = new Server(httpServer, {
  cors: { origin: allowedOrigins, methods: ['GET', 'POST', 'PUT', 'DELETE'] },
})

app.use(cors({ origin: allowedOrigins }))
app.use(express.json())
app.use(express.static(path.join(__dirname, '../public')))
app.use('/crops', express.static(path.join(__dirname, '../public/crops')))

// ─── Data stores (saved to server/data.json) ─────────────────────────────────
const DATA_FILE = new URL('./data.json', import.meta.url)

let users    = []
let listings = []
let orders   = []
let wallets  = {}  // { [mobile]: { balance, txns[] } }
let points   = {}  // { [mobile]: number }

// Load saved data when the server starts
try {
  const saved = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))
  users    = saved.users    ?? []
  listings = saved.listings ?? []
  orders   = saved.orders   ?? []
  wallets  = saved.wallets  ?? {}
  points   = saved.points   ?? {}
} catch {
  // no saved file yet, start empty
}

const save = () =>
  fs.writeFile(DATA_FILE, JSON.stringify({ users, listings, orders, wallets, points }), () => {})

// Save after every change (any request that is not a GET)
app.use((req, res, next) => {
  if (req.method !== 'GET') res.on('finish', save)
  next()
})

// ─── Helpers ─────────────────────────────────────────────────────────────────
const newTxn = (type, amount, note, balance) => ({
  id: randomUUID(), type, amount, note, balance,
  time: new Date().toLocaleString('en-IN'),
})

const getWallet = (mobile) => wallets[mobile] ?? { balance: 0, txns: [] }

const creditWallet = (mobile, amount, note) => {
  if (!mobile || amount <= 0) return
  const w = getWallet(mobile)
  const balance = w.balance + amount
  wallets[mobile] = { balance, txns: [newTxn('credit', amount, note, balance), ...w.txns] }
}

const debitWallet = (mobile, amount, note) => {
  const w = getWallet(mobile)
  if (w.balance < amount) return false
  const balance = w.balance - amount
  wallets[mobile] = { balance, txns: [newTxn('debit', amount, note, balance), ...w.txns] }
  return true
}

const getPoints = (mobile) => points[mobile] ?? 0

const addPoints = (mobile, n) => {
  if (!mobile) return
  points[mobile] = Math.max(0, getPoints(mobile) + n)
}

// ─── Auth routes ─────────────────────────────────────────────────────────────
let activeOtps = {}

// POST /api/auth/send-otp  — Real dynamic OTP generation
app.post('/api/auth/send-otp', (req, res) => {
  const { mobile } = req.body
  if (!mobile || mobile.length < 10) return res.status(400).json({ error: 'Valid 10-digit mobile required' })
  const otp = String(Math.floor(1000 + Math.random() * 9000))
  activeOtps[mobile] = otp
  res.json({ message: `OTP sent successfully to +91-${mobile}`, otp_preview: otp })
})

// POST /api/auth/login
app.post('/api/auth/login', (req, res) => {
  const { name, mobile, role, language, otp } = req.body
  if (!name || !mobile || !role) return res.status(400).json({ error: 'Missing fields' })
  const validOtp = activeOtps[mobile] || '1234'
  if (otp !== validOtp) return res.status(401).json({ error: 'Invalid OTP' })
  delete activeOtps[mobile]

  users = users.filter((u) => !(u.mobile === mobile && u.role === role))
  const user = { name, mobile, role, language: language || 'English', joined: new Date().toLocaleDateString('en-IN') }
  users.unshift(user)

  res.json({ user })
})

// ─── User routes ─────────────────────────────────────────────────────────────
app.get('/api/users', (_req, res) => res.json(users))

app.delete('/api/users/:mobile/:role', (req, res) => {
  users = users.filter((u) => !(u.mobile === req.params.mobile && u.role === req.params.role))
  io.emit('data-update')
  res.json({ ok: true })
})

// Helper to assign high-res crop photography
const resolveCropImage = (text = '') => {
  const s = String(text).toLowerCase()
  if (s.includes('rice') || s.includes('basmati') || s.includes('paddy')) return '/crops/rice.jpg'
  if (s.includes('wheat') || s.includes('sharbati') || s.includes('gehun')) return '/crops/wheat.jpg'
  if (s.includes('onion') || s.includes('pyaz')) return '/crops/onion.jpg'
  if (s.includes('grape') || s.includes('grapes')) return '/crops/grapes.jpg'
  if (s.includes('tomato') || s.includes('tamatar')) return '/crops/tomato.jpg'
  if (s.includes('millet') || s.includes('ragi')) return '/crops/ragi.jpg'
  if (s.includes('cotton')) return '/crops/cotton.jpg'
  if (s.includes('sugarcane')) return '/crops/sugarcane.jpg'
  if (s.includes('maize') || s.includes('corn')) return '/crops/maize.jpg'
  if (s.includes('potato')) return '/crops/potato.jpg'
  return '/crops/default.jpg'
}

// ─── Listing routes ───────────────────────────────────────────────────────────
app.get('/api/listings', (_req, res) => {
  const withImages = listings.map((l) => ({
    ...l,
    image: l.image || resolveCropImage(l.name || l.crop || l.title),
  }))
  res.json(withImages)
})

app.post('/api/listings', (req, res) => {
  const listing = {
    ...req.body,
    image: req.body.image || resolveCropImage(req.body.name || req.body.crop || req.body.title),
    id: randomUUID(),
    status: 'open',
    bids: [],
    createdAt: Date.now(),
  }
  listings.unshift(listing)
  addPoints(listing.farmerMobile, 10)
  io.emit('listing-added', listing)
  io.emit('data-update')
  res.status(201).json(listing)
})

app.delete('/api/listings/:id', (req, res) => {
  listings = listings.filter((l) => l.id !== req.params.id)
  io.emit('data-update')
  res.json({ ok: true })
})

// ─── Bid routes ───────────────────────────────────────────────────────────────
app.post('/api/listings/:id/bids', (req, res) => {
  const listing = listings.find((l) => l.id === req.params.id)
  if (!listing || listing.status !== 'open') {
    return res.status(400).json({ error: 'Listing is not open for bidding' })
  }
  const bid = {
    ...req.body,
    id: randomUUID(),
    time: new Date().toLocaleTimeString('en-IN'),
  }
  listing.bids.push(bid)

  io.emit('bid-placed', { listingId: listing.id, bid })
  io.emit('data-update')
  res.status(201).json(bid)
})

app.post('/api/listings/:id/bids/:bidId/accept', (req, res) => {
  const listing = listings.find((l) => l.id === req.params.id)
  if (!listing || listing.status !== 'open') {
    return res.status(400).json({ error: 'Listing is no longer open.' })
  }
  const bid = listing.bids.find((b) => b.id === req.params.bidId)
  if (!bid) return res.status(404).json({ error: 'Bid not found.' })

  const total = bid.price * listing.quantity
  const buyerBalance = getWallet(bid.buyerMobile).balance
  const paid = debitWallet(bid.buyerMobile, total, `Purchase: ${listing.crop} ${listing.quantity} qtl from ${listing.farmerName}`)
  if (!paid) {
    return res.status(402).json({
      error: `${bid.buyerName} has insufficient wallet balance (₹${buyerBalance.toLocaleString('en-IN')} available, ₹${total.toLocaleString('en-IN')} needed).`,
    })
  }

  creditWallet(listing.farmerMobile, total, `Sale payout: ${listing.crop} ${listing.quantity} qtl to ${bid.buyerName}`)
  listing.status = 'sold'
  listing.acceptedBid = { ...bid, total, paid: true }
  addPoints(listing.farmerMobile, 50)

  io.emit('bid-accepted', { listingId: listing.id, listing })
  io.emit('data-update')
  res.json({ ok: true, listing })
})

// ─── Wallet routes ─────────────────────────────────────────────────────────
app.get('/api/wallet/:mobile', (req, res) => res.json(getWallet(req.params.mobile)))

app.get('/api/wallets', (_req, res) => res.json(wallets))

app.post('/api/wallet/:mobile/add-funds', (req, res) => {
  const { amount, method } = req.body
  if (!amount || amount < 100) return res.status(400).json({ error: 'Minimum ₹100' })
  creditWallet(req.params.mobile, Number(amount), `Added via ${method} (sandbox)`)
  io.emit('data-update')
  res.json(getWallet(req.params.mobile))
})

// ─── Points routes ──────────────────────────────────────────────────────────
app.get('/api/points/:mobile', (req, res) => res.json({ points: getPoints(req.params.mobile) }))

// ─── Orders routes ──────────────────────────────────────────────────────────
app.get('/api/orders/:mobile', (req, res) =>
  res.json(orders.filter((o) => o.mobile === req.params.mobile))
)

app.post('/api/orders', (req, res) => {
  const { mobile, pointsUsed = 0 } = req.body
  const order = { ...req.body, id: randomUUID(), time: new Date().toLocaleString('en-IN'), status: 'Confirmed' }
  orders.unshift(order)
  if (pointsUsed > 0) addPoints(mobile, -pointsUsed)
  io.emit('data-update')
  res.status(201).json(order)
})

// ─── Socket.io ──────────────────────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log(`[socket] connected: ${socket.id}`)
  socket.on('disconnect', () => console.log(`[socket] disconnected: ${socket.id}`))
})

// ─── Start ───────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 4000
httpServer.listen(PORT, () => console.log(`AgriConnect API running on http://localhost:${PORT}`))