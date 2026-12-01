import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Sprout,
  Lock,
  Mail,
  User,
  MapPin,
  Globe,
  ArrowRight,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { authApi, clearSession, isUserSuspended } from '../api/client';
import { LANGUAGE_OPTIONS } from '../i18n';

export default function Login() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Mode: 'login' | 'register'
  const [mode, setMode] = useState(() => (searchParams.get('mode') === 'register' ? 'register' : 'login'));
  // Role: 'farmer' | 'buyer'
  const [role, setRole] = useState(() => searchParams.get('role') || 'farmer');

  // Form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [stateName, setStateName] = useState('Punjab');
  const [district, setDistrict] = useState('Ludhiana');
  const [language, setLanguage] = useState('en');

  // UI status
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    const qMode = searchParams.get('mode');
    const qRole = searchParams.get('role');
    if (qMode) setMode(qMode);
    if (qRole) setRole(qRole);
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (mode === 'login') {
      if (!email.trim()) return setError('Please enter your email or phone number');
      if (!password) return setError('Please enter your password');

      setLoading(true);
      try {
        const res = await authApi.login({ email, password, role });
        if (!res.access_token) {
          throw new Error('Authentication token was not returned by server.');
        }
        if (isUserSuspended(res.user)) {
          clearSession();
          window.dispatchEvent(new Event('agri-auth-change'));
          setError('Your account has been suspended by the platform administrator. Contact support for reactivation.');
          return;
        }
        setSuccessMsg('Login successful! Redirecting to dashboard...');
        window.dispatchEvent(new Event('agri-auth-change'));

        setTimeout(() => {
          const r = res.user?.role;
          navigate(r === 'admin' ? '/admin' : r === 'buyer' ? '/buyer' : '/farmer');
        }, 600);
      } catch (err) {
        const msg = err.message || 'Login failed';
        if (err.status === 401 || msg.toLowerCase().includes('invalid')) {
          setError('Invalid email or password. Please verify your credentials or register a new account.');
        } else if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
          setError('Unable to reach authentication server. Please verify the backend service is running.');
        } else {
          setError(msg);
        }
      } finally {
        setLoading(false);
      }
    } else {
      // Registration
      if (!fullName.trim()) return setError('Please enter your full name');
      if (!email.trim() || !email.includes('@')) return setError('Please enter a valid email address');
      if (!phone.trim() || phone.replace(/\D/g, '').length < 10) return setError('Please enter a valid 10-digit mobile number');
      if (!password || password.length < 6) return setError('Password must be at least 6 characters');

      setLoading(true);
      try {
        const payload = {
          full_name: fullName,
          email,
          phone: phone.replace(/\D/g, ''),
          password,
          role,
          state: stateName,
          district: district || 'Central',
          preferred_language: language,
        };

        const res = await authApi.register(payload);
        if (!res.access_token) {
          throw new Error('Authentication token was not returned by server.');
        }
        setSuccessMsg('Account created successfully! Redirecting...');
        window.dispatchEvent(new Event('agri-auth-change'));

        setTimeout(() => {
          navigate((res.user?.role || role) === 'buyer' ? '/buyer' : '/farmer');
        }, 600);
      } catch (err) {
        setError(err.message || 'Could not complete registration. Please check fields.');
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="min-h-[88vh] flex items-center justify-center p-4 sm:p-6 bg-[#F8FAF5]">
      <div className="w-full max-w-xl bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
        {/* Header Ribbon */}
        <div className="bg-gradient-to-r from-[#14532d] via-[#166534] to-[#15803d] p-6 text-white text-center">
          <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center mx-auto mb-2 text-white border border-white/20">
            <Sprout className="w-7 h-7 text-[#86efac]" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">{t('appTitle')}</h1>
          <p className="text-xs text-emerald-100 mt-1">
            {t('login.heroSub')}
          </p>

          {/* Role Tabs */}
          <div className="mt-5 grid grid-cols-2 p-1 bg-white/15 rounded-xl border border-white/20">
            <button
              type="button"
              onClick={() => setRole('farmer')}
              className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                role === 'farmer'
                  ? 'bg-white text-[#166534] shadow-sm'
                  : 'text-white hover:bg-white/10'
              }`}
            >
              <span>{t('login.farmerPortal')}</span>
            </button>
            <button
              type="button"
              onClick={() => setRole('buyer')}
              className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                role === 'buyer'
                  ? 'bg-white text-[#166534] shadow-sm'
                  : 'text-white hover:bg-white/10'
              }`}
            >
              <span>{t('login.buyerPortal')}</span>
            </button>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-6 sm:p-8">
          {/* Mode Switcher (Login vs Register) */}
          <div className="flex border-b border-gray-100 pb-4 mb-6 justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                {mode === 'login'
                  ? (role === 'farmer' ? t('login.farmerLogin') : t('login.buyerLogin'))
                  : (role === 'farmer' ? t('login.createFarmer') : t('login.createBuyer'))}
              </h2>
              <p className="text-xs text-gray-500">
                {mode === 'login' ? t('login.loginSub') : t('login.registerSub')}
              </p>
            </div>

            <div className="flex bg-gray-100 p-0.5 rounded-lg text-xs font-semibold">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`px-3 py-1 rounded-md transition-all ${
                  mode === 'login' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'
                }`}
              >
                {t('login.logInTab')}
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`px-3 py-1 rounded-md transition-all ${
                  mode === 'register' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'
                }`}
              >
                {t('login.registerTab')}
              </button>
            </div>
          </div>

          {/* Alerts */}
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3 rounded-xl bg-green-50 border border-green-200 flex items-start gap-2 text-xs text-[#166534]">
              <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">{t('common.fullName')}</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      placeholder={role === 'farmer' ? 'e.g. Sardar Balwinder Singh' : 'e.g. Vikram Mehta (BigBasket)'}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#166534] focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">{t('login.stateLocation')}</label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                      <select
                        value={stateName}
                        onChange={(e) => setStateName(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#166534]"
                      >
                        <option value="Punjab">Punjab</option>
                        <option value="Haryana">Haryana</option>
                        <option value="Maharashtra">Maharashtra</option>
                        <option value="Karnataka">Karnataka</option>
                        <option value="Tamil Nadu">Tamil Nadu</option>
                        <option value="Andhra Pradesh">Andhra Pradesh</option>
                        <option value="Madhya Pradesh">Madhya Pradesh</option>
                        <option value="Gujarat">Gujarat</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">{t('login.districtMandi')}</label>
                    <input
                      type="text"
                      placeholder="e.g. Ludhiana / Nashik / Kolar"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#166534]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">{t('login.preferredLang')}</label>
                  <div className="relative">
                    <Globe className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#166534]"
                    >
                      {LANGUAGE_OPTIONS.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.nativeName || l.label} ({l.code.toUpperCase()})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">{t('login.phoneNum')}</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-xs font-bold text-gray-500">+91</span>
                    <input
                      type="tel"
                      maxLength={10}
                      required
                      placeholder="9876543210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                      className="w-full pl-11 pr-3 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#166534]"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                {mode === 'login' ? t('login.emailOrMobile') : t('login.emailAddress')}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  placeholder={role === 'farmer' ? 'balwinder.singh@agriconnect.in' : 'procurement@bigbasket.com'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#166534]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">{t('common.password')}</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#166534]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white font-bold text-xs shadow-md shadow-green-900/10 flex items-center justify-center gap-2 transition-all disabled:opacity-60"
            >
              {loading ? (
                <span>{t('login.authenticating')}</span>
              ) : (
                <>
                  <span>
                    {mode === 'login'
                      ? (role === 'farmer' ? t('login.signInFarmer') : t('login.signInBuyer'))
                      : (role === 'farmer' ? t('login.regFarmer') : t('login.regBuyer'))}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Footer Notes */}
          <div className="mt-6 pt-4 border-t border-gray-100 text-center text-xs text-gray-500">
            {mode === 'login' ? (
              <p>
                {t('login.noAccount')}{' '}
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="text-[#166534] font-bold hover:underline"
                >
                  {t('login.registerFree')}
                </button>
              </p>
            ) : (
              <p>
                {t('login.alreadyRegistered')}{' '}
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-[#166534] font-bold hover:underline"
                >
                  {t('login.logInTab')}
                </button>
              </p>
            )}
            <p className="mt-2 text-[10px] text-gray-400">
              {t('login.securityNote')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
