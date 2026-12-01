import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  ShoppingBag,
  LayoutDashboard,
  Gavel,
  Package,
  Wallet,
  TrendingUp,
  User,
  LogOut,
  CheckCircle2,
  ShieldCheck,
  PlusCircle,
  Truck,
  FileText,
  Printer,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  bidsApi,
  walletApi,
  transactionsApi,
  cropsApi,
  getStoredUser,
  isAuthenticated,
  clearSession,
} from '../api/client';
import { getCropImage, getCropTitle, handleCropImageError } from '../utils/cropImages';
import InvoiceModal from '../components/InvoiceModal';
import TransactionReportModal from '../components/TransactionReportModal';

export default function BuyerDashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = getStoredUser();

  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || 'overview');

  // Data states
  const [wallet, setWallet] = useState({ balance: 350000, currency: 'INR', verification_status: 'verified' });
  const [myBids, setMyBids] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [openCrops, setOpenCrops] = useState([]);
  const [loading, setLoading] = useState(true);

  // Invoicing & Report Modals (Mystery Challenge)
  const [selectedInvoiceTx, setSelectedInvoiceTx] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);

  // Quick Bidding modal/state
  const [bidInputs, setBidInputs] = useState({});
  const [actionMsg, setActionMsg] = useState('');

  // Add Funds Modal
  const [depositModalOpen, setDepositModalOpen] = useState(false);
  const [depositAmount, setDepositAmount] = useState('50000');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [depositLoading, setDepositLoading] = useState(false);

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId });
  };

  useEffect(() => {
    const qTab = searchParams.get('tab');
    if (qTab) setActiveTab(qTab);
  }, [searchParams]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [wRes, bRes, txRes, cRes] = await Promise.allSettled([
        walletApi.get(),
        bidsApi.getMyBids(),
        transactionsApi.getAll(),
        cropsApi.getAll({ per_page: 6 }),
      ]);

      if (wRes.status === 'fulfilled' && wRes.value) setWallet(wRes.value);
      if (bRes.status === 'fulfilled') {
        const bids = Array.isArray(bRes.value) ? bRes.value : bRes.value?.bids || [];
        setMyBids(bids);
      }
      if (txRes.status === 'fulfilled') {
        const txs = Array.isArray(txRes.value) ? txRes.value : txRes.value?.transactions || [];
        setTransactions(txs);
      }
      if (cRes.status === 'fulfilled') {
        const crops = Array.isArray(cRes.value) ? cRes.value : cRes.value?.crops || [];
        setOpenCrops(crops);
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
      navigate('/login?role=buyer');
      return;
    }
    loadData();
  }, []);

  const handleLogout = () => {
    clearSession();
    window.dispatchEvent(new Event('agri-auth-change'));
    navigate('/login');
  };

  const handleDepositSubmit = async (e) => {
    e.preventDefault();
    setDepositLoading(true);
    setActionMsg('');
    try {
      await walletApi.deposit(depositAmount, paymentMethod);
      setActionMsg(`✅ ₹${Number(depositAmount).toLocaleString('en-IN')} added to your wallet.`);
      setDepositModalOpen(false);
      loadData();
    } catch (err) {
      setActionMsg(`❌ ${err.message || 'Deposit failed'}`);
    } finally {
      setDepositLoading(false);
    }
  };

  const handlePlaceBid = async (crop) => {
    const price = Number(bidInputs[crop.id]);
    if (!price || price <= 0) {
      setActionMsg('❌ Please enter a valid offer price per quintal.');
      return;
    }

    try {
      await bidsApi.place({
        crop_id: crop.id,
        bid_price_per_unit: price,
        quantity: crop.quantity || 50,
        delivery_requirements: `Delivery to ${user?.district || 'buyer warehouse'}`,
      });
      setActionMsg(`✅ Offer of ₹${price.toLocaleString('en-IN')}/qtl sent for ${getCropTitle(crop)}!`);
      setBidInputs({ ...bidInputs, [crop.id]: '' });
      loadData();
    } catch (err) {
      setActionMsg(`❌ Could not place offer: ${err.message}`);
    }
  };

  const sidebarItems = [
    { id: 'overview', label: t('buyer.overview'), icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'bidding', label: t('nav.bidding'), icon: <Gavel className="w-4 h-4 text-amber-500" /> },
    { id: 'marketplace', label: t('nav.browseCrops'), icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'my-bids', label: t('buyer.myOffers'), icon: <Gavel className="w-4 h-4" />, count: myBids.length },
    { id: 'purchases', label: t('buyer.purchases'), icon: <Package className="w-4 h-4" />, count: transactions.length },
    { id: 'wallet', label: t('nav.wallet'), icon: <Wallet className="w-4 h-4 text-emerald-600" /> },
    { id: 'market-prices', label: t('nav.insights'), icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'profile', label: t('common.profile'), icon: <User className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAF5] flex">
      {/* ─── Sidebar ─────────────────────────────────────────────────────────── */}
      <aside className="w-64 bg-white border-r border-gray-100 flex flex-col shrink-0 hidden md:flex">
        <div className="p-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#166534] to-emerald-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
              🛒
            </div>
            <div className="overflow-hidden">
              <h3 className="font-extrabold text-sm text-gray-900 truncate">
                {user?.business_name || user?.full_name || user?.name || 'BigBasket Sourcing'}
              </h3>
              <p className="text-[11px] text-[#166534] font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E]" />
                {t('buyer.verifiedBuyer')}
              </p>
            </div>
          </div>

          <div className="mt-3 p-3 rounded-xl bg-green-50/80 border border-green-100 space-y-1">
            <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">{t('buyer.escrowWallet')}</span>
            <p className="text-lg font-extrabold text-[#166534]">
              ₹{(wallet.balance || 350000).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
          {sidebarItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'bidding') navigate('/bidding');
                else if (item.id === 'marketplace') navigate('/market');
                else if (item.id === 'market-prices') navigate('/insights');
                else switchTab(item.id);
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === item.id
                  ? 'bg-[#166534] text-white shadow-sm'
                  : 'text-gray-600 hover:bg-green-50 hover:text-[#166534]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {item.icon}
                <span>{item.label}</span>
              </div>
              {item.count !== undefined && item.count > 0 && (
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                    activeTab === item.id ? 'bg-white/20 text-white' : 'bg-green-100 text-[#166534]'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-100">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('buyer.signOut')}</span>
          </button>
        </div>
      </aside>

      {/* ─── Main Content ─────────────────────────────────────────────────────── */}
      <main className={`flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto ${loading ? 'opacity-90' : ''}`}>
        {/* Mobile Tab Switcher */}
        <div className="md:hidden flex items-center gap-2 overflow-x-auto pb-3 mb-4 border-b border-gray-200/70">
          {sidebarItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'bidding') navigate('/bidding');
                else if (item.id === 'marketplace') navigate('/market');
                else if (item.id === 'market-prices') navigate('/insights');
                else switchTab(item.id);
              }}
              className={`shrink-0 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                activeTab === item.id
                  ? 'bg-[#166534] text-white'
                  : 'bg-white border border-gray-200 text-gray-700'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {actionMsg && (
          <div
            className={`mb-6 p-4 rounded-2xl border text-xs font-bold flex items-center justify-between ${
              actionMsg.startsWith('❌')
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-emerald-50 border-emerald-200 text-[#166534]'
            }`}
          >
            <span>{actionMsg}</span>
            <button type="button" onClick={() => setActionMsg('')} className="text-gray-400 hover:text-gray-600">
              ✕
            </button>
          </div>
        )}

        {/* ─── TAB 1: OVERVIEW ──────────────────────────────────────────────── */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Header Ribbon */}
            <div className="bg-gradient-to-r from-[#14532d] via-[#166534] to-[#15803d] rounded-3xl p-6 sm:p-8 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-md">
              <div className="space-y-1">
                <span className="text-xs font-bold text-emerald-200 uppercase tracking-widest">
                  {t('buyer.portalLabel')}
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {t('buyer.welcome')}, {user?.business_name || user?.full_name || t('common.buyer')} 🛒
                </h1>
                <p className="text-xs sm:text-sm text-emerald-100 max-w-xl">
                  {t('buyer.welcomeSub')}
                </p>
              </div>

              <div className="flex gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setDepositModalOpen(true)}
                  className="px-4 py-2.5 rounded-xl bg-white text-[#166534] hover:bg-emerald-50 font-bold text-xs shadow-sm flex items-center gap-1.5 transition-transform hover:scale-103"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>{t('buyer.addMoney')}</span>
                </button>
                <Link
                  to="/market"
                  className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs border border-white/20 transition-colors"
                >
                  {t('nav.browseCrops')}
                </Link>
              </div>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs">
                <div className="flex items-center justify-between text-gray-500 mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider">{t('buyer.walletBalance')}</span>
                  <Wallet className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-2xl sm:text-3xl font-extrabold text-[#166534]">
                  ₹{(wallet.balance || 350000).toLocaleString('en-IN')}
                </p>
                <p className="text-[11px] text-emerald-600 font-semibold mt-1">{t('buyer.escrowVerified')}</p>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs">
                <div className="flex items-center justify-between text-gray-500 mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider">{t('buyer.activeBids')}</span>
                  <Gavel className="w-4 h-4 text-amber-500" />
                </div>
                <p className="text-3xl font-extrabold text-gray-900">{myBids.length}</p>
                <p className="text-[11px] text-gray-500 mt-1">{t('buyer.inOrderBook')}</p>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs">
                <div className="flex items-center justify-between text-gray-500 mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider">{t('buyer.wonTrades')}</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-3xl font-extrabold text-gray-900">{transactions.length}</p>
                <p className="text-[11px] text-gray-500 mt-1">{t('buyer.consignmentsLocked')}</p>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs">
                <div className="flex items-center justify-between text-gray-500 mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider">{t('buyer.availableCrops')}</span>
                  <ShoppingBag className="w-4 h-4 text-[#166534]" />
                </div>
                <p className="text-3xl font-extrabold text-gray-900">{openCrops.length}</p>
                <p className="text-[11px] text-gray-500 mt-1">{t('buyer.readyForBidding')}</p>
              </div>
            </div>

            {/* Fast Bidding Feed from Marketplace */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-extrabold text-gray-900">{t('buyer.directAuctions')}</h3>
                  <p className="text-xs text-gray-500">{t('buyer.directAuctionsSub')}</p>
                </div>
                <Link to="/market" className="text-xs font-bold text-[#166534] hover:underline">
                  {t('buyer.viewFullMarket')}
                </Link>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {openCrops.slice(0, 3).map((crop) => {
                  const title = getCropTitle(crop);
                  const img = getCropImage(crop);
                  const price = crop.expected_price_per_unit || crop.price || crop.basePrice || 0;

                  return (
                    <div
                      key={crop.id}
                      className="bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-xs flex flex-col justify-between"
                    >
                      <div className="relative h-40 bg-gray-100">
                        <img
                          src={img}
                          alt={title}
                          onError={(e) => handleCropImageError(e, crop)}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-white/90 text-[10px] font-bold text-[#166534]">
                          {crop.quality_grade || crop.quality || 'Grade A'}
                        </span>
                        <span className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-[#166534] text-white text-[10px] font-bold">
                          {t('common.live')}
                        </span>
                      </div>

                      <div className="p-4 space-y-3">
                        <div>
                          <h4 className="font-bold text-sm text-gray-900 truncate">{title}</h4>
                          <p className="text-xs text-gray-500">
                            📍 {crop.district || 'Mandya'}, {crop.state || 'Karnataka'} · {crop.quantity} {t('common.qtl')}
                          </p>
                        </div>

                        <div className="flex justify-between items-baseline pt-2 border-t border-gray-100">
                          <span className="text-xs text-gray-500">{t('buyer.reserve')}</span>
                          <span className="text-sm font-extrabold text-[#166534]">₹{Number(price).toLocaleString('en-IN')}/{t('common.qtl')}</span>
                        </div>

                        <div className="flex gap-2">
                          <input
                            type="number"
                            placeholder={t('buyer.bidPlaceholder')}
                            value={bidInputs[crop.id] || ''}
                            onChange={(e) => setBidInputs({ ...bidInputs, [crop.id]: e.target.value })}
                            className="flex-1 px-3 py-1.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#166534]"
                          />
                          <button
                            type="button"
                            onClick={() => handlePlaceBid(crop)}
                            className="px-4 py-1.5 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white font-bold text-xs"
                          >
                            {t('buyer.bidBtn')}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ─── TAB 2: MY BIDS (ORDER BOOK STATUS) ────────────────────────────── */}
        {activeTab === 'my-bids' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-gray-900">{t('buyer.myBidsTitle')}</h2>
              <p className="text-xs text-gray-500">{t('buyer.myBidsSub')}</p>
            </div>

            {myBids.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 space-y-3">
                <Gavel className="w-10 h-10 text-amber-500 mx-auto opacity-50" />
                <h3 className="font-bold text-gray-900">{t('buyer.noBidsPlaced')}</h3>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  {t('buyer.noBidsPlacedHint')}
                </p>
                <Link
                  to="/market"
                  className="inline-block px-5 py-2.5 rounded-xl bg-[#166534] text-white text-xs font-bold"
                >
                  {t('buyer.browseMarket')}
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {myBids.map((b) => {
                  const isAccepted = b.status === 'accepted';
                  const isRejected = b.status === 'rejected';

                  return (
                    <div
                      key={b.id}
                      className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6"
                    >
                      <div className="space-y-1">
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
                            {t(`common.${b.status || 'pending'}`, { defaultValue: b.status || 'Pending' })}
                          </span>
                          <span className="text-xs text-gray-400">· {b.created_at || 'Recently'}</span>
                        </div>
                        <h4 className="text-base font-bold text-gray-900">
                          {b.crop?.crop_name || b.cropName || 'Farm Crop'}
                        </h4>
                        <p className="text-xs text-gray-500">
                          {t('common.quantity')}: <strong>{b.quantity || b.quantity_requested || 50} {t('common.quintals')}</strong>
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="text-xs text-gray-500">{t('buyer.yourOffer')}</span>
                        <p className="text-2xl font-extrabold text-[#166534]">
                          ₹{(b.bid_price_per_unit || b.price_per_unit || b.price || 0).toLocaleString('en-IN')}{' '}
                          <span className="text-xs font-normal text-gray-500">{t('common.perQtl')}</span>
                        </p>
                        <p className="text-xs text-gray-600 font-semibold">
                          {t('buyer.totalValue')}: ₹{((b.bid_price_per_unit || b.price_per_unit || b.price || 0) * (b.quantity || b.quantity_requested || 50)).toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ─── TAB 3: WON PURCHASES & DELIVERIES ─────────────────────────────── */}
        {activeTab === 'purchases' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-gray-900">{t('buyer.wonConsignments')}</h2>
                <p className="text-xs text-gray-500">
                  {t('buyer.wonConsignmentsSub')}
                </p>
              </div>

              {transactions.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowReportModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <FileText className="w-4 h-4" />
                  <span>{t('buyer.ledgerReport')}</span>
                </button>
              )}
            </div>

            {transactions.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 space-y-3">
                <Package className="w-10 h-10 text-gray-400 mx-auto" />
                <h3 className="font-bold text-gray-900">{t('buyer.noClosedTrades')}</h3>
                <p className="text-xs text-gray-500">{t('buyer.noClosedTradesHint')}</p>
              </div>
            ) : (
              <div className="space-y-4">
                {transactions.map((txn) => (
                  <div key={txn.id} className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-gray-100 pb-4 gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-gray-500">
                          {txn.transaction_reference || txn.reference_code || `TXN-${String(txn.id).slice(0, 8)}`}
                        </span>
                        <h4 className="text-base font-extrabold text-gray-900">
                          {txn.crop_name || txn.crop?.crop_name || 'Farm Crop'} ({txn.quantity} {txn.unit || t('common.qtl')})
                        </h4>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <span className="text-xs text-gray-500">{t('buyer.settledAmount')}</span>
                          <p className="text-xl font-extrabold text-[#166534]">
                            ₹{Number(txn.total_amount || 0).toLocaleString('en-IN')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedInvoiceTx(txn)}
                          className="px-3 py-1.5 rounded-lg border border-gray-200 hover:border-emerald-600 hover:text-[#166534] text-gray-700 text-xs font-bold flex items-center gap-1.5 transition-colors"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>{t('buyer.taxInvoice')}</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-4 text-xs">
                      <div>
                        <span className="text-gray-400 font-semibold uppercase text-[10px]">{t('buyer.farmerPartner')}</span>
                        <p className="font-bold text-gray-900 mt-0.5">{txn.farmer?.full_name || 'Balwinder Singh'}</p>
                        <p className="text-gray-500 text-[11px]">{txn.farmer?.district || 'Ludhiana'}, {txn.farmer?.state || 'Punjab'}</p>
                      </div>

                      <div>
                        <span className="text-gray-400 font-semibold uppercase text-[10px]">{t('farmer.deliveryMilestone')}</span>
                        <div className="flex items-center gap-2 mt-1">
                          <Truck className="w-4 h-4 text-blue-600" />
                          <span className="font-bold text-blue-700 uppercase text-[11px]">
                            {txn.delivery_status || t('admin.inTransit')}
                          </span>
                        </div>
                      </div>

                      <div>
                        <span className="text-gray-400 font-semibold uppercase text-[10px]">{t('buyer.escrowStatus')}</span>
                        <p className="font-bold text-[#166534] mt-0.5 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {t('buyer.preLocked')}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── TAB 4: WALLET & SIMULATED PAYMENTS (SECTION 9) ───────────────── */}
        {activeTab === 'wallet' && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-extrabold text-gray-900">{t('buyer.digitalWalletTitle')}</h2>
                <p className="text-xs text-gray-500">{t('buyer.digitalWalletSub')}</p>
              </div>
              <button
                type="button"
                onClick={() => setDepositModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold flex items-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4" />
                <span>{t('buyer.addFunds')}</span>
              </button>
            </div>

            {/* Wallet Big Card */}
            <div className="bg-gradient-to-br from-[#14532d] via-[#166534] to-[#15803d] rounded-3xl p-8 text-white shadow-lg space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-200">{t('buyer.availableEscrow')}</span>
                  <p className="text-4xl sm:text-5xl font-extrabold mt-1">
                    ₹{(wallet.balance || 350000).toLocaleString('en-IN')}
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-bold border border-white/20">
                  {t('buyer.kycAccount')}
                </span>
              </div>
              <p className="text-xs text-emerald-100 max-w-md">
                {t('buyer.walletDesc')}
              </p>
            </div>

            {/* Escrow Settlement Notice */}
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#166534]" />
                {t('buyer.escrowAccount')}
              </p>
              <p className="text-emerald-800 text-[11px]">
                {t('buyer.escrowAccountDesc')}
              </p>
            </div>
          </div>
        )}

        {/* ─── TAB 5: PROCUREMENT PROFILE ───────────────────────────────────── */}
        {activeTab === 'profile' && (
          <div className="max-w-2xl mx-auto space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-gray-900">{t('buyer.profileTitle')}</h2>
              <p className="text-xs text-gray-500">{t('buyer.profileSub')}</p>
            </div>

            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-xs space-y-5 text-xs">
              <div className="flex items-center gap-4 pb-5 border-b border-gray-100">
                <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center text-3xl font-bold">
                  🛒
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">
                    {user?.business_name || user?.full_name || 'BigBasket Sourcing Hub'}
                  </h3>
                  <p className="text-gray-500">{user?.email || 'procurement@bigbasket.com'} · {t('common.buyer')}</p>
                  <span className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full bg-green-100 text-[#166534] text-[10px] font-bold">
                    <ShieldCheck className="w-3 h-3" />
                    {t('buyer.gstinVerified')}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-gray-400 font-semibold uppercase text-[10px]">{t('buyer.businessType')}</span>
                  <p className="font-bold text-gray-900 text-sm mt-0.5">E-Commerce Retail & Supermarket Chain</p>
                </div>
                <div>
                  <span className="text-gray-400 font-semibold uppercase text-[10px]">GSTIN</span>
                  <p className="font-bold text-gray-900 text-sm mt-0.5">29AAAAA0000A1Z5</p>
                </div>
                <div>
                  <span className="text-gray-400 font-semibold uppercase text-[10px]">{t('buyer.procurementHub')}</span>
                  <p className="font-bold text-gray-900 text-sm mt-0.5">Whitefield, Bengaluru, Karnataka</p>
                </div>
                <div>
                  <span className="text-gray-400 font-semibold uppercase text-[10px]">{t('buyer.targetCommodities')}</span>
                  <p className="font-bold text-gray-900 text-sm mt-0.5">Basmati Rice, Wheat, Onions, Cherry Tomatoes</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ─── ADD FUNDS MODAL (SANDBOX SIMULATION) ─────────────────────────────── */}
      {depositModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-gray-900">{t('buyer.addSandboxFunds')}</h3>
                <p className="text-xs text-gray-500">{t('buyer.instantTopUp')}</p>
              </div>
              <button
                type="button"
                onClick={() => setDepositModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleDepositSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">{t('buyer.presetAmounts')}</label>
                <div className="grid grid-cols-2 gap-2">
                  {[25000, 50000, 100000, 250000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setDepositAmount(String(amt))}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                        depositAmount === String(amt)
                          ? 'bg-[#166534] text-white border-[#166534]'
                          : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      +₹{amt.toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">{t('buyer.customAmount')}</label>
                <input
                  type="number"
                  min="1000"
                  required
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#166534]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">{t('buyer.simulatedMethod')}</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#166534]"
                >
                  <option value="UPI">UPI</option>
                  <option value="NetBanking">NetBanking</option>
                  <option value="Card">Debit Card</option>
                </select>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={depositLoading}
                  className="w-full py-3 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold shadow transition-all disabled:opacity-60"
                >
                  {depositLoading ? t('buyer.simulating') : `${t('buyer.topUp')} ₹${Number(depositAmount).toLocaleString('en-IN')}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
          userRole="buyer"
          onClose={() => setShowReportModal(false)}
        />
      )}
    </div>
  );
}
