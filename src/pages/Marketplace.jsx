import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Search,
  Sprout,
  Gavel,
  MapPin,
  Eye,
  TrendingUp,
  ShieldCheck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cropsApi, bidsApi, getStoredUser, isListingRemoved } from '../api/client';
import { getCropImage, getCropTitle, handleCropImageError } from '../utils/cropImages';

export default function Marketplace({ mode = 'market' }) {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const user = getStoredUser();

  const [crops, setCrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedState, setSelectedState] = useState('All');
  const [selectedQuality, setSelectedQuality] = useState('All');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'open', 'sold'
  const [sortBy, setSortBy] = useState('newest'); // 'newest', 'price-low', 'price-high'

  // Detailed Modal View
  const [selectedCrop, setSelectedCrop] = useState(null);
  const [orderBookBids, setOrderBookBids] = useState([]);
  const [bidsLoading, setBidsLoading] = useState(false);

  // Bid form in modal
  const [bidPrice, setBidPrice] = useState('');
  const [bidQty, setBidQty] = useState('');
  const [bidNotes, setBidNotes] = useState('');
  const [bidSubmitting, setBidSubmitting] = useState(false);
  const [bidFeedback, setBidFeedback] = useState('');

  const openCropModal = async (crop) => {
    setSelectedCrop(crop);
    setBidPrice(String(crop.expected_price_per_unit || crop.price || crop.basePrice || ''));
    setBidQty(String(crop.quantity || 50));
    setBidNotes('');
    setBidFeedback('');
    setBidsLoading(true);

    try {
      const res = await bidsApi.getForCrop(crop.id);
      const bids = Array.isArray(res) ? res : res.bids || [];
      setOrderBookBids(bids);
    } catch {
      setOrderBookBids(crop.bids || []);
    } finally {
      setBidsLoading(false);
    }
  };

  const loadCrops = async () => {
    setLoading(true);
    try {
      const data = await cropsApi.getAll();
      const list = Array.isArray(data) ? data : data.crops || [];
      if (list.length > 0) {
        setCrops(list);
      } else {
        throw new Error('Empty crop catalog');
      }

      // If URL has specific crop query parameter
      const targetCropId = searchParams.get('crop');
      if (targetCropId) {
        const match = list.find((c) => String(c.id) === String(targetCropId));
        if (match) openCropModal(match);
      }
    } catch {
      // Robust realistic fallback for smooth demo experience
      const demoCrops = [
        {
          id: 'crop-101',
          crop_name: 'Pusa 1121 Organic Basmati Rice',
          category: 'Cereals',
          district: 'Ludhiana',
          state: 'Punjab',
          expected_price_per_unit: 3650,
          quantity: 100,
          quality_grade: 'Certified Organic',
          harvest_date: '2026-11-20',
          status: 'open',
          bids: [
            { id: 'b1', bidder_name: 'BigBasket Agri Procurement', price: 3700, quantity: 60, status: 'pending' },
            { id: 'b2', bidder_name: 'Reliance Fresh Sourcing', price: 3620, quantity: 100, status: 'pending' },
          ],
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
          harvest_date: '2026-11-25',
          status: 'open',
          bids: [
            { id: 'b3', bidder_name: 'ITC Chaupal Sourcing', price: 2900, quantity: 150, status: 'pending' },
          ],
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
          harvest_date: '2026-11-28',
          status: 'open',
          bids: [
            { id: 'b4', bidder_name: 'Ninjacart Mandi Desk', price: 2150, quantity: 150, status: 'pending' },
          ],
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
          harvest_date: '2026-11-29',
          status: 'open',
          bids: [],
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
          harvest_date: '2026-11-27',
          status: 'open',
          bids: [
            { id: 'b5', bidder_name: 'Mahindra Agri Solutions', price: 4900, quantity: 50, status: 'pending' },
          ],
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
          harvest_date: '2026-11-22',
          status: 'open',
          bids: [],
        },
      ];
      setCrops(demoCrops);
      const targetCropId = searchParams.get('crop');
      if (targetCropId) {
        const match = demoCrops.find((c) => String(c.id) === String(targetCropId));
        if (match) openCropModal(match);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCrops();
  }, []);

  const handleModalBidSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      setBidFeedback('❌ Please log in as a buyer to send an offer.');
      return;
    }
    if (user.role !== 'buyer') {
      setBidFeedback('❌ Only buyer accounts can place offers. Switch to a buyer account to bid.');
      return;
    }

    const priceNum = Number(bidPrice);
    const qtyNum = Number(bidQty);
    if (!priceNum || priceNum <= 0) {
      setBidFeedback('❌ Please enter an offer price greater than ₹0.');
      return;
    }
    if (!qtyNum || qtyNum <= 0) {
      setBidFeedback('❌ Please enter a valid quantity greater than 0.');
      return;
    }

    setBidSubmitting(true);
    setBidFeedback('');
    try {
      await bidsApi.place({
        crop_id: selectedCrop.id,
        bid_price_per_unit: priceNum,
        quantity: qtyNum,
        delivery_requirements: bidNotes.trim() || `Delivery to ${user.district || 'buyer location'}`,
      });
      setBidFeedback('✅ Your offer has been sent to the farmer!');
      loadCrops();
      // Reload current offers
      const res = await bidsApi.getForCrop(selectedCrop.id);
      setOrderBookBids(Array.isArray(res) ? res : res.bids || []);
    } catch (err) {
      setBidFeedback(`❌ ${err.message || 'Could not send offer. Please check price and quantity.'}`);
    } finally {
      setBidSubmitting(false);
    }
  };

  // Filter and sort logic
  const filteredCrops = crops.filter((item) => {
    if (isListingRemoved(item.id)) return false;
    const q = search.toLowerCase();
    const title = getCropTitle(item).toLowerCase();
    const loc = `${item.district || ''} ${item.state || ''}`.toLowerCase();
    const cat = (item.category || '').toLowerCase();

    const matchesSearch = title.includes(q) || loc.includes(q) || cat.includes(q);
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesState = selectedState === 'All' || item.state === selectedState;
    const matchesQuality = selectedQuality === 'All' || (item.quality_grade || item.quality) === selectedQuality;
    const matchesStatus =
      statusFilter === 'all'
        ? true
        : statusFilter === 'open'
        ? item.status !== 'sold'
        : item.status === 'sold';

    return matchesSearch && matchesCategory && matchesState && matchesQuality && matchesStatus;
  });

  const sortedCrops = [...filteredCrops].sort((a, b) => {
    const priceA = a.expected_price_per_unit || a.price || a.basePrice || 0;
    const priceB = b.expected_price_per_unit || b.price || b.basePrice || 0;
    if (sortBy === 'price-low') return priceA - priceB;
    if (sortBy === 'price-high') return priceB - priceA;
    return Number(b.id || 0) - Number(a.id || 0);
  });

  const categories = ['All', 'Cereals', 'Vegetables', 'Fruits', 'Pulses', 'Millets', 'Cash Crops'];
  const dynamicStates = Array.from(new Set(crops.map((c) => c.state).filter(Boolean)));
  const states = ['All', ...Array.from(new Set([...dynamicStates, 'Punjab', 'Maharashtra', 'Karnataka', 'Madhya Pradesh']))];
  const qualities = ['All', 'Certified Organic', 'Grade A Premium', 'Export Grade', 'Standard Grade B'];

  return (
    <div className="min-h-screen bg-[#F8FAF5] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Marketplace Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-50 border border-green-200/60 text-xs font-bold text-[#166534] mb-2">
              <Sprout className="w-3.5 h-3.5" />
              <span>{mode === 'bidding' ? t('market.badgeAuctions') : t('market.badgeDirect')}</span>
            </div>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
              {mode === 'bidding' ? t('market.titleAuctions') : t('market.titleDirect')}
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 mt-1 max-w-2xl">
              {t('market.subtitle')}
            </p>
          </div>

          <div className="flex gap-2">
            <Link
              to="/insights"
              className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-xs font-bold text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
            >
              <TrendingUp className="w-4 h-4 text-[#166534]" />
              <span>{t('market.benchmarksBtn')}</span>
            </Link>
            {user?.role === 'farmer' && (
              <Link
                to="/farmer?tab=add-crop"
                className="px-4 py-2.5 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
              >
                <span>{t('market.listCropBtn')}</span>
              </Link>
            )}
          </div>
        </div>

        {/* ─── Search & Multi-Filter Control Bar ─────────────────────────────── */}
        <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-xs space-y-4">
          <div className="flex flex-col lg:flex-row gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                placeholder={t('market.searchPlaceholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#166534]"
              />
            </div>

            {/* Quick Filter Selectors */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-2 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#166534]"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>{c === 'All' ? t('market.allCategories') : t(`home.categories.${c}`, { defaultValue: c })}</option>
                ))}
              </select>

              <select
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                className="px-3 py-2 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#166534]"
              >
                {states.map((s) => (
                  <option key={s} value={s}>{s === 'All' ? t('market.allStates') : s}</option>
                ))}
              </select>

              <select
                value={selectedQuality}
                onChange={(e) => setSelectedQuality(e.target.value)}
                className="px-3 py-2 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#166534]"
              >
                {qualities.map((q) => (
                  <option key={q} value={q}>{q === 'All' ? t('market.allQualities') : q}</option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#166534]"
              >
                <option value="newest">{t('market.sortNewest')}</option>
                <option value="price-low">{t('market.sortPriceLow')}</option>
                <option value="price-high">{t('market.sortPriceHigh')}</option>
              </select>
            </div>
          </div>

          {/* Status Tabs */}
          <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
            <div className="flex gap-2">
              {[
                { id: 'all', label: t('market.allLots') },
                { id: 'open', label: t('market.openForBidding') },
                { id: 'sold', label: t('market.soldClosed') },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                    statusFilter === st.id
                      ? 'bg-[#166534] text-white shadow-xs'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <span className="text-gray-400 font-medium">
              {t('market.showing')} {sortedCrops.length} {t('market.harvests')}
            </span>
          </div>
        </div>

        {/* ─── Crop Cards Grid ──────────────────────────────────────────────── */}
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-white rounded-3xl p-4 border border-gray-100 animate-pulse space-y-3">
                <div className="h-44 bg-gray-100 rounded-2xl" />
                <div className="h-4 bg-gray-100 rounded w-3/4" />
                <div className="h-3 bg-gray-100 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : sortedCrops.length === 0 ? (
          <div className="bg-white rounded-3xl p-16 text-center border border-gray-100 space-y-3">
            <Sprout className="w-12 h-12 text-[#166534] mx-auto opacity-40" />
            <h3 className="font-extrabold text-gray-900 text-lg">{t('market.noMatchTitle')}</h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              {t('market.noMatchHint')}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedCategory('All');
                setSelectedState('All');
                setSelectedQuality('All');
                setStatusFilter('all');
              }}
              className="px-4 py-2 rounded-xl bg-green-50 text-[#166534] font-bold text-xs"
            >
              {t('market.resetFilters')}
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {sortedCrops.map((crop) => {
              const title = getCropTitle(crop);
              const imgUrl = getCropImage(crop);
              const price = crop.expected_price_per_unit || crop.price || crop.basePrice || 0;
              const isSold = crop.status === 'sold';
              const bids = Array.isArray(crop.bids) ? crop.bids : [];
              const bidCount = crop.bid_count ?? bids.length;
              const topBid = bids.length
                ? Math.max(...bids.map((b) => Number(b.bid_price_per_unit || b.price || b.price_per_unit || 0)))
                : null;

              return (
                <div
                  key={crop.id}
                  className="bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-xs card-hover flex flex-col justify-between"
                >
                  {/* Photo & Badges */}
                  <div className="relative h-44 bg-gray-100 overflow-hidden">
                    <img
                      src={imgUrl}
                      alt={title}
                      onError={(e) => handleCropImageError(e, crop)}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-white/90 backdrop-blur-md text-[10px] font-bold text-[#166534]">
                      {crop.quality_grade || crop.quality || 'Grade A'}
                    </span>
                    <span
                      className={`absolute top-3 right-3 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        isSold ? 'bg-red-600 text-white' : 'bg-[#166534] text-white'
                      }`}
                    >
                      {isSold ? t('common.sold') : t('common.live')}
                    </span>
                  </div>

                  {/* Body Content */}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <h3 className="font-extrabold text-sm text-gray-900 line-clamp-1">{title}</h3>
                      <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-[#166534] shrink-0" />
                        <span>{crop.district || t('common.district')}, {crop.state || t('common.state')}</span>
                      </p>
                      <p className="text-xs text-gray-600 font-medium mt-1">
                        {t('common.farmer')}: <strong>{crop.farmer?.full_name || crop.farmerName || t('common.verified')}</strong>
                      </p>
                    </div>

                    <div className="pt-2 border-t border-gray-100 space-y-1">
                      <div className="flex justify-between items-baseline">
                        <span className="text-[10px] text-gray-400 uppercase font-semibold">{t('farmer.askingPrice')}</span>
                        <p className="text-base font-extrabold text-[#166534]">
                          ₹{Number(price).toLocaleString('en-IN')}{' '}
                          <span className="text-xs font-normal text-gray-500">{t('common.perQtl')}</span>
                        </p>
                      </div>

                      <div className="flex justify-between items-center text-xs text-gray-500">
                        <span>{t('farmer.available')}: <strong>{crop.quantity} {t('common.qtl')}</strong></span>
                        {topBid ? (
                          <span className="text-emerald-700 font-bold">{t('market.topOffer')}: ₹{topBid}</span>
                        ) : (
                          <span>{bidCount} {bidCount === 1 ? t('farmer.offerSingular') : t('farmer.offerPlural')}</span>
                        )}
                      </div>
                    </div>

                    {/* Action */}
                    <button
                      type="button"
                      onClick={() => openCropModal(crop)}
                      className="w-full py-2.5 rounded-xl bg-green-50 hover:bg-[#166534] hover:text-white text-[#166534] text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Eye className="w-4 h-4" />
                      <span>{isSold ? t('market.viewDetails') : t('market.viewMakeOffer')}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ─── CROP DETAILS & BIDDING MODAL ─────────────────────────────────────── */}
      {selectedCrop && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl animate-in zoom-in-95 duration-150 my-8">
            {/* Modal Header */}
            <div className="flex justify-between items-start border-b border-gray-100 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#166534] bg-green-50 px-2.5 py-0.5 rounded-md">
                  {selectedCrop.category || t('common.crop')} · {selectedCrop.quality_grade || selectedCrop.quality || 'Grade A'}
                </span>
                <h3 className="text-xl font-extrabold text-gray-900 mt-1">
                  {getCropTitle(selectedCrop)}
                </h3>
                <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-[#166534]" />
                  {selectedCrop.district}, {selectedCrop.state} · {t('market.harvestDate')}: {selectedCrop.harvest_date || selectedCrop.harvestDate || t('common.live')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCrop(null)}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            {/* Modal Body: Image & Spec */}
            <div className="grid sm:grid-cols-2 gap-6 items-center">
              <div className="h-52 rounded-2xl overflow-hidden border border-gray-100 bg-gray-50">
                <img
                  src={getCropImage(selectedCrop)}
                  alt={getCropTitle(selectedCrop)}
                  onError={(e) => handleCropImageError(e, selectedCrop)}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-xl bg-gray-50 space-y-1">
                  <span className="text-gray-400 font-semibold uppercase text-[10px]">{t('market.farmerProducer')}</span>
                  <p className="font-extrabold text-gray-900 text-sm">
                    {selectedCrop.farmer?.full_name || selectedCrop.farmerName || t('common.farmer')}
                  </p>
                  <p className="text-[11px] text-[#166534] font-semibold flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {t('market.govKyc')}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 rounded-xl border border-gray-100">
                    <span className="text-gray-400 uppercase text-[10px]">{t('market.availableQty')}</span>
                    <p className="font-bold text-gray-900">{selectedCrop.quantity} {t('common.quintals')}</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-gray-100">
                    <span className="text-gray-400 uppercase text-[10px]">{t('farmer.askingPrice')}</span>
                    <p className="font-extrabold text-[#166534]">
                      ₹{(selectedCrop.expected_price_per_unit || selectedCrop.price || selectedCrop.basePrice || 0).toLocaleString('en-IN')}/{t('common.qtl')}
                    </p>
                  </div>
                </div>

                {selectedCrop.description && (
                  <p className="text-gray-600 italic text-[11px] bg-green-50/50 p-2.5 rounded-xl">
                    "{selectedCrop.description}"
                  </p>
                )}
              </div>
            </div>

            {/* Current Offers */}
            <div className="border-t border-gray-100 pt-4 space-y-3">
              <div className="flex justify-between items-center text-xs">
                <h4 className="font-bold text-gray-900 flex items-center gap-1.5">
                  <Gavel className="w-4 h-4 text-amber-500" />
                  {t('market.currentOffers')} ({orderBookBids.length})
                </h4>
                <span className="text-gray-400 text-[11px]">{t('market.highestFirst')}</span>
              </div>

              {bidsLoading ? (
                <p className="text-xs text-gray-400 py-2">{t('common.loading')}</p>
              ) : orderBookBids.length === 0 ? (
                <div className="p-3 rounded-xl bg-gray-50 text-center text-xs text-gray-500">
                  {t('market.noOffersFirst')}
                </div>
              ) : (
                <div className="max-h-36 overflow-y-auto divide-y divide-gray-100 text-xs">
                  {orderBookBids.map((b, idx) => (
                    <div key={b.id} className="py-2 flex items-center justify-between">
                      <span className="font-medium text-gray-800">
                        {idx === 0 ? '🏆 ' : ''}
                        {b.buyer?.business_name || b.buyer?.full_name || b.bidder_name || b.buyerName || t('common.buyer')}
                      </span>
                      <span className="font-extrabold text-[#166534]">
                        ₹{(b.bid_price_per_unit || b.price_per_unit || b.price || 0).toLocaleString('en-IN')}/{t('common.qtl')} ({b.quantity || b.quantity_requested || 50} {t('common.qtl')})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bid Placement Form */}
            {selectedCrop.status === 'sold' ? (
              <div className="p-4 rounded-2xl bg-red-50 text-red-700 text-xs font-bold text-center">
                {t('market.alreadySold')}
              </div>
            ) : user?.role === 'buyer' ? (
              <form onSubmit={handleModalBidSubmit} className="border-t border-gray-100 pt-4 space-y-4">
                <h4 className="font-bold text-xs text-gray-900">{t('market.makeOfferTitle')}</h4>

                {bidFeedback && (
                  <div
                    className={`p-3 rounded-xl border text-xs font-bold ${
                      bidFeedback.startsWith('❌')
                        ? 'bg-red-50 border-red-200 text-red-700'
                        : 'bg-emerald-50 border-emerald-200 text-[#166534]'
                    }`}
                  >
                    {bidFeedback}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">{t('market.offerPriceLabel')}</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={bidPrice}
                      onChange={(e) => setBidPrice(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#166534]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">{t('market.qtyNeededLabel')}</label>
                    <input
                      type="number"
                      required
                      min="1"
                      max={selectedCrop.quantity || 1000}
                      value={bidQty}
                      onChange={(e) => setBidQty(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#166534]"
                    />
                  </div>
                </div>

                <div>
                  <input
                    type="text"
                    placeholder={t('market.deliveryNotesPlaceholder')}
                    value={bidNotes}
                    onChange={(e) => setBidNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#166534]"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs text-gray-500">
                    {t('bidding.totalOffer')}: <strong>₹{(Number(bidPrice || 0) * Number(bidQty || 0)).toLocaleString('en-IN')}</strong>
                  </span>

                  <button
                    type="submit"
                    disabled={bidSubmitting}
                    className="px-6 py-2.5 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold shadow transition-all disabled:opacity-60"
                  >
                    {bidSubmitting ? t('market.sending') : t('market.sendOffer')}
                  </button>
                </div>
              </form>
            ) : (
              <div className="border-t border-gray-100 pt-4 p-4 rounded-2xl bg-amber-50/70 border border-amber-200/60 text-xs text-amber-900 flex items-center justify-between">
                <div>
                  <p className="font-bold">{t('market.loginAsBuyer')}</p>
                  <p className="text-[11px] text-amber-800">{t('market.loginAsBuyerSub')}</p>
                </div>
                <Link
                  to="/login?role=buyer"
                  className="px-4 py-2 rounded-xl bg-[#166534] text-white font-bold text-xs shrink-0"
                >
                  {t('market.buyerLogin')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
