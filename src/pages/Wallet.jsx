import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { getUser, getWallet, addFunds, subscribe } from '../data/store'

export default function Wallet() {
  const user = getUser()
  const [wallet, setWallet] = useState(user ? getWallet(user.mobile) : { balance: 0, txns: [] })
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState('UPI')
  const [processing, setProcessing] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!user) return
    return subscribe(() => setWallet(getWallet(user.mobile)))
  }, [])

  if (!user) return <Navigate to="/login" />
  if (user.role !== 'buyer') return <p className="p-6">The wallet is only for buyers.</p>

  const pay = () => {
    const n = Number(amount)
    if (!n || n < 100) return setMessage('Minimum amount is ₹100')
    setMessage('')
    setProcessing(true)
    setTimeout(() => {
      addFunds(user.mobile, n, method)
      setProcessing(false)
      setAmount('')
      setMessage(`✅ Payment of ₹${n} successful. Receipt generated.`)
    }, 1500)
  }

  return (
    <div className="mx-auto max-w-3xl p-4">
      <div className="mb-4 rounded-2xl bg-green-700 p-5 text-white">
        <p className="text-sm text-green-100">Prepaid wallet · {user.name}</p>
        <p className="text-4xl font-bold">₹{wallet.balance.toLocaleString('en-IN')}</p>
        {wallet.balance < 1000 && (
          <p className="mt-2 rounded bg-yellow-400 p-2 text-sm font-semibold text-yellow-900">
            ⚠ Low balance. Add funds to complete purchases.
          </p>
        )}
      </div>

      <div className="mb-6 rounded-2xl bg-white p-5 shadow">
        <h2 className="mb-3 text-lg font-semibold">Add funds (sandbox payment)</h2>
        <div className="mb-3 flex flex-wrap gap-2">
          {[5000, 10000, 25000, 50000].map((n) => (
            <button key={n} onClick={() => setAmount(String(n))} className="rounded-full border px-4 py-1 hover:bg-green-50">
              ₹{n.toLocaleString('en-IN')}
            </button>
          ))}
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <input
            type="number"
            className="rounded-lg border p-3"
            placeholder="Amount (₹)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <select className="rounded-lg border p-3" value={method} onChange={(e) => setMethod(e.target.value)}>
            <option>UPI</option>
            <option>Debit Card</option>
            <option>Net Banking</option>
          </select>
          <button onClick={pay} disabled={processing} className="rounded-lg bg-green-700 py-3 font-semibold text-white disabled:opacity-50">
            {processing ? 'Processing...' : 'Pay & add funds'}
          </button>
        </div>
        {message && <p className="mt-3 text-sm font-medium">{message}</p>}
        <p className="mt-2 text-xs text-gray-400">Demo mode: no real money is charged.</p>
      </div>

      <h2 className="mb-3 text-lg font-semibold">Transaction history</h2>
      {wallet.txns.length === 0 && <p className="text-gray-500">No transactions yet.</p>}
      <div className="space-y-2">
        {wallet.txns.map((t) => (
          <div key={t.id} className="flex items-center justify-between rounded-lg bg-white p-3 shadow">
            <div>
              <p className="font-medium">{t.note}</p>
              <p className="text-xs text-gray-500">{t.time}</p>
            </div>
            <div className="text-right">
              <p className={`font-bold ${t.type === 'credit' ? 'text-green-700' : 'text-red-600'}`}>
                {t.type === 'credit' ? '+' : '-'}₹{t.amount.toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-gray-500">Balance ₹{t.balance.toLocaleString('en-IN')}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}