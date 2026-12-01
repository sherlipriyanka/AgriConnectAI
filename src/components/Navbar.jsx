import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Sprout,
  Menu,
  X,
  Globe,
  LogOut,
  ChevronDown,
  Sparkles,
  Wallet,
  TrendingUp,
  Gavel,
  LayoutDashboard,
  FileText,
  Wrench,
  ShieldCheck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getStoredUser, isAuthenticated, clearSession } from '../api/client';
import { LANGUAGE_OPTIONS, getLanguageCode, setAppLanguage } from '../i18n';

export default function Navbar() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [user, setUser] = useState(() => (isAuthenticated() ? getStoredUser() : null));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const currentLang = getLanguageCode(i18n.resolvedLanguage || i18n.language);

  // Sync user state on storage change or window event
  useEffect(() => {
    const handleSync = () => setUser(isAuthenticated() ? getStoredUser() : null);
    window.addEventListener('storage', handleSync);
    window.addEventListener('agri-auth-change', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('agri-auth-change', handleSync);
    };
  }, []);

  const handleLogout = () => {
    clearSession();
    setUser(null);
    setUserDropdownOpen(false);
    setMobileMenuOpen(false);
    window.dispatchEvent(new Event('agri-auth-change'));
    navigate('/');
  };

  const handleLanguageChange = (langCode) => {
    setAppLanguage(langCode);
    setLangDropdownOpen(false);
  };

  const activeLinkStyle = ({ isActive }) =>
    `px-3 py-2 text-sm font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
      isActive
        ? 'bg-[#166534] text-white shadow-sm'
        : 'text-gray-700 hover:text-[#166534] hover:bg-green-50/80'
    }`;

  const currentLangLabel =
    LANGUAGE_OPTIONS.find((l) => l.code === currentLang)?.nativeName ||
    LANGUAGE_OPTIONS.find((l) => l.code === currentLang)?.label ||
    'English';

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18">
          {/* Logo & Brand */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#166534] to-[#22C55E] flex items-center justify-center text-white shadow-md shadow-green-900/10 group-hover:scale-105 transition-transform">
              <Sprout className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight text-[#166534] flex items-center gap-1">
                AgriConnect <span className="text-[#22C55E]">AI</span>
              </span>
              <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-widest hidden sm:block">
                {t('tagline')}
              </p>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          {user ? (
            <nav className="hidden lg:flex items-center gap-1">
              {user.role === 'admin' ? (
                <NavLink to="/admin" className={activeLinkStyle}>
                  <ShieldCheck className="w-4 h-4 text-[#166534]" />
                  {t('nav.admin')}
                </NavLink>
              ) : user.role === 'farmer' ? (
                <>
                  <NavLink to="/farmer" className={activeLinkStyle}>
                    <LayoutDashboard className="w-4 h-4 text-[#166534]" />
                    {t('nav.farmerPortal')}
                  </NavLink>
                  <NavLink to="/bidding" className={activeLinkStyle}>
                    <Gavel className="w-4 h-4 text-amber-500" />
                    {t('nav.bidding')}
                  </NavLink>
                  <NavLink to="/store" className={activeLinkStyle}>
                    <Wrench className="w-4 h-4 text-emerald-600" />
                    {t('nav.store')}
                  </NavLink>
                  <NavLink to="/insights" className={activeLinkStyle}>
                    <TrendingUp className="w-4 h-4 text-[#166534]" />
                    {t('nav.insights')}
                  </NavLink>
                  <NavLink to="/ai-assistant" className={activeLinkStyle}>
                    <Sparkles className="w-4 h-4 text-[#22C55E]" />
                    {t('nav.aiHelp')}
                  </NavLink>
                </>
              ) : (
                <>
                  <NavLink to="/buyer" className={activeLinkStyle}>
                    <LayoutDashboard className="w-4 h-4 text-[#166534]" />
                    {t('nav.buyerHome')}
                  </NavLink>
                  <NavLink to="/bidding" className={activeLinkStyle}>
                    <Gavel className="w-4 h-4 text-amber-500" />
                    {t('nav.bidding')}
                  </NavLink>
                  <NavLink to="/market" className={activeLinkStyle}>
                    <Sprout className="w-4 h-4 text-[#166534]" />
                    {t('nav.browseCrops')}
                  </NavLink>
                  <NavLink to="/wallet" className={activeLinkStyle}>
                    <Wallet className="w-4 h-4 text-emerald-600" />
                    {t('nav.wallet')}
                  </NavLink>
                  <NavLink to="/insights" className={activeLinkStyle}>
                    <TrendingUp className="w-4 h-4 text-[#166534]" />
                    {t('nav.insights')}
                  </NavLink>
                  <NavLink to="/ai-assistant" className={activeLinkStyle}>
                    <Sparkles className="w-4 h-4 text-[#22C55E]" />
                    {t('nav.aiHelp')}
                  </NavLink>
                </>
              )}
            </nav>
          ) : null}

          {/* Right Action Bar */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Language Selector Dropdown (visible on both mobile and desktop) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setLangDropdownOpen(!langDropdownOpen)}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                title="Change Language"
              >
                <Globe className="w-3.5 h-3.5 text-[#166534] shrink-0" />
                <span className="max-w-[78px] sm:max-w-none truncate">{currentLangLabel}</span>
                <ChevronDown className="w-3 h-3 text-gray-400 shrink-0" />
              </button>

              {langDropdownOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-gray-100 py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-gray-400 border-b border-gray-100">
                    22 Indian Languages + EN
                  </div>
                  <div className="max-h-64 overflow-y-auto py-1">
                    {LANGUAGE_OPTIONS.map((lang) => (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => handleLanguageChange(lang.code)}
                        className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-green-50 transition-colors ${
                          currentLang === lang.code ? 'font-bold text-[#166534] bg-green-50/60' : 'text-gray-700'
                        }`}
                      >
                        <span>{lang.nativeName || lang.label}</span>
                        <span className="text-[10px] text-gray-400 uppercase">{lang.code}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Desktop User State */}
            <div className="hidden lg:flex items-center gap-3">
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl bg-green-50/80 border border-green-200/60 hover:bg-green-100/60 transition-colors"
                >
                  <div className="w-7 h-7 rounded-lg bg-[#166534] text-white flex items-center justify-center text-xs font-bold">
                    {user.role === 'farmer' ? '🌾' : '🛒'}
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-bold text-gray-900 leading-tight">
                      {user.full_name || user.name || 'User'}
                    </p>
                    <p className="text-[10px] font-semibold text-[#166534] capitalize leading-none">
                      {user.role || 'Member'}
                    </p>
                  </div>
                  <ChevronDown className="w-3 h-3 text-gray-500 ml-1" />
                </button>

                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50 animate-in fade-in duration-150">
                    <div className="px-4 py-2 border-b border-gray-100">
                      <p className="text-xs font-bold text-gray-900 truncate">
                        {user.full_name || user.name}
                      </p>
                      <p className="text-[11px] text-gray-500 truncate">{user.email || user.phone || user.mobile}</p>
                    </div>

                    <div className="py-1">
                      {user.role === 'admin' ? (
                        <Link
                          to="/admin"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-green-50 hover:text-[#166534]"
                        >
                          <ShieldCheck className="w-4 h-4 text-emerald-700" />
                          {t('nav.admin')}
                        </Link>
                      ) : (
                        <>
                          <Link
                            to={user.role === 'farmer' ? '/farmer' : '/buyer'}
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-green-50 hover:text-[#166534]"
                          >
                            <LayoutDashboard className="w-4 h-4 text-[#166534]" />
                            {user.role === 'farmer' ? t('home.farmerDashboard') : t('home.buyerDashboard')}
                          </Link>
                          <Link
                            to="/wallet"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-green-50 hover:text-[#166534]"
                          >
                            <Wallet className="w-4 h-4 text-emerald-600" />
                            {t('nav.wallet')}
                          </Link>
                          <Link
                            to={user.role === 'farmer' ? '/farmer?tab=transactions' : '/buyer?tab=purchases'}
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-green-50 hover:text-[#166534]"
                          >
                            <FileText className="w-4 h-4 text-[#166534]" />
                            {t('common.invoicesReports')}
                          </Link>
                          {user.role === 'farmer' && (
                            <Link
                              to="/store"
                              onClick={() => setUserDropdownOpen(false)}
                              className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-green-50 hover:text-[#166534]"
                            >
                              <Wrench className="w-4 h-4 text-emerald-600" />
                              {t('nav.store')}
                            </Link>
                          )}
                        </>
                      )}
                    </div>

                    <div className="border-t border-gray-100 pt-1">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="w-4 h-4" />
                        {t('nav.logout')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 text-xs font-bold text-[#166534] hover:bg-green-50 rounded-xl transition-colors"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/login?mode=register"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#166534] hover:bg-[#14532d] shadow-sm shadow-green-900/20 rounded-xl transition-all hover:scale-102"
                >
                  {t('nav.getStarted')}
                </Link>
              </div>
            )}
            </div>

            {/* Mobile menu toggle button */}
            <div className="flex lg:hidden items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-lg text-gray-600 hover:bg-gray-100"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-gray-100 bg-white px-4 pt-3 pb-5 space-y-2 animate-in slide-in-from-top-4 duration-200">
          {user ? (
            <>
              <NavLink
                to="/"
                end
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-semibold text-gray-800 hover:bg-green-50"
              >
                {t('nav.home')}
              </NavLink>
              {user.role === 'admin' ? (
                <NavLink
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm font-semibold text-gray-800 hover:bg-green-50"
                >
                  🛡️ {t('nav.admin')}
                </NavLink>
              ) : user.role === 'farmer' ? (
                <>
                  <NavLink
                    to="/farmer"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-lg text-sm font-semibold text-gray-800 hover:bg-green-50"
                  >
                    🌾 {t('nav.farmerPortal')}
                  </NavLink>
                  <NavLink
                    to="/bidding"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-lg text-sm font-semibold text-gray-800 hover:bg-green-50"
                  >
                    {t('nav.bidding')}
                  </NavLink>
                  <NavLink
                    to="/store"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-lg text-sm font-semibold text-gray-800 hover:bg-green-50"
                  >
                    {t('nav.store')}
                  </NavLink>
                  <NavLink
                    to="/insights"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-lg text-sm font-semibold text-gray-800 hover:bg-green-50"
                  >
                    {t('nav.insights')}
                  </NavLink>
                  <NavLink
                    to="/ai-assistant"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-lg text-sm font-semibold text-gray-800 hover:bg-green-50"
                  >
                    {t('nav.aiHelp')}
                  </NavLink>
                </>
              ) : (
                <>
                  <NavLink
                    to="/buyer"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-lg text-sm font-semibold text-gray-800 hover:bg-green-50"
                  >
                    🛒 {t('nav.buyerHome')}
                  </NavLink>
                  <NavLink
                    to="/market"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-lg text-sm font-semibold text-gray-800 hover:bg-green-50"
                  >
                    {t('nav.browseCrops')}
                  </NavLink>
                  <NavLink
                    to="/bidding"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-lg text-sm font-semibold text-gray-800 hover:bg-green-50"
                  >
                    {t('nav.bidding')}
                  </NavLink>
                  <NavLink
                    to="/wallet"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-lg text-sm font-semibold text-gray-800 hover:bg-green-50"
                  >
                    {t('nav.wallet')}
                  </NavLink>
                  <NavLink
                    to="/insights"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-lg text-sm font-semibold text-gray-800 hover:bg-green-50"
                  >
                    {t('nav.insights')}
                  </NavLink>
                  <NavLink
                    to="/ai-assistant"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-lg text-sm font-semibold text-gray-800 hover:bg-green-50"
                  >
                    {t('nav.aiHelp')}
                  </NavLink>
                </>
              )}

              <div className="pt-3 border-t border-gray-100 space-y-2">
                <Link
                  to={user.role === 'farmer' ? '/farmer?tab=transactions' : '/buyer?tab=purchases'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm font-semibold text-gray-800 hover:bg-green-50"
                >
                  📄 {t('common.invoicesReports')}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-left px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 rounded-lg"
                >
                  {t('nav.logout')} ({user.full_name || user.name})
                </button>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-gray-100">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="text-center py-2.5 text-xs font-bold rounded-xl border border-gray-200 text-gray-800 hover:bg-gray-50"
              >
                {t('nav.login')}
              </Link>
              <Link
                to="/login?mode=register"
                onClick={() => setMobileMenuOpen(false)}
                className="text-center py-2.5 text-xs font-bold rounded-xl bg-[#166534] text-white hover:bg-[#14532d]"
              >
                {t('nav.getStarted')}
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
