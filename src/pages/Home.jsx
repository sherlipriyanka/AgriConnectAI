import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  ArrowRight,
  TrendingUp,
  MapPin,
  Search,
  CheckCircle2,
  SlidersHorizontal,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cropsApi, getStoredUser, isAuthenticated, isListingRemoved } from '../api/client';
import { getCropImage, getCropTitle, handleCropImageError } from '../utils/cropImages';

export default function Home() {
  const { t } = useTranslation();
  const [featuredCrops, setFeaturedCrops] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const user = isAuthenticated() ? getStoredUser() : null;

  const categories = ['All', 'Cereals', 'Vegetables', 'Fruits', 'Pulses', 'Cash Crops'];

  const tickerRates = [
    { crop: 'Pusa Basmati Rice', mandi: 'Karnal, HR', price: '₹3,650', change: '+2.4%', up: true },
    { crop: 'Sharbati Wheat', mandi: 'Sehore, MP', price: '₹2,850', change: '+1.8%', up: true },
    { crop: 'Nashik Red Onion', mandi: 'Lasalgaon, MH', price: '₹2,100', change: '-1.2%', up: false },
    { crop: 'Hybrid Tomato', mandi: 'Kolar, KA', price: '₹2,400', change: '+3.1%', up: true },
    { crop: 'Kalyan Cotton', mandi: 'Rajkot, GJ', price: '₹7,150', change: '+0.9%', up: true },
    { crop: 'Yellow Soyabean', mandi: 'Indore, MP', price: '₹4,600', change: '+1.5%', up: true },
    { crop: 'Finger Millet (Ragi)', mandi: 'Mysuru, KA', price: '₹3,200', change: '+0.5%', up: true },
  ];

  useEffect(() => {
    cropsApi
      .getAll({ per_page: 8, page: 1 })
      .then((data) => {
        const list = Array.isArray(data) ? data : data.crops || [];
        setFeaturedCrops(list);
      })
      .catch(() => {
        setFeaturedCrops([
          {
            id: 'crop-101',
            crop_name: 'Pusa 1121 Organic Basmati Rice',
            category: 'Cereals',
            district: 'Ludhiana',
            state: 'Punjab',
            expected_price_per_unit: 3650,
            quantity: 100,
            quality_grade: 'Certified Organic',
          },
          {
            id: 'crop-102',
            crop_name: 'Sharbati Golden Wheat',
            category: 'Cereals',
            district: 'Ludhiana',
            state: 'Punjab',
            expected_price_per_unit: 2850,
            quantity: 250,
            quality_grade: 'Grade A Premium',
          },
          {
            id: 'crop-103',
            crop_name: 'Nashik Red Onion',
            category: 'Vegetables',
            district: 'Nashik',
            state: 'Maharashtra',
            expected_price_per_unit: 2100,
            quantity: 150,
            quality_grade: 'Export Grade',
          },
          {
            id: 'crop-105',
            crop_name: 'Kolar Polyhouse Cherry Tomatoes',
            category: 'Vegetables',
            district: 'Kolar',
            state: 'Karnataka',
            expected_price_per_unit: 2400,
            quantity: 60,
            quality_grade: 'Grade A',
          },
          {
            id: 'crop-104',
            crop_name: 'Thompson Seedless Green Grapes',
            category: 'Fruits',
            district: 'Nashik',
            state: 'Maharashtra',
            expected_price_per_unit: 4800,
            quantity: 80,
            quality_grade: 'Export Grade',
          },
          {
            id: 'crop-106',
            crop_name: 'Organic Finger Millet (Ragi)',
            category: 'Cereals',
            district: 'Kolar',
            state: 'Karnataka',
            expected_price_per_unit: 3200,
            quantity: 120,
            quality_grade: 'Certified Organic',
          },
        ]);
      })
      .finally(() => setLoading(false));
  }, []);

  const stats = [
    { label: t('home.statListings'), value: '480+ Lots' },
    { label: t('home.statBuyers'), value: '1,420+' },
    { label: t('home.statSettlement'), value: '< 2 Hours' },
    { label: t('home.statMandis'), value: '250+' },
  ];

  const filteredCrops = featuredCrops.filter((crop) => {
    if (isListingRemoved(crop.id)) return false;
    const q = search.toLowerCase();
    const title = getCropTitle(crop).toLowerCase();
    const loc = `${crop.district || ''} ${crop.state || ''}`.toLowerCase();
    const matchesSearch = title.includes(q) || loc.includes(q);

    if (selectedCategory === 'All') return matchesSearch;
    const cat = (crop.category || '').toLowerCase();
    return matchesSearch && cat.includes(selectedCategory.toLowerCase());
  });

  return (
    <div className="min-h-screen bg-[#F8FAF5] text-[#1F2937]">
      {/* ─── Live APMC Ticker Bar ────────────────────────────────────────────── */}
      <div className="bg-[#14532d] text-white text-xs border-b border-green-800/60 overflow-hidden py-2 select-none">
        <div className="max-w-7xl mx-auto px-4 flex items-center gap-4 overflow-x-auto no-scrollbar">
          <span className="shrink-0 px-2 py-0.5 rounded bg-amber-500 text-gray-950 font-extrabold text-[10px] uppercase tracking-wider flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-950 animate-pulse" />
            {t('home.liveMandi')}
          </span>
          <div className="flex items-center gap-6 text-[11px] whitespace-nowrap">
            {tickerRates.map((t) => (
              <div key={t.crop} className="inline-flex items-center gap-1.5 text-emerald-100">
                <span className="font-semibold text-white">{t.crop}</span>
                <span className="text-gray-400 font-mono text-[10px]">({t.mandi})</span>
                <span className="font-bold text-white">{t.price}</span>
                <span className={t.up ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                  {t.up ? '▲' : '▼'} {t.change}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ─── Modern SaaS Hero Section ────────────────────────────────────────── */}
      <section className="bg-gradient-to-b from-[#14532d] via-[#166534] to-[#15803d] text-white pt-10 pb-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto text-center space-y-4">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-tight">
            {t('home.heroTitle')}
          </h1>

          <p className="text-sm sm:text-base text-emerald-100 max-w-2xl mx-auto font-normal leading-relaxed">
            {t('home.heroSubtitle')}
          </p>

          {/* Quick Search & Filter in Hero */}
          <div className="max-w-2xl mx-auto pt-3">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                placeholder={t('home.searchPlaceholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-24 py-3 rounded-xl bg-white text-gray-900 text-xs shadow-lg placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
              <Link
                to={user ? '/market' : '/login'}
                className="absolute right-2 top-2 px-3.5 py-1.5 bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold rounded-lg transition-colors"
              >
                {user ? t('nav.marketplace') : t('nav.login')}
              </Link>
            </div>

            {/* Category Pills */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    selectedCategory === cat
                      ? 'bg-white text-[#166534] shadow-xs'
                      : 'bg-white/10 text-emerald-100 hover:bg-white/20'
                  }`}
                >
                  {t(`home.categories.${cat}`, { defaultValue: cat })}
                </button>
              ))}
            </div>
          </div>

          {!user ? (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
              <Link
                to="/login?mode=register"
                className="px-6 py-3 rounded-xl bg-white text-[#166534] hover:bg-emerald-50 font-bold text-xs shadow-md flex items-center gap-2 transition-transform hover:scale-102"
              >
                <span>{t('home.getStartedFree')}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="px-6 py-3 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-xs border border-white/30 transition-colors"
              >
                <span>{t('home.loginPortal')}</span>
              </Link>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
              <Link
                to={user.role === 'farmer' ? '/farmer' : '/buyer'}
                className="px-6 py-3 rounded-xl bg-white text-[#166534] hover:bg-emerald-50 font-bold text-xs shadow-md flex items-center gap-2 transition-transform hover:scale-102"
              >
                <span>{user.role === 'farmer' ? t('home.farmerDashboard') : t('home.buyerDashboard')}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to={user.role === 'farmer' ? '/store' : '/bidding'}
                className="px-5 py-3 rounded-xl bg-white/20 hover:bg-white/30 text-white font-semibold text-xs border border-white/30 transition-colors"
              >
                <span>{user.role === 'farmer' ? t('home.equipmentInputs') : t('home.liveBiddingFloor')}</span>
              </Link>
              <Link
                to="/insights"
                className="px-4 py-3 rounded-xl text-emerald-200 hover:text-white font-semibold text-xs flex items-center gap-1.5"
              >
                <TrendingUp className="w-4 h-4 text-[#EAB308]" />
                <span>{t('home.mandiRates')}</span>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* ─── Operational Metrics Bar ────────────────────────────────────────── */}
      <section className="bg-white border-b border-gray-100 py-5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center divide-x divide-gray-100">
            {stats.map((s) => (
              <div key={s.label} className="px-2">
                <p className="text-xl font-extrabold text-[#166534]">{s.value}</p>
                <p className="text-xs font-medium text-gray-500 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Available Harvests Today ────────────────────────────────────────── */}
      <section className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
              <Sprout className="w-6 h-6 text-[#166534]" />
              {t('home.availableHarvests')}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {t('home.availableSubtitle')}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/market"
              className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 flex items-center gap-1.5 transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-gray-500" />
              <span>{t('home.filterSort')}</span>
            </Link>
            <Link
              to="/bidding"
              className="px-3 py-1.5 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold transition-colors"
            >
              {t('home.liveOrderBook')}
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-white rounded-2xl p-4 border border-gray-100 animate-pulse space-y-3">
                <div className="h-44 bg-gray-100 rounded-xl" />
                <div className="h-4 bg-gray-100 rounded w-3/4" />
                <div className="h-3 bg-gray-100 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : filteredCrops.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 text-xs text-gray-500">
            {t('home.noCropsFound')} &ldquo;{search}&rdquo;.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredCrops.map((crop) => {
              const title = getCropTitle(crop);
              const imgUrl = getCropImage(crop);
              const price = crop.expected_price_per_unit || crop.price || crop.basePrice || 0;
              const isSold = crop.status === 'sold';

              return (
                <div
                  key={crop.id}
                  className="bg-white rounded-2xl overflow-hidden border border-gray-200/80 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
                >
                  <div className="relative h-44 bg-gray-100 overflow-hidden">
                    <img
                      src={imgUrl}
                      alt={title}
                      onError={(e) => handleCropImageError(e, crop)}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-white/95 text-[10px] font-bold text-[#166534] shadow-xs">
                      {crop.quality_grade || crop.quality || 'Grade A'}
                    </span>
                    <span
                      className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        isSold ? 'bg-rose-600 text-white' : 'bg-[#166534] text-white'
                      }`}
                    >
                      {isSold ? 'SOLD' : 'LIVE'}
                    </span>
                  </div>

                  <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-sm text-gray-900 line-clamp-1">{title}</h3>
                      <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-[#166534] shrink-0" />
                        {crop.district || 'Ludhiana'}, {crop.state || 'Punjab'}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-gray-100 flex items-baseline justify-between">
                      <div>
                        <span className="text-[10px] text-gray-400 uppercase font-semibold">{t('home.reservePrice')}</span>
                        <p className="text-base font-extrabold text-[#166534]">
                          ₹{Number(price).toLocaleString('en-IN')}{' '}
                          <span className="text-xs font-normal text-gray-500">/ qtl</span>
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-gray-700 bg-gray-100 px-2 py-0.5 rounded">
                        {crop.quantity} qtl
                      </span>
                    </div>

                    <Link
                      to={user ? `/market?crop=${crop.id}` : '/login'}
                      className="w-full py-2.5 rounded-xl bg-green-50 hover:bg-[#166534] hover:text-white text-[#166534] text-xs font-bold text-center block transition-colors"
                    >
                      {user ? t('home.viewAndBid') : t('home.signInToBid')}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="text-center pt-2">
          <Link
            to={user ? '/market' : '/login'}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#166534] hover:underline"
          >
            <span>{user ? t('home.browseAll') : t('home.signInExplore')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* ─── Commercial Features Grid (Clean SaaS Portal) ──────────────────────── */}
      <section className="bg-white py-12 border-t border-gray-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid md:grid-cols-3 gap-6">
            <div className="p-5 rounded-2xl bg-gray-50 border border-gray-200/70 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-[#166534] flex items-center justify-center font-bold">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-sm text-gray-900">{t('home.feat1Title')}</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                {t('home.feat1Desc')}
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-gray-50 border border-gray-200/70 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-[#166534] flex items-center justify-center font-bold">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-sm text-gray-900">{t('home.feat2Title')}</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                {t('home.feat2Desc')}
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-gray-50 border border-gray-200/70 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-[#166534] flex items-center justify-center font-bold">
                <FileText className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-sm text-gray-900">{t('home.feat3Title')}</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                {t('home.feat3Desc')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Clean Commercial Footer ────────────────────────────────────────── */}
      <footer className="bg-[#14532d] text-white py-8 border-t border-green-800 text-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Sprout className="w-5 h-5 text-[#22C55E]" />
            <span className="font-bold">{t('appTitle')}</span>
            <span className="text-emerald-300">· {t('home.footerTagline')}</span>
          </div>
          <div className="flex gap-4 text-emerald-200">
            <Link to="/market" className="hover:underline">{t('nav.marketplace')}</Link>
            <Link to="/bidding" className="hover:underline">{t('nav.bidding')}</Link>
            <Link to="/insights" className="hover:underline">{t('home.mandiRates')}</Link>
            <Link to="/ai-assistant" className="hover:underline">{t('nav.aiHelp')}</Link>
          </div>
          <p className="text-emerald-300/80">© {new Date().getFullYear()} {t('appTitle')}.</p>
        </div>
      </footer>
    </div>
  );
}

