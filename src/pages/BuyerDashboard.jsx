import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { getUser, getListings, placeBid, subscribe } from '../data/store'

export default function BuyerDashboard() {
  const user = getUser()
  const [listings, setListings] = useState(getListings())
  const [amounts, setAmounts] = useState({})
  const [error, setError] = useState({})

  useEffect(() => subscribe(() => setListings(getListings())), [])

  if (!user) return <Navigate to="/login" />

  const open = listings.filter((l) => l.status === 'open')
  const won = listings.filter((l) => l.status === 'sold' && l.acceptedBid?.buyerMobile === user.mobile)

  const bid = (l) => {
    const price = Number(amounts[l.id])
    const highest = Math.max(l.minPrice - 1, ...l.bids.map((b) => b.price))
    if (!price || price <= highest) {
      return setError({ ...error, [l.id]: `Bid must be higher than ₹${highest}` })
    }
    setError({ ...error, [l.id]: '' })
    placeBid(l.id, { buyerName: user.name, buyerMobile: user.mobile, price })
    setAmounts({ ...amounts, [l.id]: '' })
  }

  return (
    <div className="mx-auto max-w-5xl p-4">
      <div className="mb-4 rounded-2xl bg-green-700 p-5 text-white">
        <h1 className="text-2xl font-bold">Welcome, {user.name} 🛒</h1>
        <p className="text-sm text-green-100">{open.length} live listings · {won.length} won</p>
      </div>

      <h2 className="mb-3 text-lg font-semibold">Live auctions</h2>
      {open.length === 0 && <p className="text-gray-500">No live listings. Ask a farmer account to list a crop.</p>}

      <div className="grid gap-4 md:grid-cols-2">
        {open.map((l) => {
          const top = l.bids.length ? Math.max(...l.bids.map((b) => b.price)) : null
          const mine = top !== null && l.bids.find((b) => b.price === top)?.buyerMobile === user.mobile
          return (
            <div key={l.id} className="rounded-2xl bg-white p-4 shadow">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold">{l.crop} · {l.quantity} qtl</h3>
                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">LIVE</span>
              </div>
              <p className="text-sm text-gray-500">Farmer {l.farmerName} · Quality {l.quality} · Harvest {l.harvestDate}</p>
              <div className="mt-2 flex justify-between text-sm">
                <span>Min price: <b>₹{l.minPrice}</b></span>
                <span>Highest bid: <b className="text-green-700">{top ? `₹${top}` : 'No bids'}</b></span>
              </div>
              {mine && <p className="mt-2 rounded bg-yellow-50 p-2 text-sm text-yellow-800">🏆 You are the highest bidder</p>}

              <div className="mt-3 flex gap-2">
                <input
                  type="number"
                  className="w-full rounded-lg border p-2"
                  placeholder="Your bid (₹ per qtl)"
                  value={amounts[l.id] || ''}
                  onChange={(e) => setAmounts({ ...amounts, [l.id]: e.target.value })}
                />
                <button onClick={() => bid(l)} className="rounded-lg bg-green-700 px-4 font-semibold text-white">Bid</button>
              </div>
              {error[l.id] && <p className="mt-1 text-sm text-red-600">{error[l.id]}</p>}
            </div>
          )
        })}
      </div>

      {won.length > 0 && (
        <>
          <h2 className="mb-3 mt-6 text-lg font-semibold">Won purchases</h2>
          <div className="space-y-2">
            {won.map((l) => (
              <div key={l.id} className="rounded-lg bg-white p-3 shadow">
                ✅ {l.crop} · {l.quantity} qtl from {l.farmerName} at ₹{l.acceptedBid.price}/qtl
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}