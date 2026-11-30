import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const languages = [
  'English', 'ಕನ್ನಡ (Kannada)', 'हिन्दी (Hindi)', 'తెలుగు (Telugu)',
  'தமிழ் (Tamil)', 'മലയാളം (Malayalam)', 'मराठी (Marathi)', 'ગુજરાતી (Gujarati)',
  'ਪੰਜਾਬੀ (Punjabi)', 'বাংলা (Bengali)', 'ଓଡ଼ିଆ (Odia)', 'اردو (Urdu)',
]

export default function Login() {
  const navigate = useNavigate()
  const [role, setRole] = useState('farmer')
  const [name, setName] = useState('')
  const [mobile, setMobile] = useState('')
  const [language, setLanguage] = useState('English')
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')

  const sendOtp = () => {
    if (!/^\d{10}$/.test(mobile)) return setError('Enter a valid 10-digit mobile number')
    setError('')
    setOtpSent(true)
  }

  const verifyOtp = () => {
    if (otp !== '1234') return setError('Wrong OTP. Use 1234 for the demo')
    localStorage.setItem('user', JSON.stringify({ name, mobile, role, language }))
    navigate(role === 'farmer' ? '/farmer' : '/buyer')
  }

  return (
    <div className="flex min-h-[85vh] items-center justify-center bg-green-50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lg">
        <h1 className="mb-1 text-center text-2xl font-bold text-green-700">AgriConnect AI</h1>
        <p className="mb-4 text-center text-sm text-gray-500">Register free. Sell directly. No middlemen.</p>

        <div className="mb-4 grid grid-cols-2 gap-2">
          {['farmer', 'buyer'].map((r) => (
            <button
              key={r}
              onClick={() => setRole(r)}
              className={`rounded-lg py-3 font-semibold capitalize ${
                role === r ? 'bg-green-700 text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              {r === 'farmer' ? '🌾 Farmer' : '🛒 Buyer'}
            </button>
          ))}
        </div>

        <input
          className="mb-3 w-full rounded-lg border p-3"
          placeholder="Full name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className="mb-3 w-full rounded-lg border p-3"
          placeholder="Mobile number"
          maxLength={10}
          value={mobile}
          onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
        />
        <select
          className="mb-3 w-full rounded-lg border p-3"
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
        >
          {languages.map((l) => <option key={l}>{l}</option>)}
        </select>

        {otpSent && (
          <input
            className="mb-3 w-full rounded-lg border p-3 text-center text-xl tracking-widest"
            placeholder="Enter OTP"
            maxLength={4}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
          />
        )}

        {error && <p className="mb-2 text-sm text-red-600">{error}</p>}

        <button
          onClick={otpSent ? verifyOtp : sendOtp}
          disabled={!name}
          className="w-full rounded-lg bg-green-700 py-3 font-semibold text-white disabled:opacity-50"
        >
          {otpSent ? 'Verify OTP & Continue' : 'Send OTP'}
        </button>

        {role === 'farmer' && (
          <p className="mt-3 text-center text-xs text-green-700">✔ Farmer registration is 100% free</p>
        )}
      </div>
    </div>
  )
}