import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  Sprout,
  PlusCircle,
  Gavel,
  Award,
  Sparkles,
  TrendingUp,
  User,
  CheckCircle2,
  ShieldCheck,
  FileText,
  Printer,
  AlertCircle,
  Home as HomeIcon,
  Wrench,
  ArrowLeft,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  cropsApi,
  bidsApi,
  rewardsApi,
  transactionsApi,
  getStoredUser,
  getStoredToken,
  isAuthenticated,
  clearSession,
} from '../api/client';
import { getCropImage, getCropTitle, handleCropImageError } from '../utils/cropImages';
import InvoiceModal from '../components/InvoiceModal';
import TransactionReportModal from '../components/TransactionReportModal';

export default function FarmerDashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = getStoredUser();

  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || 'overview');

  // Data states
  const [myCrops, setMyCrops] = useState([]);
  const [incomingBids, setIncomingBids] = useState([]);
  const [rewards, setRewards] = useState({ total_points: 240, tier: 'Silver', next_tier: 'Gold', points_needed: 260 });
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState('');

  // Mystery Challenge: Automated Invoice and Transaction Report
  const [selectedInvoiceTx, setSelectedInvoiceTx] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);

  // Add Crop Form state
  const [form, setForm] = useState({
    crop_name: 'Pusa 1121 Organic Basmati Rice',
    variety: 'Export Grade 1',
    category: 'Cereals',
    quantity: '',
    unit: 'quintal',
    quality_grade: 'Certified Organic',
    expected_price_per_unit: '',
    harvest_date: '',
    description: '',
    district: user?.district || 'Ludhiana',
    state: user?.state || 'Punjab',
    image: '/crops/rice.jpg',
  });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formSuccess, setFormSuccess] = useState(false);
  const [formError, setFormError] = useState('');

  // Sync tab with URL
  const switchTab = (tabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId });
  };

  useEffect(() => {
    const qTab = searchParams.get('tab');
    if (qTab === 'crops') setActiveTab('my-crops');
    else if (qTab === 'bids') setActiveTab('bids-received');
    else if (qTab) setActiveTab(qTab);
  }, [searchParams]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [cropsRes, bidsRes, rewardsRes, txnsRes] = await Promise.allSettled([
        cropsApi.getMyListings(),
        bidsApi.getIncoming(),
        rewardsApi.get(),
        transactionsApi.getAll(),
      ]);

      if (cropsRes.status === 'fulfilled') {
        const cropsList = Array.isArray(cropsRes.value) ? cropsRes.value : cropsRes.value?.crops || [];
        setMyCrops(cropsList);
      }
      if (bidsRes.status === 'fulfilled') {
        const bidsList = Array.isArray(bidsRes.value)
          ? bidsRes.value
          : bidsRes.value?.incoming_bids || bidsRes.value?.bids || [];
        setIncomingBids(bidsList);
      }
      if (rewardsRes.status === 'fulfilled' && rewardsRes.value) {
        setRewards(rewardsRes.value);
      }
      if (txnsRes.status === 'fulfilled') {
        const txList = Array.isArray(txnsRes.value) ? txnsRes.value : txnsRes.value?.transactions || [];
        setTransactions(txList);
      }
    } catch {
      // Ignore background errors
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated()) {
      clearSession();
      window.dispatchEvent(new Event('agri-auth-change'));
      navigate('/login?role=farmer');
      return;
    }
    loadDashboardData();
  }, []);

  const handleLogout = () => {
    clearSession();
    window.dispatchEvent(new Event('agri-auth-change'));
    navigate('/login');
  };

  const handleAcceptBid = async (bidId) => {
    setActionMsg('');
    try {
      const res = await bidsApi.accept(bidId);
      setActionMsg(t('farmer.offerAcceptedMsg'));
      await loadDashboardData();
      if (res?.transaction) {
        setSelectedInvoiceTx(res.transaction);
      }
      switchTab('transactions');
    } catch (err) {
      setActionMsg(`❌ ${err.message || 'Could not accept bid'}`);
    }
  };

  const handleRejectBid = async (bidId) => {
    setActionMsg('');
    try {
      await bidsApi.reject(bidId, 'Offer price below farmer reserve benchmark.');
      setActionMsg(t('farmer.offerRejectedMsg'));
      loadDashboardData();
    } catch (err) {
      setActionMsg(`❌ ${err.message || 'Could not reject bid'}`);
    }
  };

  const handleAddCropSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess(false);

    if (!getStoredToken()) {
      clearSession();
      window.dispatchEvent(new Event('agri-auth-change'));
      navigate('/login?role=farmer');
      return;
    }

    if (!form.crop_name || !form.quantity || !form.expected_price_per_unit) {
      setFormError('Please fill in crop name, quantity, and expected price.');
      return;
    }

    setFormSubmitting(true);
    try {
      await cropsApi.create({
        ...form,
        quantity: Number(form.quantity),
        expected_price_per_unit: Number(form.expected_price_per_unit),
      });
      setFormSuccess(true);
      setForm({
        ...form,
        quantity: '',
        expected_price_per_unit: '',
        harvest_date: '',
        description: '',
      });
      loadDashboardData();
      setTimeout(() => switchTab('my-crops'), 1200);
    } catch (err) {
      if (err.status === 401) {
        setFormError('Your session expired. Please log in again to publish crop listings.');
        setTimeout(() => navigate('/login?role=farmer'), 1200);
      } else {
        setFormError(err.message || 'Could not create crop listing.');
      }
    } finally {
      setFormSubmitting(false);
    }
  };

  const pendingCount = incomingBids.filter((b) => b.status === 'pending').length;

  const quickCropPresets = [
    { label: 'Wheat', emoji: '🌾', name: 'Sharbati Golden Wheat', category: 'Cereals', img: '/crops/wheat.jpg' },
    { label: 'Rice', emoji: '🍚', name: 'Pusa 1121 Organic Basmati Rice', category: 'Cereals', img: '/crops/rice.jpg' },
    { label: 'Onion', emoji: '🧅', name: 'Nashik Red Onion', category: 'Vegetables', img: '/crops/onion.jpg' },
    { label: 'Tomato', emoji: '🍅', name: 'Kolar Polyhouse Cherry Tomatoes', category: 'Vegetables', img: '/crops/tomato.jpg' },
    { label: 'Potato', emoji: '🥔', name: 'Kufri Pukhraj Seed Potatoes', category: 'Vegetables', img: '/crops/potato.jpg' },
    { label: 'Maize', emoji: '🌽', name: 'Yellow Dent Feed Maize', category: 'Cereals', img: '/crops/maize.jpg' },
    { label: 'Cotton', emoji: '🌿', name: 'Bt Cotton Medium Staple', category: 'Commercial', img: '/crops/cotton.jpg' },
    { label: 'Grapes', emoji: '🍇', name: 'Thompson Seedless Green Grapes', category: 'Fruits', img: '/crops/grapes.jpg' },
  ];

  const topTabs = [
    { id: 'overview', label: t('farmer.tabHome'), icon: <HomeIcon className="w-4 h-4" /> },
    { id: 'add-crop', label: t('farmer.tabSell'), icon: <PlusCircle className="w-4 h-4" /> },
    { id: 'my-crops', label: t('farmer.tabMyCrops'), icon: <Sprout className="w-4 h-4" />, count: myCrops.length },
    { id: 'bids-received', label: t('farmer.tabOffers'), icon: <Gavel className="w-4 h-4" />, count: pendingCount || incomingBids.length, highlight: pendingCount > 0 },
    { id: 'transactions', label: t('farmer.tabSales'), icon: <FileText className="w-4 h-4" />, count: transactions.length },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAF5] py-6 px-4 sm:px-6 lg:px-8">
      <div className={`max-w-5xl mx-auto space-y-6 ${loading ? 'opacity-90' : ''}`}>
        {/* ─── Clean Farmer Navigation Bar ────────────────────────────────────── */}
        <div className="bg-white rounded-2xl p-2.5 border border-gray-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {topTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchTab(tab.id)}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
                  activeTab === tab.id
                    ? 'bg-[#166534] text-white shadow-sm'
                    : tab.highlight
                    ? 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
                    : 'text-gray-700 hover:bg-green-50 hover:text-[#166534]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.count !== undefined && tab.count > 0 && (
                  <span
                    className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full ${
                      activeTab === tab.id
                        ? 'bg-white/20 text-white'
                        : tab.highlight
                        ? 'bg-amber-500 text-white'
                        : 'bg-green-100 text-[#166534]'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {activeTab !== 'overview' && (
              <button
                type="button"
                onClick={() => switchTab('overview')}
                className="px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t('farmer.tabHome')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => switchTab('profile')}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors ${
                activeTab === 'profile'
                  ? 'bg-[#166534] text-white border-[#166534]'
                  : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-green-50'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('farmer.myProfile')}</span>
            </button>
          </div>
        </div>

        {/* Top Notification / Action Bar */}
        {actionMsg && (
          <div
            className={`p-4 rounded-2xl border text-sm font-bold flex items-center justify-between animate-in fade-in ${
              actionMsg.startsWith('❌')
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-emerald-50 border-emerald-200 text-[#166534]'
            }`}
          >
            <span>{actionMsg}</span>
            <button type="button" onClick={() => setActionMsg('')} className="text-gray-400 hover:text-gray-600 px-2">
              ✕
            </button>
          </div>
        )}

        {/* ─── TAB 1: FARMER HOME (SIMPLE & EASY TO USE) ─────────────────────── */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Simple Greeting Card */}
            <div className="bg-gradient-to-r from-[#14532d] via-[#166534] to-[#15803d] rounded-3xl p-6 sm:p-8 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-md">
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-emerald-200 uppercase tracking-wider">
                  📍 {user?.district || 'Ludhiana'}, {user?.state || 'Punjab'}
                </p>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {t('farmer.greeting')}, {user?.full_name || user?.name || t('common.farmer')} 🌾
                </h1>
                <p className="text-sm text-emerald-100/95 max-w-lg">
                  {t('farmer.greetingSub')}
                </p>
              </div>

              <button
                type="button"
                onClick={() => switchTab('add-crop')}
                className="px-6 py-4 rounded-2xl bg-white text-[#166534] hover:bg-emerald-50 font-extrabold text-sm shadow-md flex items-center justify-center gap-2 shrink-0 transition-transform hover:scale-102"
              >
                <PlusCircle className="w-5 h-5" />
                <span>{t('farmer.sellCropBtn')}</span>
              </button>
            </div>

            {pendingCount > 0 && (
              <div className="p-5 rounded-3xl bg-amber-50 border-2 border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                    <Gavel className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-base font-extrabold text-amber-950">
                      {pendingCount} {t('farmer.newOfferTitle')}
                    </p>
                    <p className="text-xs sm:text-sm text-amber-800">
                      {t('farmer.newOfferSub')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => switchTab('bids-received')}
                  className="px-5 py-3 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-sm font-bold shrink-0 shadow-sm"
                >
                  {t('farmer.seeOffersAccept')}
                </button>
              </div>
            )}

            {/* 4 Big Easy Action Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <button
                type="button"
                onClick={() => switchTab('add-crop')}
                className="text-left bg-white rounded-3xl p-5 border-2 border-green-200 hover:border-[#166534] shadow-xs transition-all space-y-2"
              >
                <div className="w-11 h-11 rounded-2xl bg-green-100 text-[#166534] flex items-center justify-center">
                  <PlusCircle className="w-6 h-6" />
                </div>
                <h3 className="text-base font-extrabold text-gray-900">{t('farmer.cardSellTitle')}</h3>
                <p className="text-xs text-gray-500">{t('farmer.cardSellDesc')}</p>
              </button>

              <button
                type="button"
                onClick={() => switchTab('bids-received')}
                className="text-left bg-white rounded-3xl p-5 border border-gray-200 hover:border-amber-400 shadow-xs transition-all space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                    <Gavel className="w-6 h-6" />
                  </div>
                  <span className="text-2xl font-extrabold text-[#166534]">{incomingBids.length}</span>
                </div>
                <h3 className="text-base font-extrabold text-gray-900">{t('farmer.cardOffersTitle')}</h3>
                <p className="text-xs text-amber-700 font-semibold">
                  {pendingCount > 0 ? `${pendingCount} ${t('farmer.cardOffersWaiting')}` : t('farmer.cardOffersCheck')}
                </p>
              </button>

              <button
                type="button"
                onClick={() => switchTab('my-crops')}
                className="text-left bg-white rounded-3xl p-5 border border-gray-200 hover:border-[#166534] shadow-xs transition-all space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-[#166534] flex items-center justify-center">
                    <Sprout className="w-6 h-6" />
                  </div>
                  <span className="text-2xl font-extrabold text-gray-900">{myCrops.length}</span>
                </div>
                <h3 className="text-base font-extrabold text-gray-900">{t('farmer.cardCropsTitle')}</h3>
                <p className="text-xs text-gray-500">
                  {myCrops.filter((c) => c.status !== 'sold').length} {t('farmer.cardCropsActive')}
                </p>
              </button>

              <button
                type="button"
                onClick={() => switchTab('transactions')}
                className="text-left bg-white rounded-3xl p-5 border border-gray-200 hover:border-[#166534] shadow-xs transition-all space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-2xl bg-green-100 text-[#166534] flex items-center justify-center">
                    <FileText className="w-6 h-6" />
                  </div>
                  <span className="text-2xl font-extrabold text-gray-900">{transactions.length}</span>
                </div>
                <h3 className="text-base font-extrabold text-gray-900">{t('farmer.cardSalesTitle')}</h3>
                <p className="text-xs text-[#166534] font-semibold">{t('farmer.cardSalesDesc')}</p>
              </button>
            </div>

            {/* Helpful Tools Strip (Live Bidding, Mandi Prices, AI Voice Help, Farm Store, Rewards) */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <Link
                to="/bidding"
                className="bg-white rounded-2xl p-4 border border-amber-200 hover:border-amber-400 flex items-center gap-3 transition-colors"
              >
                <Gavel className="w-5 h-5 text-amber-500 shrink-0" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-gray-900">{t('nav.bidding')}</p>
                  <p className="text-[11px] text-amber-700 font-semibold">{t('farmer.toolBiddingSub')}</p>
                </div>
              </Link>

              <Link
                to="/insights"
                className="bg-white rounded-2xl p-4 border border-gray-200/80 hover:border-[#166534] flex items-center gap-3 transition-colors"
              >
                <TrendingUp className="w-5 h-5 text-[#166534] shrink-0" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-gray-900">{t('nav.insights')}</p>
                  <p className="text-[11px] text-gray-500">{t('farmer.toolMandiSub')}</p>
                </div>
              </Link>

              <Link
                to="/ai-assistant"
                className="bg-white rounded-2xl p-4 border border-gray-200/80 hover:border-[#166534] flex items-center gap-3 transition-colors"
              >
                <Sparkles className="w-5 h-5 text-[#22C55E] shrink-0" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-gray-900">{t('farmer.toolAiTitle')}</p>
                  <p className="text-[11px] text-gray-500">{t('farmer.toolAiSub')}</p>
                </div>
              </Link>

              <Link
                to="/store"
                className="bg-white rounded-2xl p-4 border border-gray-200/80 hover:border-[#166534] flex items-center gap-3 transition-colors"
              >
                <Wrench className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-gray-900">{t('nav.store')}</p>
                  <p className="text-[11px] text-gray-500">{t('farmer.toolStoreSub')}</p>
                </div>
              </Link>

              <button
                type="button"
                onClick={() => switchTab('rewards')}
                className="text-left bg-white rounded-2xl p-4 border border-gray-200/80 hover:border-amber-400 flex items-center gap-3 transition-colors"
              >
                <Award className="w-5 h-5 text-amber-500 shrink-0" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-gray-900">{t('farmer.toolRewardsTitle')}</p>
                  <p className="text-[11px] text-amber-700 font-bold">⭐ {rewards.total_points || 240} {t('farmer.points')}</p>
                </div>
              </button>
            </div>

            {/* Quick Sections: Incoming Bids & Active Listings */}
            <div className="grid lg:grid-cols-2 gap-8">
              {/* Incoming Bids Snapshot */}
              <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-base text-gray-900 flex items-center gap-2">
                    <Gavel className="w-5 h-5 text-amber-500" />
                    {t('farmer.incomingBidsTitle')}
                  </h3>
                  <button
                    type="button"
                    onClick={() => switchTab('bids-received')}
                    className="text-xs font-bold text-[#166534] hover:underline"
                  >
                    {t('common.viewAll')} ({incomingBids.length})
                  </button>
                </div>

                {incomingBids.length === 0 ? (
                  <div className="text-center py-8 text-gray-400 text-xs">
                    <Gavel className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    {t('farmer.noBidsYet')}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {incomingBids.slice(0, 3).map((bid) => (
                      <div
                        key={bid.id}
                        className="p-3.5 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-gray-900">
                            {bid.buyer?.business_name || bid.buyer?.full_name || bid.buyerName || t('common.buyer')}
                          </p>
                          <p className="text-gray-500 text-[11px]">
                            {t('farmer.offered')}: <strong className="text-[#166534] font-extrabold">₹{(bid.bid_price_per_unit || bid.price_per_unit || bid.price || 0).toLocaleString('en-IN')}/{t('common.qtl')}</strong> · {bid.quantity || bid.quantity_requested || 50} {t('common.qtl')}
                          </p>
                        </div>
                        {bid.status === 'accepted' || bid.status === 'rejected' ? (
                          <span
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase ${
                              bid.status === 'accepted' ? 'bg-green-100 text-[#166534]' : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {t(`common.${bid.status}`, { defaultValue: bid.status })}
                          </span>
                        ) : (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleAcceptBid(bid.id)}
                              className="px-3 py-1.5 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white font-bold"
                            >
                              {t('common.accept')}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRejectBid(bid.id)}
                              className="px-2 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-100"
                            >
                              {t('common.reject')}
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* My Active Harvests */}
              <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-base text-gray-900 flex items-center gap-2">
                    <Sprout className="w-5 h-5 text-[#166534]" />
                    {t('farmer.myActiveHarvests')}
                  </h3>
                  <button
                    type="button"
                    onClick={() => switchTab('my-crops')}
                    className="text-xs font-bold text-[#166534] hover:underline"
                  >
                    {t('common.viewAll')} ({myCrops.length})
                  </button>
                </div>

                {myCrops.length === 0 ? (
                  <div className="text-center py-8 text-gray-400 text-xs">
                    <Sprout className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    {t('farmer.noCropsYet')}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {myCrops.slice(0, 3).map((crop) => (
                      <div
                        key={crop.id}
                        className="p-3.5 rounded-2xl bg-gray-50 border border-gray-100 flex items-center gap-3.5 text-xs"
                      >
                        <img
                          src={getCropImage(crop)}
                          alt={getCropTitle(crop)}
                          onError={(e) => handleCropImageError(e, crop)}
                          className="w-12 h-12 rounded-xl object-cover shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-gray-900 truncate">{getCropTitle(crop)}</h4>
                          <p className="text-gray-500 text-[11px]">
                            {crop.quantity} {t('common.quintals')} {t('farmer.available')} · {t('farmer.expected')}: ₹{crop.expected_price_per_unit || crop.price || crop.basePrice}/{t('common.qtl')}
                          </p>
                        </div>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-green-100 text-[#166534]">
                          {crop.status === 'sold' ? t('common.sold') : t('common.live')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ─── TAB 2: MY CROPS ──────────────────────────────────────────────── */}
        {activeTab === 'my-crops' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-extrabold text-gray-900">{t('farmer.myListingsTitle')}</h2>
                <p className="text-xs text-gray-500">{t('farmer.myListingsSub')}</p>
              </div>
              <button
                type="button"
                onClick={() => switchTab('add-crop')}
                className="px-4 py-2 rounded-xl bg-[#166534] text-white text-xs font-bold flex items-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4" />
                <span>{t('farmer.addCrop')}</span>
              </button>
            </div>

            {myCrops.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 space-y-4">
                <Sprout className="w-12 h-12 text-[#166534] mx-auto opacity-40" />
                <h3 className="font-bold text-gray-900">{t('farmer.noListingsFound')}</h3>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  {t('farmer.noListingsHint')}
                </p>
                <button
                  type="button"
                  onClick={() => switchTab('add-crop')}
                  className="px-5 py-2.5 rounded-xl bg-[#166534] text-white text-xs font-bold"
                >
                  {t('farmer.listCropNow')}
                </button>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {myCrops.map((crop) => {
                  const title = getCropTitle(crop);
                  const imgUrl = getCropImage(crop);
                  const price = crop.expected_price_per_unit || crop.price || crop.basePrice || 0;
                  const bids = Array.isArray(crop.bids) ? crop.bids : [];
                  const matchingBids = incomingBids.filter((b) => String(b.crop_id) === String(crop.id));
                  const totalBids = matchingBids.length || crop.bid_count || bids.length;
                  const pendingBids = matchingBids.filter((b) => b.status === 'pending').length;

                  return (
                    <div
                      key={crop.id}
                      className="bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-xs flex flex-col justify-between"
                    >
                      <div className="relative h-44 bg-gray-100">
                        <img
                          src={imgUrl}
                          alt={title}
                          onError={(e) => handleCropImageError(e, crop)}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-white/90 text-[10px] font-bold text-[#166534]">
                          {crop.quality_grade || crop.quality || 'Grade A'}
                        </span>
                        <span className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-[#166534] text-white text-[10px] font-bold">
                          {crop.status?.toUpperCase() || 'LIVE'}
                        </span>
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                        <div>
                          <h4 className="font-bold text-sm text-gray-900">{title}</h4>
                          <p className="text-xs text-gray-500 mt-1">
                            📍 {crop.district || user?.district || 'Ludhiana'}, {crop.state || user?.state || 'Punjab'}
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {t('farmer.available')}: <strong>{crop.quantity} {t('common.quintals')}</strong>
                          </p>
                        </div>

                        <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                          <div>
                            <span className="text-[10px] text-gray-400 uppercase font-semibold">{t('farmer.askingPrice')}</span>
                            <p className="text-base font-extrabold text-[#166534]">₹{Number(price).toLocaleString('en-IN')}/{t('common.qtl')}</p>
                          </div>
                          <span className="text-xs font-semibold px-2 py-1 rounded-md bg-amber-50 text-amber-700">
                            {totalBids} {totalBids === 1 ? t('farmer.offerSingular') : t('farmer.offerPlural')}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => switchTab('bids-received')}
                          className={`w-full py-2.5 rounded-xl text-xs font-bold text-center transition-colors ${
                            pendingBids > 0
                              ? 'bg-[#166534] hover:bg-[#14532d] text-white shadow-xs'
                              : 'bg-green-50 hover:bg-green-100 text-[#166534]'
                          }`}
                        >
                          {pendingBids > 0 ? `${t('farmer.reviewAcceptOffer')} (${pendingBids})` : `${t('farmer.viewOffers')} (${totalBids})`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ─── TAB 3: SELL A CROP FORM (EASY FARMER FLOW) ──────────────────── */}
        {activeTab === 'add-crop' && (
          <div className="max-w-2xl mx-auto space-y-5">
            <div>
              <h2 className="text-2xl font-extrabold text-gray-900">{t('farmer.sellFormTitle')}</h2>
              <p className="text-sm text-gray-500">
                {t('farmer.sellFormSub')}
              </p>
            </div>

            {formError && (
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm font-bold text-red-700 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {formSuccess && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm font-bold text-[#166534] flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#22C55E]" />
                <span>{t('farmer.cropListedSuccess')}</span>
              </div>
            )}

            <form
              onSubmit={handleAddCropSubmit}
              className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-sm space-y-6"
            >
              {/* Quick-tap Crop Chips */}
              <div className="space-y-2.5">
                <label className="block text-sm font-extrabold text-gray-800">
                  {t('farmer.stepPickCrop')}
                </label>
                <div className="flex flex-wrap gap-2">
                  {quickCropPresets.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          crop_name: preset.name,
                          category: preset.category,
                          image: preset.img,
                        })
                      }
                      className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all flex items-center gap-1.5 ${
                        form.crop_name === preset.name
                          ? 'bg-[#166534] text-white border-[#166534] shadow-xs'
                          : 'bg-gray-50 text-gray-800 border-gray-200 hover:bg-green-50'
                      }`}
                    >
                      <span>{preset.emoji}</span>
                      <span>{preset.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">{t('farmer.cropName')}</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Wheat, Basmati Rice, Onion..."
                    value={form.crop_name}
                    onChange={(e) => setForm({ ...form, crop_name: e.target.value, image: getCropImage(e.target.value) })}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#166534]"
                  />
                </div>

                <div className="flex items-center gap-3 p-3 rounded-2xl bg-gray-50 border border-gray-100">
                  <img
                    src={getCropImage(form)}
                    alt={form.crop_name || 'Crop Preview'}
                    onError={(e) => handleCropImageError(e, form)}
                    className="w-16 h-14 rounded-xl object-cover border border-gray-200 shrink-0"
                  />
                  <div className="text-xs">
                    <p className="font-bold text-gray-800">{form.category || t('common.crop')}</p>
                    <p className="text-gray-500 text-[11px]">{t('farmer.autoMatchedPhoto')}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">{t('farmer.howMuch')}</label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="e.g. 50"
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#166534]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">{t('farmer.yourPrice')}</label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="e.g. 2800"
                    value={form.expected_price_per_unit}
                    onChange={(e) => setForm({ ...form, expected_price_per_unit: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#166534]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">{t('farmer.quality')}</label>
                  <select
                    value={form.quality_grade}
                    onChange={(e) => setForm({ ...form, quality_grade: e.target.value })}
                    className="w-full px-3 py-3 rounded-xl border border-gray-200 text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-[#166534]"
                  >
                    <option value="Grade A Premium">{t('farmer.gradeAPremium')}</option>
                    <option value="Certified Organic">{t('farmer.certifiedOrganic')}</option>
                    <option value="Export Grade">{t('farmer.exportGrade')}</option>
                    <option value="Standard Grade B">{t('farmer.standardGrade')}</option>
                  </select>
                </div>
              </div>

              {Number(form.quantity) > 0 && Number(form.expected_price_per_unit) > 0 && (
                <div className="p-3.5 rounded-2xl bg-green-50 border border-green-200 flex items-center justify-between text-sm">
                  <span className="font-semibold text-gray-700">{t('farmer.estEarnings')}</span>
                  <span className="font-extrabold text-[#166534] text-base">
                    ₹{(Number(form.quantity) * Number(form.expected_price_per_unit)).toLocaleString('en-IN')}
                  </span>
                </div>
              )}

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">{t('farmer.harvestDate')}</label>
                  <input
                    type="date"
                    value={form.harvest_date}
                    onChange={(e) => setForm({ ...form, harvest_date: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#166534]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">{t('common.state')}</label>
                  <input
                    type="text"
                    required
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#166534]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">{t('farmer.districtVillage')}</label>
                  <input
                    type="text"
                    required
                    value={form.district}
                    onChange={(e) => setForm({ ...form, district: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#166534]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">{t('farmer.shortNote')}</label>
                <input
                  type="text"
                  placeholder="e.g. Clean, sun-dried grain packed in 50kg bags"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#166534]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => switchTab('overview')}
                  className="px-5 py-3 rounded-xl border border-gray-200 text-gray-700 text-xs sm:text-sm font-bold hover:bg-gray-50"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="px-7 py-3 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs sm:text-sm font-extrabold shadow-sm transition-all disabled:opacity-60"
                >
                  {formSubmitting ? t('farmer.posting') : t('farmer.publishCrop')}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ─── TAB 4: BIDS RECEIVED (COMPETITIVE BIDDING) ────────────────────── */}
        {activeTab === 'bids-received' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-extrabold text-gray-900">{t('farmer.buyerOffersTitle')}</h2>
              <p className="text-sm text-gray-500">
                {t('farmer.buyerOffersSub')}
              </p>
            </div>

            {incomingBids.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 space-y-3">
                <Gavel className="w-10 h-10 text-amber-500 mx-auto opacity-50" />
                <h3 className="font-bold text-gray-900">{t('farmer.noBuyerOffers')}</h3>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  {t('farmer.noBuyerOffersHint')}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {incomingBids.map((bid) => {
                  const buyerName = bid.buyer?.business_name || bid.buyer?.full_name || bid.buyerName || t('common.buyer');
                  const isAccepted = bid.status === 'accepted';
                  const isRejected = bid.status === 'rejected';

                  return (
                    <div
                      key={bid.id}
                      className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6"
                    >
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                              isAccepted
                                ? 'bg-green-100 text-[#166534]'
                                : isRejected
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {t(`common.${bid.status || 'pending'}`, { defaultValue: bid.status || 'Pending' })}
                          </span>
                          <span className="text-xs text-gray-400">· {bid.created_at || 'Just now'}</span>
                        </div>

                        <h4 className="text-base font-extrabold text-gray-900">{buyerName}</h4>
                        <p className="text-xs text-gray-600">
                          {t('common.crop')}:{' '}
                          <strong className="text-gray-900">
                            {bid.crop?.crop_name || bid.cropName || 'Farm Crop'}
                          </strong>
                        </p>
                        <p className="text-xs text-gray-500">
                          {t('farmer.qtyRequested')}: <strong>{bid.quantity || bid.quantity_requested || 50} {t('common.quintals')}</strong>
                        </p>
                        {(bid.delivery_requirements || bid.delivery_notes) && (
                          <p className="text-xs text-gray-500 italic">"{bid.delivery_requirements || bid.delivery_notes}"</p>
                        )}
                      </div>

                      <div className="flex md:flex-col items-baseline md:items-end justify-between md:justify-center border-t md:border-t-0 pt-4 md:pt-0 border-gray-100">
                        <span className="text-xs text-gray-500">{t('farmer.offeredPrice')}</span>
                        <p className="text-2xl font-extrabold text-[#166534]">
                          ₹{(bid.bid_price_per_unit || bid.price_per_unit || bid.price || 0).toLocaleString('en-IN')}{' '}
                          <span className="text-xs font-normal text-gray-500">{t('common.perQtl')}</span>
                        </p>
                        <p className="text-xs font-semibold text-gray-700 mt-0.5">
                          {t('farmer.total')}: ₹{((bid.bid_price_per_unit || bid.price_per_unit || bid.price || 0) * (bid.quantity || bid.quantity_requested || 50)).toLocaleString('en-IN')}
                        </p>
                      </div>

                      {!isAccepted && !isRejected ? (
                        <div className="flex md:flex-col gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleAcceptBid(bid.id)}
                            className="flex-1 px-5 py-2.5 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold transition-colors"
                          >
                            {t('farmer.acceptOffer')}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRejectBid(bid.id)}
                            className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-semibold transition-colors"
                          >
                            {t('common.decline')}
                          </button>
                        </div>
                      ) : isAccepted ? (
                        <button
                          type="button"
                          onClick={() => switchTab('transactions')}
                          className="px-4 py-2.5 rounded-xl bg-green-50 hover:bg-green-100 text-[#166534] text-xs font-bold flex items-center gap-1.5 shrink-0"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>{t('farmer.viewSaleInvoice')}</span>
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ─── TAB 5: TRANSACTIONS & SETTLEMENTS ─────────────────────────────── */}
        {activeTab === 'transactions' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-gray-900">{t('farmer.completedSalesTitle')}</h2>
                <p className="text-xs text-gray-500">
                  {t('farmer.completedSalesSub')}
                </p>
              </div>

              {transactions.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowReportModal(true)}
                  className="px-4 py-2.5 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <FileText className="w-4 h-4" />
                  <span>{t('farmer.downloadReport')}</span>
                </button>
              )}
            </div>

            {transactions.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 space-y-3">
                <FileText className="w-10 h-10 text-gray-400 mx-auto" />
                <h3 className="font-bold text-gray-900">{t('farmer.noCompletedSales')}</h3>
                <p className="text-xs text-gray-500">{t('farmer.noCompletedSalesHint')}</p>
              </div>
            ) : (
              <div className="bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 text-gray-500 font-bold uppercase tracking-wider text-[11px] border-b border-gray-100">
                      <tr>
                        <th className="p-4">{t('common.reference')}</th>
                        <th className="p-4">{t('farmer.cropAndQty')}</th>
                        <th className="p-4">{t('farmer.buyerDesk')}</th>
                        <th className="p-4">{t('farmer.totalPayout')}</th>
                        <th className="p-4">{t('farmer.deliveryMilestone')}</th>
                        <th className="p-4">{t('farmer.settlement')}</th>
                        <th className="p-4 text-right">{t('farmer.invoice')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {transactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-gray-50/60">
                          <td className="p-4 font-mono font-bold text-gray-700">
                            {tx.transaction_reference || tx.reference_code || `TXN-${String(tx.id).slice(0, 8)}`}
                          </td>
                          <td className="p-4 font-semibold text-gray-900">
                            {tx.crop_name || tx.crop?.crop_name || 'Farm Crop'} ({tx.quantity} {tx.unit || t('common.qtl')})
                          </td>
                          <td className="p-4 text-gray-600">
                            {tx.buyer?.business_name || tx.buyer?.full_name || tx.buyerName || t('common.buyer')}
                          </td>
                          <td className="p-4 font-extrabold text-[#166534]">₹{Number(tx.total_amount || 0).toLocaleString('en-IN')}</td>
                          <td className="p-4">
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 uppercase">
                              {tx.delivery_status || t('admin.inTransit')}
                            </span>
                          </td>
                          <td className="p-4">
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-green-50 text-[#166534]">
                              {t('farmer.paidViaEscrow')}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedInvoiceTx(tx)}
                              className="px-2.5 py-1 rounded-lg border border-gray-200 hover:border-emerald-600 hover:text-[#166534] text-gray-700 text-xs font-bold inline-flex items-center gap-1 transition-colors"
                            >
                              <Printer className="w-3 h-3" />
                              <span>{t('farmer.invoice')}</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ─── TAB 6: REWARDS & GAMIFICATION (SECTION 10) ───────────────────── */}
        {activeTab === 'rewards' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-gray-900">{t('farmer.rewardsTitle')}</h2>
              <p className="text-xs text-gray-500">
                {t('farmer.rewardsSub')}
              </p>
            </div>

            {/* Loyalty Tier Progress Card */}
            <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 rounded-3xl p-6 sm:p-8 text-white shadow-md space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-200">{t('farmer.currentTier')}</span>
                  <h3 className="text-2xl font-extrabold">{rewards.tier || 'Silver'} {t('common.farmer')}</h3>
                </div>
                <div className="text-right">
                  <span className="text-xs text-amber-200 uppercase font-bold">{t('farmer.totalPoints')}</span>
                  <p className="text-3xl font-extrabold">⭐ {rewards.total_points || 240}</p>
                </div>
              </div>

              {/* Progress bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-amber-100 font-semibold">
                  <span>Silver (200)</span>
                  <span>Gold (500)</span>
                </div>
                <div className="w-full bg-white/20 rounded-full h-3 overflow-hidden">
                  <div className="bg-white h-full rounded-full transition-all" style={{ width: '48%' }} />
                </div>
              </div>
            </div>

            {/* Input Subsidy Vouchers */}
            <h3 className="text-base font-bold text-gray-900 pt-2">{t('farmer.vouchersTitle')}</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { title: 'Certified Paddy Seeds (5kg)', cost: 100, off: '15% Off', brand: 'KrishiSeeds Co.', icon: '🌾' },
                { title: 'Organic Bio-NPK (50kg)', cost: 150, off: '20% Off', brand: 'GreenGrow Agri', icon: '🧪' },
                { title: 'Battery Sprayer (16L)', cost: 250, off: '₹500 Off', brand: 'FarmTech India', icon: '💧' },
              ].map((v) => (
                <div key={v.title} className="bg-white rounded-3xl p-5 border border-gray-100 shadow-xs space-y-3">
                  <div className="text-3xl">{v.icon}</div>
                  <div>
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 text-[10px] font-bold">
                      {v.off}
                    </span>
                    <h4 className="font-bold text-sm text-gray-900 mt-1">{v.title}</h4>
                    <p className="text-xs text-gray-400">{v.brand}</p>
                  </div>
                  <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-700">⭐ {v.cost} {t('farmer.points')}</span>
                    <button
                      type="button"
                      onClick={() => setActionMsg(`✅ ${v.title}: VOUCH-2026`)}
                      className="px-3 py-1.5 rounded-xl bg-[#166534] text-white text-xs font-bold"
                    >
                      {t('farmer.redeem')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ─── TAB 7: PROFILE & KYC ─────────────────────────────────────────── */}
        {activeTab === 'profile' && (
          <div className="max-w-2xl mx-auto space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-gray-900">{t('farmer.profileTitle')}</h2>
              <p className="text-xs text-gray-500">{t('farmer.profileSub')}</p>
            </div>

            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-xs space-y-5 text-xs">
              <div className="flex items-center gap-4 pb-5 border-b border-gray-100">
                <div className="w-16 h-16 rounded-2xl bg-green-100 text-[#166534] flex items-center justify-center text-3xl font-bold">
                  🌾
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">{user?.full_name || user?.name || 'Balwinder Singh'}</h3>
                  <p className="text-gray-500">{user?.email || 'balwinder.singh@agriconnect.in'} · +91 {user?.phone || user?.mobile || '9876543210'}</p>
                  <span className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full bg-green-100 text-[#166534] text-[10px] font-bold">
                    <ShieldCheck className="w-3 h-3" />
                    {t('farmer.kycVerified')}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-gray-400 font-semibold uppercase text-[10px]">{t('common.state')}</span>
                  <p className="font-bold text-gray-900 text-sm mt-0.5">{user?.state || 'Punjab'}</p>
                </div>
                <div>
                  <span className="text-gray-400 font-semibold uppercase text-[10px]">{t('common.district')}</span>
                  <p className="font-bold text-gray-900 text-sm mt-0.5">{user?.district || 'Ludhiana'}</p>
                </div>
                <div>
                  <span className="text-gray-400 font-semibold uppercase text-[10px]">{t('farmer.farmSize')}</span>
                  <p className="font-bold text-gray-900 text-sm mt-0.5">14.5 Acres</p>
                </div>
                <div>
                  <span className="text-gray-400 font-semibold uppercase text-[10px]">{t('farmer.primaryCrops')}</span>
                  <p className="font-bold text-gray-900 text-sm mt-0.5">Basmati Rice, Sharbati Wheat</p>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-4 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold"
                >
                  {t('nav.logout')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ─── Tax Invoice Modal (Mystery Challenge) ─────────────────────────── */}
      {selectedInvoiceTx && (
        <InvoiceModal
          transaction={selectedInvoiceTx}
          onClose={() => setSelectedInvoiceTx(null)}
        />
      )}

      {/* ─── Transaction Report Modal (Mystery Challenge) ───────────────────── */}
      {showReportModal && (
        <TransactionReportModal
          transactions={transactions}
          userRole="farmer"
          onClose={() => setShowReportModal(false)}
        />
      )}
    </div>
  );
}
