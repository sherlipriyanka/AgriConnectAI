const KEY = 'agri_listings'
const POINTS = 'agri_points'
const WALLETS = 'agri_wallets'

const notify = () => window.dispatchEvent(new Event('agri-update'))

export const getUser = () => {
  try { return JSON.parse(localStorage.getItem('user')) } catch { return null }
}

export const getListings = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || [] } catch { return [] }
}

const save = (list) => {
  localStorage.setItem(KEY, JSON.stringify(list))
  notify()
}

export const getPoints = () => Number(localStorage.getItem(POINTS) || 0)

export const addPoints = (n) => {
  localStorage.setItem(POINTS, getPoints() + n)
  notify()
}

/* ---------- Wallet ---------- */
const allWallets = () => {
  try { return JSON.parse(localStorage.getItem(WALLETS)) || {} } catch { return {} }
}

export const getWallet = (mobile) => allWallets()[mobile] || { balance: 0, txns: [] }

const saveWallet = (mobile, wallet) => {
  localStorage.setItem(WALLETS, JSON.stringify({ ...allWallets(), [mobile]: wallet }))
}

const newTxn = (type, amount, note, balance) => ({
  id: Date.now() + Math.random(),
  type,
  amount,
  note,
  balance,
  time: new Date().toLocaleString(),
})

export const addFunds = (mobile, amount, method) => {
  const w = getWallet(mobile)
  const balance = w.balance + amount
  saveWallet(mobile, {
    balance,
    txns: [newTxn('credit', amount, `Added via ${method} (sandbox)`, balance), ...w.txns],
  })
  notify()
}

const debit = (mobile, amount, note) => {
  const w = getWallet(mobile)
  if (w.balance < amount) return false
  const balance = w.balance - amount
  saveWallet(mobile, { balance, txns: [newTxn('debit', amount, note, balance), ...w.txns] })
  return true
}

/* ---------- Listings and bids ---------- */
export const addListing = (listing) => {
  save([{ ...listing, id: Date.now(), status: 'open', bids: [] }, ...getListings()])
  addPoints(10)
}

export const placeBid = (listingId, bid) => {
  save(
    getListings().map((l) =>
      l.id === listingId && l.status === 'open'
        ? { ...l, bids: [...l.bids, { ...bid, id: Date.now(), time: new Date().toLocaleTimeString() }] }
        : l
    )
  )
}

export const acceptBid = (listingId, bidId) => {
  const list = getListings()
  const l = list.find((x) => x.id === listingId)
  const b = l.bids.find((x) => x.id === bidId)
  const total = b.price * l.quantity
  const paid = debit(b.buyerMobile, total, `Purchase: ${l.crop} ${l.quantity} qtl from ${l.farmerName}`)
  save(
    list.map((x) =>
      x.id === listingId ? { ...x, status: 'sold', acceptedBid: { ...b, total, paid } } : x
    )
  )
  addPoints(50)
}

export const subscribe = (fn) => {
  window.addEventListener('agri-update', fn)
  window.addEventListener('storage', fn)
  return () => {
    window.removeEventListener('agri-update', fn)
    window.removeEventListener('storage', fn)
  }
}