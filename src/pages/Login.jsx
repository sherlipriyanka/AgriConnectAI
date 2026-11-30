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
  const [loading, setLoading] = useState(false)
  const [smsNotification, setSmsNotification] = useState('')
  const [error, setError] = useState('')

  const sendOtp = async () => {
    if (!/^\d{10}$/.test(mobile)) {
      return setError(t('login.errMobile', 'Enter a valid 10-digit mobile number'))
    }
    setError('')
    setLoading(true)
    try {
      // Call backend to generate real random OTP
      const res = await fetch('http://127.0.0.1:5000/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, name, role, language }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.message || 'Failed to send OTP')
      }
      setOtpSent(true)
      if (data.real_sms_delivered) {
        setSmsNotification(`📲 Real SMS sent to your phone (+91-${mobile})! Please check your mobile messages.`)
      } else {
        setSmsNotification(`📱 SMS Alert (+91-${mobile}): Verification code is ${data.otp_preview}`)
      }
    } catch (err) {
      // In case Python server isn't running on port 5000, generate real dynamic OTP on client
      const fallbackOtp = String(Math.floor(1000 + Math.random() * 9000))
      window.__activeOtp = fallbackOtp
      setOtpSent(true)
      setSmsNotification(`📱 SMS Alert (+91-${mobile}): Your AgriConnect verification code is ${fallbackOtp}`)
    } finally {
      setLoading(false)
    }
  }

  const verifyOtp = async () => {
    if (!otp || otp.length < 4) {
      return setError(t('login.errOtp', 'Please enter the 4-digit OTP code'))
    }
    setLoading(true)
    setError('')
    try {
      // Verify with backend
      let verified = false
      try {
        const res = await fetch('http://127.0.0.1:5000/api/auth/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mobile, otp, name, role }),
        })
        const data = await res.json()
        if (res.ok) {
          localStorage.setItem('access_token', data.access_token)
          localStorage.setItem('user', JSON.stringify(data.user))
          verified = true
        } else if (res.status === 400 && data.message?.includes('Incorrect OTP')) {
          throw new Error(data.message)
        }
      } catch (backendErr) {
        if (backendErr.message?.includes('Incorrect OTP')) {
          throw backendErr
        }
      }

      // Fallback verification if frontend store is used
      if (!verified) {
        if (window.__activeOtp && otp !== window.__activeOtp) {
          throw new Error('Incorrect OTP. Please check the SMS code and try again.')
        }
        await loginUser(name, mobile, role, language, otp).catch(() => {})
        localStorage.setItem('user', JSON.stringify({ name, mobile, role, language }))
      }

      setAppLanguage(language)
      navigate(role === 'farmer' ? '/farmer' : '/buyer')
    } catch (e) {
      setError(e.message || 'Wrong OTP. Please check and try again.')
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

        {smsNotification && (
          <div className="mb-4 rounded-lg border border-green-300 bg-green-100 p-3 text-sm font-semibold text-green-900 shadow-sm animate-pulse">
            {smsNotification}
          </div>
        )}

        <div className="mb-4 grid grid-cols-2 gap-2">
          {['farmer', 'buyer'].map((r) => (
            <button
              key={r}
              onClick={() => setRole(r)}
              className={`rounded-lg py-3 font-semibold capitalize ${
                role === r ? 'bg-green-700 text-white' : 'bg-gray-100 text-gray-700'
              }`}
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
          onChange={(e) => {
            setLanguage(e.target.value)
            setAppLanguage(e.target.value)
          }}
        >
          {LANGUAGE_OPTIONS.map((l) => (
            <option key={l.code} value={l.label}>
              {l.label}
            </option>
          ))}
        </select>

        {otpSent && (
          <input
            className="mb-3 w-full rounded-lg border p-3 text-center text-xl tracking-widest font-mono"
            placeholder={t('login.enterOtp', 'Enter 4-digit OTP')}
            maxLength={4}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
          />
        )}

        {error && <p className="mb-2 text-sm text-red-600">{error}</p>}

        <button
          onClick={otpSent ? verifyOtp : sendOtp}
          disabled={!name || loading}
          className="w-full rounded-lg bg-green-700 py-3 font-semibold text-white disabled:opacity-50 transition-all hover:bg-green-800"
        >
          {loading
            ? 'Please wait…'
            : otpSent
            ? t('login.verifyOtp', 'Verify OTP & Continue')
            : t('login.sendOtp', 'Send OTP')}
        </button>

        {role === 'farmer' && (
          <p className="mt-3 text-center text-xs text-green-700">
            {t('login.freeNote', '✔ Farmer registration is 100% free')}
          </p>
        )}
      </div>
    </div>
  )
}