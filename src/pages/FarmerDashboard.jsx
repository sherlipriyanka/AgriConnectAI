import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { getUser, getListings, getPoints, addListing, acceptBid, subscribe } from '../data/store'

const crops = ['Rice', 'Wheat', 'Tomato', 'Onion', 'Cotton', 'Sugarcane', 'Maize', 'Potato']

export default function FarmerDashboard() {
  const user = getUser()
  const [listings, setListings] = useState(getListings())
  const [points, setPoints] = useState(getPoints())
  const [form, setForm] = useState({ crop: 'Rice', quantity: '', quality: 'A', harvestDate: '', minPrice: '' })

  useEffect(() => {
    const refresh = () => {
      setListings(getListings())
      setPoints(getPoints())
    }
    return subscribe(refresh)
  }, [])

  if (!user) return <Navigate to="/login" />

  const mine = listings.filter((l) => l.farmerMobile === user.mobile)
  const sold = mine.filter((l) => l.status === 'sold')

  const submit = (e) => {
    e.preventDefault()
    addListing({
      ...form,
      quantity: Number(form.quantity),
      minPrice: Number(form.minPrice),
      farmerName: user.name,
      farmerMobile: user.mobile,
    })
    setForm({ ...form, quantity: '', harvestDate: '', minPrice: '' })
  }

  const input = 'w-full rounded-lg border p-3'

  return (
    <div className="mx-auto max-w-5xl p-4">
      <div className="mb-4 rounded-2xl bg-green-700 p-5 text-white">
        <h1 className="text-2xl font-bold">Welcome, {user.name} 🌾</h1>
        <div className="mt-3 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-lg bg-white/20 p-3"><p className="text-2xl font-bold">{mine.length}</p><p className="text-sm">Listings</p></div>
          <div className="rounded-lg bg-white/20 p-3"><p className="text-2xl font-bold">{sold.length}</p><p className="text-sm">Sold</p></div>
          <div className="rounded-lg bg-white/20 p-3"><p className="text-2xl font-bold">⭐ {points}</p><p className="text-sm">Reward points</p></div>
        </div>
      </div>

      <form onSubmit={submit} className="mb-6 rounded-2xl bg-white p-5 shadow">
        <h2 className="mb-3 text-lg font-semibold">List your crop</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <select className={input} value={form.crop} onChange={(e) => setForm({ ...form, crop: e.target.value })}>
            {crops.map((c) => <option key={c}>{c}</option>)}
          </select>
          <input className={input} type="number" min="1" required placeholder="Quantity (quintals)" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
          <select className={input} value={form.quality} onChange={(e) => setForm({ ...form, quality: e.target.value })}>
            <option value="A">Quality A (Premium)</option>
            <option value="B">Quality B (Good)</option>
            <option value="C">Quality C (Average)</option>
          </select>
          <input className={input} type="date" required value={form.harvestDate} onChange={(e) => setForm({ ...form, harvestDate: e.target.value })} />
          <input className={input} type="number" min="1" required placeholder="Minimum price (₹ per quintal)" value={form.minPrice} onChange={(e) => setForm({ ...form, minPrice: e.target.value })} />
          <button className="rounded-lg bg-green-700 py-3 font-semibold text-white">+ List crop (+10 points)</button>
        </div>
      </form>

      <h2 className="mb-3 text-lg font-semibold">My listings & live bids</h2>
      {mine.length === 0 && <p className="text-gray-500">No listings yet. Add your first crop above.</p>}

      <div className="grid gap-4 md:grid-cols-2">
        {mine.map((l) => {
          const bids = [...l.bids].sort((a, b) => b.price - a.price)
          return (
            <div key={l.id} className="rounded-2xl bg-white p-4 shadow">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold">{l.crop} · {l.quantity} qtl</h3>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${l.status === 'open' ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-700'}`}>
                  {l.status === 'open' ? 'LIVE' : 'SOLD'}
                </span>
              </div>
              <p className="text-sm text-gray-500">Quality {l.quality} · Min ₹{l.minPrice}/qtl · Harvest {l.harvestDate}</p>

              {l.status === 'sold' ? (
                <p className="mt-3 rounded-lg bg-green-50 p-3 text-green-800">
                  ✅ Sold to <b>{l.acceptedBid.buyerName}</b> at ₹{l.acceptedBid.price}/qtl
                </p>
              ) : bids.length === 0 ? (
                <p className="mt-3 text-sm text-gray-400">Waiting for buyer bids...</p>
              ) : (
                <div className="mt-3 space-y-2">
                  {bids.map((b, i) => (
                    <div key={b.id} className={`flex items-center justify-between rounded-lg p-2 ${i === 0 ? 'bg-yellow-50' : 'bg-gray-50'}`}>
                      <div>
                        <p className="font-semibold">{b.buyerName} {i === 0 && '🏆'}</p>
                        <p className="text-xs text-gray-500">{b.time}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-green-700">₹{b.price}</span>
                        <button onClick={() => acceptBid(l.id, b.id)} className="rounded bg-green-700 px-3 py-1 text-sm text-white">Accept</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}