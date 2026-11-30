import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { loginUser } from '../data/store'
import { setAppLanguage, LANGUAGE_OPTIONS } from '../i18n'

export default function Login() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [role, setRole] = useState('farmer')
  const [name, setName] = useState('')
  const [mobile, setMobile] = useState('')
  const [language, setLanguage] = useState('English')
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const sendOtp = () => {
    if (!/^\d{10}$/.test(mobile)) return setError(t('login.errMobile', 'Enter a valid 10-digit mobile number'))
    setError('')
    setOtpSent(true)
  }

  const verifyOtp = async () => {
    setLoading(true)
    setError('')
    try {
      await loginUser(name, mobile, role, language, otp)
      setAppLanguage(language)
      navigate(role === 'farmer' ? '/farmer' : '/buyer')
    } catch (e) {
      setError(e.response?.data?.error ?? t('login.errOtp', 'Wrong OTP. Use 1234 for the demo'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-[85vh] items-center justify-center bg-green-50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lg">
        <h1 className="mb-1 text-center text-2xl font-bold text-green-700">AgriConnect AI</h1>
        <p className="mb-4 text-center text-sm text-gray-500">
          {t('login.tagline', 'Register free. Sell directly. No middlemen.')}
        </p>

        <div className="mb-4 grid grid-cols-2 gap-2">
          {['farmer', 'buyer'].map((r) => (
            <button
              key={r}
              onClick={() => setRole(r)}
              className={`rounded-lg py-3 font-semibold capitalize ${role === r ? 'bg-green-700 text-white' : 'bg-gray-100 text-gray-700'}`}
            >
              {r === 'farmer' ? t('login.farmer', '🌾 Farmer') : t('login.buyer', '🛒 Buyer')}
            </button>
          ))}
        </div>

        <input
          className="mb-3 w-full rounded-lg border p-3"
          placeholder={t('login.fullName', 'Full name')}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className="mb-3 w-full rounded-lg border p-3"
          placeholder={t('login.mobilePlaceholder', 'Mobile number')}
          maxLength={10}
          value={mobile}
          onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
        />
        <select
          className="mb-3 w-full rounded-lg border p-3"
          value={language}
          onChange={(e) => { setLanguage(e.target.value); setAppLanguage(e.target.value) }}
        >
          {LANGUAGE_OPTIONS.map((l) => (
            <option key={l.code} value={l.label}>{l.label}</option>
          ))}
        </select>

        {otpSent && (
          <input
            className="mb-3 w-full rounded-lg border p-3 text-center text-xl tracking-widest"
            placeholder={t('login.enterOtp', 'Enter OTP')}
            maxLength={4}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
          />
        )}

        {error && <p className="mb-2 text-sm text-red-600">{error}</p>}

        <button
          onClick={otpSent ? verifyOtp : sendOtp}
          disabled={!name || loading}
          className="w-full rounded-lg bg-green-700 py-3 font-semibold text-white disabled:opacity-50"
        >
          {loading ? 'Please wait…' : otpSent
            ? t('login.verifyOtp', 'Verify OTP & Continue')
            : t('login.sendOtp', 'Send OTP')}
        </button>

        {role === 'farmer' && (
          <p className="mt-3 text-center text-xs text-green-700">
            {t('login.freeNote', '✔ Farmer registration is 100% free')}
          </p>
        )}
        <p className="mt-4 text-center text-xs text-gray-400">Demo OTP: 1234</p>
      </div>
    </div>
  )
}