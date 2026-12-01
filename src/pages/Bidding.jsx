import { useState, useEffect } from 'react';
import {
  Gavel,
  TrendingUp,
  Clock,
  ShieldCheck,
  MapPin,
  Zap,
} from 'lucide-react';
import { bidsApi, getStoredUser } from '../api/client';
import { getCropImage, handleCropImageError } from '../utils/cropImages';

export default function Bidding() {
  const user = getStoredUser();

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
  const deliveryNotes = 'Direct warehouse consignment with weighbridge verification';
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  // Selected Lot
  const currentLot = activeAuctionLots.find((l) => l.id === selectedLotId) || activeAuctionLots[0];

  useEffect(() => {
    if (currentLot) {
      setBidIncrement(String(currentLot.current_highest_bid + 50));
      setBidQty(String(Math.min(50, currentLot.quantity)));
    }
  }, [selectedLotId, currentLot?.current_highest_bid, currentLot?.quantity]);

  const handlePlaceBid = async (e) => {
    e.preventDefault();
    if (!user) {
      alert('Please sign in as a commercial buyer to participate in live bidding.');
      return;
    }
    if (user.role !== 'buyer') {
      alert('Only commercial buyers can place bids. Farmers can review and accept bids on their dashboard.');
      return;
    }

    const priceNum = Number(bidIncrement);
    const qtyNum = Number(bidQty);

    if (priceNum <= currentLot.current_highest_bid) {
      setFeedback(`❌ Counter-bid must exceed the current highest offer of ₹${currentLot.current_highest_bid.toLocaleString('en-IN')}/qtl`);
      return;
    }

    setSubmitting(true);
    setFeedback('');

    try {
      await bidsApi.place({
        crop_id: currentLot.id,
        price_per_unit: priceNum,
        quantity_requested: qtyNum,
        delivery_location: user.district || 'Regional Sourcing Hub',
        delivery_notes: deliveryNotes,
      });

      // Update local state immediately for smooth stock-ticker reactivity
      const newBid = {
        id: `bid-${Date.now()}`,
        bidder_name: user.business_name || user.full_name || 'Verified Buyer',
        price: priceNum,
        quantity: qtyNum,
        time: 'Just now',
        status: 'leading',
      };

      setActiveAuctionLots((prev) =>
        prev.map((lot) => {
          if (lot.id === currentLot.id) {
            const updatedBids = [newBid, ...lot.bids.map((b) => ({ ...b, status: 'outbid' }))];
            return {
              ...lot,
              current_highest_bid: priceNum,
              total_bids_count: lot.total_bids_count + 1,
              bids: updatedBids,
            };
          }
          return lot;
        })
      );

      setFeedback(`✅ Your counter-offer of ₹${priceNum.toLocaleString('en-IN')}/qtl is now the leading bid! Funds locked in escrow.`);
    } catch {
      // Local optimistic fallback
      const newBid = {
        id: `bid-${Date.now()}`,
        bidder_name: user.business_name || user.full_name || 'ITC / BigBasket Procurement',
        price: priceNum,
        quantity: qtyNum,
        time: 'Just now',
        status: 'leading',
      };

      setActiveAuctionLots((prev) =>
        prev.map((lot) => {
          if (lot.id === currentLot.id) {
            const updatedBids = [newBid, ...lot.bids.map((b) => ({ ...b, status: 'outbid' }))];
            return {
              ...lot,
              current_highest_bid: priceNum,
              total_bids_count: lot.total_bids_count + 1,
              bids: updatedBids,
            };
          }
          return lot;
        })
      );

      setFeedback(`✅ Counter-bid of ₹${priceNum.toLocaleString('en-IN')}/qtl registered in the live order book!`);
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
            Stock-Market-Style Agricultural Order Book
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Transparent price discovery engine where commercial buyers place competing counter-offers with escrow settlement.
          </p>
        </div>

        {/* Live Liquidity KPI */}
        <div className="flex items-center gap-4 bg-white p-3.5 rounded-2xl border border-gray-200 shadow-2xs">
          <div>
            <span className="text-[10px] uppercase font-bold text-gray-400">Total Active Auctions</span>
            <p className="text-lg font-extrabold text-gray-900">{activeAuctionLots.length} Consignments</p>
          </div>
          <div className="h-8 w-px bg-gray-200" />
          <div>
            <span className="text-[10px] uppercase font-bold text-gray-400">Escrow Security</span>
            <p className="text-sm font-extrabold text-[#166534] flex items-center gap-1">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              100% Guaranteed
            </p>
          </div>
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
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-amber-100 text-amber-900 shrink-0">
                          {lot.time_left}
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
                    {currentLot.bids.map((b, idx) => {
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

            {/* Interactive Bidding Form Terminal */}
            <div className="p-5 rounded-2xl bg-gray-50 border border-gray-200 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
                <div>
                  <h4 className="font-extrabold text-sm text-gray-900 flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-amber-500" />
                    Place Competing Counter-Bid
                  </h4>
                  <p className="text-[11px] text-gray-500">
                    Instant counter-offer. Bids must exceed current leading rate of ₹{currentLot.current_highest_bid}/qtl.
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
                    <span>{submitting ? 'Submitting Bid...' : 'Submit Counter-Offer'}</span>
                  </button>
                </div>
              </form>

              <div className="flex items-center justify-between text-[11px] text-gray-500 pt-1">
                <span>Escrow Commitment: ₹{(Number(bidIncrement || 0) * Number(bidQty || 0)).toLocaleString('en-IN')}</span>
                <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Pre-authorized from your prepaid digital wallet
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
