import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Gavel,
  TrendingUp,
  Clock,
  ShieldCheck,
  MapPin,
  Zap,
  RefreshCw,
  CheckCircle2,
} from 'lucide-react';
import { bidsApi, cropsApi, getStoredUser, isListingRemoved } from '../api/client';
import { getCropImage, getCropTitle, handleCropImageError } from '../utils/cropImages';

export default function Bidding() {
  const user = getStoredUser();
  const [lastUpdated, setLastUpdated] = useState('Live');
  const [refreshing, setRefreshing] = useState(false);

  const [activeAuctionLots, setActiveAuctionLots] = useState([
    {
      id: 'crop-101',
      crop_name: 'Pusa 1121 Organic Basmati Rice',
      variety: 'Export Grade 1',
      category: 'Cereals',
      farmer_name: 'Balwinder Singh',
      district: 'Ludhiana',
      state: 'Punjab',
      quantity: 100,
      unit: 'quintal',
      expected_price_per_unit: 3650, // Reserve Floor
      quality_grade: 'Certified Organic',
      status: 'active',
      time_left: '04h 18m',
      total_bids_count: 6,
      current_highest_bid: 3750,
      bids: [
        { id: 'b1', bidder_name: 'ITC Chaupal Procurement', price: 3750, quantity: 60, time: '2 mins ago', status: 'leading' },
        { id: 'b2', bidder_name: 'BigBasket Wholesale Sourcing', price: 3700, quantity: 100, time: '14 mins ago', status: 'outbid' },
        { id: 'b3', bidder_name: 'Reliance Retail Fresh', price: 3680, quantity: 50, time: '35 mins ago', status: 'outbid' },
        { id: 'b4', bidder_name: 'Adani Wilmar Agri Hub', price: 3660, quantity: 100, time: '1 hour ago', status: 'outbid' },
      ],
    },
    {
      id: 'crop-102',
      crop_name: 'Sharbati Golden Wheat',
      variety: 'Sehore Special',
      category: 'Cereals',
      farmer_name: 'Harpreet Singh',
      district: 'Ludhiana',
      state: 'Punjab',
      quantity: 250,
      unit: 'quintal',
      expected_price_per_unit: 2850,
      quality_grade: 'Grade A Premium',
      status: 'active',
      time_left: '06h 45m',
      total_bids_count: 4,
      current_highest_bid: 2920,
      bids: [
        { id: 'b5', bidder_name: 'Aashirvaad Atta Mill Desk', price: 2920, quantity: 150, time: '5 mins ago', status: 'leading' },
        { id: 'b6', bidder_name: 'Patanjali Foods Sourcing', price: 2880, quantity: 200, time: '28 mins ago', status: 'outbid' },
        { id: 'b7', bidder_name: 'Ninjacart Mandi Division', price: 2860, quantity: 100, time: '42 mins ago', status: 'outbid' },
      ],
    },
    {
      id: 'crop-103',
      crop_name: 'Nashik Red Onion',
      variety: 'Garwa Export Quality',
      category: 'Vegetables',
      farmer_name: 'Ramesh Patel',
      district: 'Nashik',
      state: 'Maharashtra',
      quantity: 150,
      unit: 'quintal',
      expected_price_per_unit: 2100,
      quality_grade: 'Export Grade',
      status: 'active',
      time_left: '02h 10m',
      total_bids_count: 8,
      current_highest_bid: 2240,
      bids: [
        { id: 'b8', bidder_name: 'Mother Dairy Safal', price: 2240, quantity: 100, time: '1 min ago', status: 'leading' },
        { id: 'b9', bidder_name: 'Haldiram Snacks Procurement', price: 2200, quantity: 150, time: '18 mins ago', status: 'outbid' },
        { id: 'b10', bidder_name: 'DeHaat Procurement Hub', price: 2150, quantity: 80, time: '50 mins ago', status: 'outbid' },
      ],
    },
    {
      id: 'crop-105',
      crop_name: 'Kolar Polyhouse Cherry Tomatoes',
      variety: 'Ruby Red Hybrid',
      category: 'Vegetables',
      farmer_name: 'Suresh Gowda',
      district: 'Kolar',
      state: 'Karnataka',
      quantity: 60,
      unit: 'quintal',
      expected_price_per_unit: 2400,
      quality_grade: 'Grade A',
      status: 'active',
      time_left: '05h 22m',
      total_bids_count: 3,
      current_highest_bid: 2480,
      bids: [
        { id: 'b11', bidder_name: 'Zepto Fresh Delivery Hub', price: 2480, quantity: 40, time: '12 mins ago', status: 'leading' },
        { id: 'b12', bidder_name: 'Blinkit Quick Commerce', price: 2420, quantity: 60, time: '1 hour ago', status: 'outbid' },
      ],
    },
  ]);

  const [selectedLotId, setSelectedLotId] = useState('crop-101');
  const [bidIncrement, setBidIncrement] = useState('');
  const [bidQty, setBidQty] = useState('');
  const deliveryNotes = 'Direct farmgate or warehouse delivery';
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const loadLiveAuctions = useCallback(async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      const res = await cropsApi.getAll({ status: 'all' });
      const list = Array.isArray(res) ? res : res?.crops || [];
      const openList = list.filter((c) => c.status !== 'sold' && !isListingRemoved(c.id));
      if (openList.length === 0) return;

      const enriched = await Promise.all(
        openList.map(async (crop) => {
          let cropBids;
          try {
            const bRes = await bidsApi.getForCrop(crop.id);
            cropBids = Array.isArray(bRes) ? bRes : bRes?.bids || [];
          } catch {
            cropBids = crop.bids || [];
          }
          const formattedBids = cropBids.map((b, i) => ({
            id: b.id,
            bidder_name: b.buyer?.business_name || b.buyer?.full_name || b.bidder_name || 'Verified Buyer',
            price: Number(b.bid_price_per_unit ?? b.price_per_unit ?? b.price ?? 0),
            quantity: Number(b.quantity ?? b.quantity_requested ?? crop.quantity ?? 1),
            status_raw: b.status || 'pending',
            time: b.created_at ? new Date(b.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recent',
            status: i === 0 ? 'leading' : 'outbid',
          }));
          const asking = Number(crop.expected_price_per_unit || crop.price || 0);
          const highest = formattedBids.length
            ? Math.max(asking, ...formattedBids.map((b) => b.price))
            : asking;

          return {
            id: crop.id,
            farmer_id: crop.farmer_id || crop.farmer?.id,
            crop_name: getCropTitle(crop),
            category: crop.category || 'Produce',
            farmer_name: crop.farmer?.full_name || crop.farmerName || 'Verified Farmer',
            district: crop.district || 'District',
            state: crop.state || 'India',
            quantity: Number(crop.quantity || 1),
            unit: crop.unit || 'quintal',
            expected_price_per_unit: asking,
            quality_grade: crop.quality_grade || crop.quality || 'Grade A',
            status: crop.status || 'available',
            time_left: 'Live Now',
            total_bids_count: formattedBids.length,
            current_highest_bid: highest,
            bids: formattedBids,
          };
        })
      );

      setActiveAuctionLots(enriched);
      setLastUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setSelectedLotId((prev) => {
        if (enriched.some((l) => l.id === prev)) return prev;
        if (user?.role === 'farmer') {
          const ownCrop = enriched.find((l) => String(l.farmer_id) === String(user.id));
          if (ownCrop) return ownCrop.id;
        }
        return enriched[0].id;
      });
    } catch {
      // Keep fallback showcase lots if offline
    } finally {
      if (showSpinner) setRefreshing(false);
    }
  }, [user?.id, user?.role]);

  useEffect(() => {
    loadLiveAuctions(false);
    const intervalId = setInterval(() => {
      loadLiveAuctions(false);
    }, 5000);
    return () => clearInterval(intervalId);
  }, [loadLiveAuctions]);

  const handleFarmerAcceptLiveBid = async (bidId) => {
    setSubmitting(true);
    setFeedback('');
    try {
      await bidsApi.accept(bidId);
      setFeedback('✅ Top bid accepted! Sale confirmed and tax invoice generated in your Farmer Portal.');
      await loadLiveAuctions(true);
    } catch (err) {
      setFeedback(`❌ ${err.message || 'Could not accept bid.'}`);
    } finally {
      setSubmitting(false);
    }
  };

  // Selected Lot
  const currentLot = activeAuctionLots.find((l) => l.id === selectedLotId) || activeAuctionLots[0];

  useEffect(() => {
    if (currentLot) {
      const nextSuggested = currentLot.bids.length > 0
        ? currentLot.current_highest_bid + 50
        : currentLot.expected_price_per_unit;
      setBidIncrement(String(nextSuggested || ''));
      setBidQty(String(Math.min(50, currentLot.quantity || 1)));
      setFeedback('');
    }
  }, [selectedLotId, currentLot?.current_highest_bid, currentLot?.expected_price_per_unit, currentLot?.quantity, currentLot?.bids?.length]);

  const handlePlaceBid = async (e) => {
    e.preventDefault();
    if (!user) {
      setFeedback('❌ Please sign in as a buyer to place an offer.');
      return;
    }
    if (user.role !== 'buyer') {
      setFeedback('❌ Only buyer accounts can place offers. Switch to a buyer account to bid.');
      return;
    }

    const priceNum = Number(bidIncrement);
    const qtyNum = Number(bidQty);

    if (!priceNum || priceNum <= 0) {
      setFeedback('❌ Please enter a valid offer price greater than ₹0.');
      return;
    }
    if (!qtyNum || qtyNum <= 0 || qtyNum > currentLot.quantity) {
      setFeedback(`❌ Quantity must be between 1 and ${currentLot.quantity} qtl.`);
      return;
    }

    if (currentLot.bids.length > 0 && priceNum <= currentLot.current_highest_bid) {
      setFeedback(`❌ Your offer must beat the current highest bid of ₹${currentLot.current_highest_bid.toLocaleString('en-IN')}/qtl`);
      return;
    }

    setSubmitting(true);
    setFeedback('');

    try {
      await bidsApi.place({
        crop_id: currentLot.id,
        bid_price_per_unit: priceNum,
        quantity: qtyNum,
        delivery_requirements: deliveryNotes,
      });

      setFeedback(`✅ Offer of ₹${priceNum.toLocaleString('en-IN')}/qtl placed successfully!`);
      await loadLiveAuctions();
    } catch (err) {
      setFeedback(`❌ ${err.message || 'Could not submit bid. Please check your offer details.'}`);
    } finally {
      setSubmitting(false);
    }
  };

  const applyQuickIncrement = (delta) => {
    const base = Number(bidIncrement) || currentLot.current_highest_bid;
    setBidIncrement(String(base + delta));
  };

  const pricePremiumPct = currentLot
    ? Math.round(((currentLot.current_highest_bid - currentLot.expected_price_per_unit) / currentLot.expected_price_per_unit) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-[#F8FAF5] py-8 px-4 sm:px-6 lg:px-8 space-y-6">
      {/* ─── Header: Stock Market Floor Overview ────────────────────────────── */}
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-gray-200">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-xs font-extrabold text-amber-900 mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-ping" />
            <span className="uppercase tracking-wider">Live Commodity Bidding Floor</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2.5">
            <Gavel className="w-7 h-7 text-[#166534]" />
            Live Bidding Room
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Real-time crop bidding board (auto-updates every 5 seconds · last synced {lastUpdated}).
          </p>
        </div>

        {/* Live Liquidity KPI */}
        <div className="flex items-center gap-4 bg-white p-3.5 rounded-2xl border border-gray-200 shadow-2xs">
          <div>
            <span className="text-[10px] uppercase font-bold text-gray-400">Active Crop Lots</span>
            <p className="text-lg font-extrabold text-gray-900">{activeAuctionLots.length} Live</p>
          </div>
          <div className="h-8 w-px bg-gray-200" />
          <button
            type="button"
            onClick={() => loadLiveAuctions(true)}
            className="px-3 py-2 rounded-xl bg-green-50 hover:bg-green-100 text-[#166534] text-xs font-bold flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh Live</span>
          </button>
        </div>
      </div>

      {/* ─── Main Trading Terminal Split Grid ─────────────────────────────────── */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Active Auction Lots Selector (4 cols) */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
              Active Auction Lots ({activeAuctionLots.length})
            </span>
            <span className="text-[11px] font-bold text-[#166534]">Sorted by Bidding Activity</span>
          </div>

          <div className="space-y-3">
            {activeAuctionLots.map((lot) => {
              const isSelected = lot.id === selectedLotId;
              const imgUrl = getCropImage(lot);
              const premium = Math.round(((lot.current_highest_bid - lot.expected_price_per_unit) / lot.expected_price_per_unit) * 100);

              return (
                <div
                  key={lot.id}
                  onClick={() => setSelectedLotId(lot.id)}
                  className={`p-4 rounded-2xl cursor-pointer transition-all border ${
                    isSelected
                      ? 'bg-white border-[#166534] shadow-md ring-2 ring-[#166534]/10'
                      : 'bg-white border-gray-200 hover:border-gray-300 shadow-2xs'
                  }`}
                >
                  <div className="flex gap-3">
                    <img
                      src={imgUrl}
                      alt={lot.crop_name}
                      onError={(e) => handleCropImageError(e, lot)}
                      className="w-16 h-16 rounded-xl object-cover shrink-0 bg-gray-100"
                    />

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex justify-between items-start gap-1">
                        <h4 className="font-extrabold text-xs text-gray-900 truncate">{lot.crop_name}</h4>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold shrink-0 ${
                            user?.role === 'farmer' && String(lot.farmer_id) === String(user.id)
                              ? 'bg-[#166534] text-white'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {user?.role === 'farmer' && String(lot.farmer_id) === String(user.id)
                            ? 'Your Crop'
                            : lot.time_left}
                        </span>
                      </div>

                      <p className="text-[11px] text-gray-500 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#166534]" />
                        {lot.district}, {lot.state} · {lot.quantity} qtl
                      </p>

                      <div className="pt-1 flex justify-between items-baseline">
                        <div>
                          <span className="text-[9px] text-gray-400 uppercase font-bold">Top Bid</span>
                          <p className="font-extrabold text-sm text-[#166534]">
                            ₹{lot.current_highest_bid.toLocaleString('en-IN')}{' '}
                            <span className="text-[10px] font-normal text-gray-500">/ qtl</span>
                          </p>
                        </div>
                        <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                          +{premium}% Over Reserve
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Live Order Book Depth & Counter-Bidding Terminal (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Active Commodity Header Card */}
          <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-gray-100 pb-5">
              <div className="flex gap-4 items-center">
                <img
                  src={getCropImage(currentLot)}
                  alt={currentLot.crop_name}
                  className="w-20 h-20 rounded-2xl object-cover bg-gray-100 shrink-0 shadow-xs"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-green-50 text-[#166534] font-bold text-[10px]">
                      {currentLot.quality_grade}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 font-bold text-[10px] flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Closes in {currentLot.time_left}
                    </span>
                  </div>
                  <h2 className="text-xl font-extrabold text-gray-900 mt-1">{currentLot.crop_name}</h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Producer: <span className="font-semibold text-gray-800">{currentLot.farmer_name}</span> · {currentLot.district}, {currentLot.state}
                  </p>
                </div>
              </div>

              {/* Price Discovery Spread Card */}
              <div className="text-right sm:border-l sm:border-gray-100 sm:pl-6 space-y-1">
                <span className="text-[10px] uppercase font-bold text-gray-400">Current Highest Bid</span>
                <p className="text-2xl font-extrabold text-[#166534]">
                  ₹{currentLot.current_highest_bid.toLocaleString('en-IN')}{' '}
                  <span className="text-xs font-normal text-gray-500">/ qtl</span>
                </p>
                <p className="text-[11px] text-gray-500">
                  Farmer Reserve: <span className="font-bold">₹{currentLot.expected_price_per_unit}</span> · <span className="text-emerald-700 font-bold">+{pricePremiumPct}% Spread</span>
                </p>
              </div>
            </div>

            {/* Level 2 Depth Order Book Table */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="font-extrabold text-xs uppercase tracking-wider text-gray-900 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-[#166534]" />
                  Order Book Market Depth (Live Competing Bids)
                </h3>
                <span className="text-xs text-gray-500">{currentLot.bids.length} competing offers</span>
              </div>

              <div className="overflow-x-auto border border-gray-200 rounded-2xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-600 font-bold uppercase tracking-wider text-[10px] border-b border-gray-200">
                    <tr>
                      <th className="p-3">Rank / Counterparty</th>
                      <th className="p-3 text-right">Offered Price</th>
                      <th className="p-3 text-right">Quantity</th>
                      <th className="p-3 text-right">Total Outlay</th>
                      <th className="p-3">Placed</th>
                      <th className="p-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {currentLot.bids.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-6 text-center text-gray-500">
                          No offers placed on this crop yet. Be the first buyer to send an offer below!
                        </td>
                      </tr>
                    ) : currentLot.bids.map((b, idx) => {
                      const totalVal = b.price * b.quantity;
                      const isLeading = b.status === 'leading' || idx === 0;

                      return (
                        <tr
                          key={b.id}
                          className={isLeading ? 'bg-emerald-50/50 font-bold' : 'hover:bg-gray-50/60'}
                        >
                          <td className="p-3 flex items-center gap-2">
                            <span
                              className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold ${
                                isLeading ? 'bg-[#166534] text-white' : 'bg-gray-100 text-gray-600'
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <span className="text-gray-900">{b.bidder_name}</span>
                          </td>
                          <td className="p-3 text-right font-mono font-extrabold text-[#166534]">
                            ₹{b.price.toLocaleString('en-IN')}/qtl
                          </td>
                          <td className="p-3 text-right text-gray-700">{b.quantity} qtl</td>
                          <td className="p-3 text-right font-extrabold text-gray-900">
                            ₹{totalVal.toLocaleString('en-IN')}
                          </td>
                          <td className="p-3 text-gray-500 text-[11px]">{b.time}</td>
                          <td className="p-3 text-right">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                isLeading ? 'bg-emerald-100 text-[#166534]' : 'bg-gray-100 text-gray-500'
                              }`}
                            >
                              {isLeading ? '★ Leading' : 'Outbid'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Interactive Bidding / Farmer Live Acceptance Terminal */}
            {user?.role === 'farmer' ? (
              <div className="p-5 rounded-2xl bg-green-50/70 border border-green-200 space-y-3">
                {feedback && (
                  <div
                    className={`p-3 rounded-xl text-xs font-semibold ${
                      feedback.includes('❌') ? 'bg-rose-50 text-rose-800 border border-rose-200' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    }`}
                  >
                    {feedback}
                  </div>
                )}

                {String(currentLot.farmer_id) === String(user.id) ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <span className="px-2 py-0.5 rounded bg-[#166534] text-white text-[10px] font-bold uppercase">
                        Your Crop Lot
                      </span>
                      <h4 className="font-extrabold text-sm text-gray-900 mt-1">
                        {currentLot.bids.length > 0
                          ? `Top live offer: ₹${currentLot.current_highest_bid.toLocaleString('en-IN')}/qtl`
                          : 'Waiting for buyer bids (updates automatically every 5 seconds)'}
                      </h4>
                      <p className="text-xs text-gray-600">
                        You can accept the leading bid right here or manage all offers in My Farm Portal.
                      </p>
                    </div>
                    {currentLot.bids.length > 0 && currentLot.bids[0].status_raw === 'pending' && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleFarmerAcceptLiveBid(currentLot.bids[0].id)}
                        className="px-5 py-3 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm shrink-0 disabled:opacity-60"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Accept Top Bid (₹{currentLot.bids[0].price.toLocaleString('en-IN')}/qtl)</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="font-bold text-xs text-gray-900">
                        Viewing crop listed by {currentLot.farmer_name}
                      </h4>
                      <p className="text-xs text-gray-600">
                        Select one of your own crop lots on the left to accept live buyer bids, or manage all offers in your portal.
                      </p>
                    </div>
                    <Link
                      to="/farmer?tab=bids-received"
                      className="px-4 py-2.5 rounded-xl bg-[#166534] text-white text-xs font-bold shrink-0"
                    >
                      Go to My Offers
                    </Link>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-5 rounded-2xl bg-gray-50 border border-gray-200 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
                <div>
                  <h4 className="font-extrabold text-sm text-gray-900 flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-amber-500" />
                    Place Your Bid
                  </h4>
                  <p className="text-[11px] text-gray-500">
                    {currentLot.bids.length > 0
                      ? `Offer above current top bid of ₹${currentLot.current_highest_bid}/qtl.`
                      : `Farmer asking price starts at ₹${currentLot.expected_price_per_unit}/qtl.`}
                  </p>
                </div>
                {/* Quick Increment Buttons */}
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-gray-500">Quick Increment:</span>
                  <button
                    type="button"
                    onClick={() => applyQuickIncrement(25)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-gray-300 hover:border-emerald-600 text-xs font-bold text-gray-800 transition-colors"
                  >
                    +₹25
                  </button>
                  <button
                    type="button"
                    onClick={() => applyQuickIncrement(50)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-gray-300 hover:border-emerald-600 text-xs font-bold text-gray-800 transition-colors"
                  >
                    +₹50
                  </button>
                  <button
                    type="button"
                    onClick={() => applyQuickIncrement(100)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-gray-300 hover:border-emerald-600 text-xs font-bold text-gray-800 transition-colors"
                  >
                    +₹100
                  </button>
                </div>
              </div>

              {feedback && (
                <div
                  className={`p-3 rounded-xl text-xs font-semibold ${
                    feedback.includes('❌') ? 'bg-rose-50 text-rose-800 border border-rose-200' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  }`}
                >
                  {feedback}
                </div>
              )}

              <form onSubmit={handlePlaceBid} className="grid sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    Your Bid Price (₹/quintal)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 font-bold text-gray-400">₹</span>
                    <input
                      type="number"
                      required
                      value={bidIncrement}
                      onChange={(e) => setBidIncrement(e.target.value)}
                      className="w-full pl-7 pr-3 py-2.5 rounded-xl border border-gray-300 bg-white font-mono font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#166534]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    Quantity (Quintals, Max {currentLot.quantity})
                  </label>
                  <input
                    type="number"
                    required
                    max={currentLot.quantity}
                    value={bidQty}
                    onChange={(e) => setBidQty(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-300 bg-white font-mono font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#166534]"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Gavel className="w-4 h-4" />
                    <span>{submitting ? 'Submitting Bid...' : 'Send Bid'}</span>
                  </button>
                </div>
              </form>

              <div className="flex items-center justify-between text-[11px] text-gray-500 pt-1">
                <span>Total Offer: ₹{(Number(bidIncrement || 0) * Number(bidQty || 0)).toLocaleString('en-IN')}</span>
                <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Pre-authorized from your wallet
                </span>
              </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
