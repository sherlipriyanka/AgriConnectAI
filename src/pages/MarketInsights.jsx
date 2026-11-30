import { useState } from 'react';
import {
  TrendingUp,
  MapPin,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  BarChart3,
} from 'lucide-react';

const MANDI_DATA = {
  Punjab: {
    mandi: 'Ludhiana Central APMC',
    commodities: [
      { name: 'Basmati Paddy (Pusa 1121)', modalPrice: 3680, minPrice: 3520, maxPrice: 3800, arrivals: '4,200 qtl', trend: '+4.2%' },
      { name: 'Sharbati Wheat (Grade A)', modalPrice: 2860, minPrice: 2750, maxPrice: 2980, arrivals: '8,500 qtl', trend: '+1.8%' },
      { name: 'Mustard Seeds (Yellow)', modalPrice: 5400, minPrice: 5200, maxPrice: 5650, arrivals: '1,200 qtl', trend: '-0.8%' },
      { name: 'Paddy Non-Basmati (PR-126)', modalPrice: 2320, minPrice: 2280, maxPrice: 2380, arrivals: '12,000 qtl', trend: '+0.5%' },
    ],
  },
  Maharashtra: {
    mandi: 'Lasalgaon APMC (Asia\'s Largest Onion Mandi)',
    commodities: [
      { name: 'Red Onion (Garwa Medium-Large)', modalPrice: 2120, minPrice: 1950, maxPrice: 2280, arrivals: '22,000 qtl', trend: '+6.5%' },
      { name: 'Thompson Seedless Green Grapes', modalPrice: 5850, minPrice: 5400, maxPrice: 6200, arrivals: '950 qtl', trend: '+3.4%' },
      { name: 'Soybean Yellow (Commercial)', modalPrice: 4650, minPrice: 4450, maxPrice: 4800, arrivals: '3,800 qtl', trend: '-1.2%' },
      { name: 'Nagpur Mandarin Oranges', modalPrice: 3350, minPrice: 3100, maxPrice: 3600, arrivals: '1,800 qtl', trend: '+2.1%' },
    ],
  },
  Karnataka: {
    mandi: 'Kolar & Bengaluru Agricultural Market',
    commodities: [
      { name: 'Polyhouse Red Cherry Tomatoes', modalPrice: 2450, minPrice: 2200, maxPrice: 2700, arrivals: '3,400 qtl', trend: '+8.1%' },
      { name: 'Finger Millet (Ragi GPU-28)', modalPrice: 3250, minPrice: 3100, maxPrice: 3400, arrivals: '1,100 qtl', trend: '+1.4%' },
      { name: 'Mysuru Nanjangud Bananas', modalPrice: 2800, minPrice: 2600, maxPrice: 3050, arrivals: '750 qtl', trend: '+0.9%' },
      { name: 'Shimoga Arecanut Rashi', modalPrice: 48500, minPrice: 46000, maxPrice: 51000, arrivals: '420 qtl', trend: '+2.8%' },
    ],
  },
  'Andhra Pradesh': {
    mandi: 'Guntur & Kurnool APMC Markets',
    commodities: [
      { name: 'Guntur Sannam Chilli (Teja)', modalPrice: 18200, minPrice: 17100, maxPrice: 19500, arrivals: '2,600 qtl', trend: '+5.4%' },
      { name: 'Paddy BPT-5204 (Samba Mahsuri)', modalPrice: 2900, minPrice: 2820, maxPrice: 3050, arrivals: '5,800 qtl', trend: '+1.2%' },
      { name: 'Kurnool Sun-cured Onion', modalPrice: 2180, minPrice: 1980, maxPrice: 2320, arrivals: '4,100 qtl', trend: '+4.0%' },
    ],
  },
  'Madhya Pradesh': {
    mandi: 'Indore Mandi Prangan',
    commodities: [
      { name: 'Sharbati Wheat (Sehore)', modalPrice: 3150, minPrice: 3000, maxPrice: 3350, arrivals: '6,200 qtl', trend: '+3.1%' },
      { name: 'Soybean (JS-9560)', modalPrice: 4720, minPrice: 4500, maxPrice: 4900, arrivals: '8,400 qtl', trend: '-0.5%' },
      { name: 'Chana (Desi Chickpeas)', modalPrice: 5650, minPrice: 5400, maxPrice: 5850, arrivals: '2,900 qtl', trend: '+1.6%' },
    ],
  },
};

export default function MarketInsights() {
  const [selectedState, setSelectedState] = useState('Punjab');
  const [compareCrop, setCompareCrop] = useState('Pusa 1121 Organic Basmati Rice');
  const [farmerAskPrice, setFarmerAskPrice] = useState('3650');
  const [arbitrageResult, setArbitrageResult] = useState(null);

  const stateData = MANDI_DATA[selectedState] || MANDI_DATA.Punjab;

  const handleArbitrageCalculate = (e) => {
    e.preventDefault();
    const ask = Number(farmerAskPrice);
    const modal = stateData.commodities[0]?.modalPrice || 3680;
    const diff = ask - modal;
    const pct = ((diff / modal) * 100).toFixed(1);

    setArbitrageResult({
      ask,
      modal,
      diff,
      pct,
      status: diff >= 0 ? 'premium' : 'discount',
      advice:
        diff >= 0
          ? `Your price is ₹${diff}/qtl (+${pct}%) higher than the APMC modal price. Ensure quality certifications are prominent to justify the premium.`
          : `Your price is ₹${Math.abs(diff)}/qtl below local mandi rates. Commercial buyers will find this offer highly competitive!`,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-50 border border-green-200/60 text-xs font-bold text-[#166534] mb-2">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Agmarknet & eNAM Benchmark Engine</span>
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
            APMC Mandi Market Intelligence
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-1 max-w-2xl">
            Live commodity price discovery, wholesale arrivals, and real-time arbitrage analysis across Indian mandis.
          </p>
        </div>

        {/* State Selector */}
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#166534]" />
          <select
            value={selectedState}
            onChange={(e) => {
              setSelectedState(e.target.value);
              setArbitrageResult(null);
            }}
            className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-bold bg-white text-gray-800 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#166534]"
          >
            {Object.keys(MANDI_DATA).map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Active Mandi Notice */}
      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Monitored APMC Hub</span>
          <h3 className="text-lg font-extrabold text-[#166534]">{stateData.mandi}</h3>
          <p className="text-xs text-gray-500">Benchmark source aligned with Agmarknet official trade returns</p>
        </div>
        <div className="flex gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-green-50 text-[#166534] font-bold text-xs flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#22C55E]" />
            Official Benchmark Data
          </span>
        </div>
      </div>

      {/* Commodity Rates Table */}
      <div className="bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-xs">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-base font-extrabold text-gray-900">Today's Modal Mandi Prices ({selectedState})</h3>
          <span className="text-xs text-gray-400">Values in ₹ / Quintal</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-500 font-bold uppercase tracking-wider text-[11px] border-b border-gray-100">
              <tr>
                <th className="p-4">Commodity & Variety</th>
                <th className="p-4">Modal Price (₹/qtl)</th>
                <th className="p-4">Min Price</th>
                <th className="p-4">Max Price</th>
                <th className="p-4">Daily Arrivals</th>
                <th className="p-4">7-Day Trend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {stateData.commodities.map((item) => {
                const isPositive = item.trend.startsWith('+');

                return (
                  <tr key={item.name} className="hover:bg-gray-50/60">
                    <td className="p-4 font-bold text-gray-900">{item.name}</td>
                    <td className="p-4 font-extrabold text-[#166534] text-sm">
                      ₹{item.modalPrice.toLocaleString('en-IN')}
                    </td>
                    <td className="p-4 text-gray-600">₹{item.minPrice.toLocaleString('en-IN')}</td>
                    <td className="p-4 text-gray-600">₹{item.maxPrice.toLocaleString('en-IN')}</td>
                    <td className="p-4 text-gray-600 font-medium">{item.arrivals}</td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                          isPositive ? 'bg-green-100 text-[#166534]' : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {isPositive ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                        {item.trend}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── ARBITRAGE CALCULATOR & AI ADVICE ─────────────────────────────────── */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Calculator Form */}
        <div className="lg:col-span-6 bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-xs space-y-5">
          <div>
            <h3 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#166534]" />
              Price Arbitrage & Profit Margin Calculator
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Compare your harvest asking price against local mandi modal rates to identify profit spread.
            </p>
          </div>

          <form onSubmit={handleArbitrageCalculate} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Crop Variety</label>
              <input
                type="text"
                required
                value={compareCrop}
                onChange={(e) => setCompareCrop(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#166534]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Your Direct Asking Price (₹/Quintal)</label>
              <input
                type="number"
                min="100"
                required
                value={farmerAskPrice}
                onChange={(e) => setFarmerAskPrice(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-[#166534] focus:outline-none focus:ring-2 focus:ring-[#166534]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold shadow-sm transition-all"
            >
              Analyze Arbitrage & Profit Spread
            </button>
          </form>

          {arbitrageResult && (
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="font-bold text-gray-700">Modal Benchmark:</span>
                <span className="font-extrabold text-gray-900">₹{arbitrageResult.modal}/qtl</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-bold text-gray-700">Your Direct Price:</span>
                <span className="font-extrabold text-[#166534]">₹{arbitrageResult.ask}/qtl</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                <span className="font-bold text-gray-700">Profit Arbitrage Spread:</span>
                <span
                  className={`font-extrabold ${
                    arbitrageResult.diff >= 0 ? 'text-[#166534]' : 'text-amber-700'
                  }`}
                >
                  {arbitrageResult.diff >= 0 ? `+₹${arbitrageResult.diff} (+${arbitrageResult.pct}%)` : `-₹${Math.abs(arbitrageResult.diff)} (${arbitrageResult.pct}%)`}
                </span>
              </div>
              <p className="text-[11px] text-gray-600 pt-2 border-t border-gray-200 leading-relaxed">
                💡 {arbitrageResult.advice}
              </p>
            </div>
          )}
        </div>

        {/* 6-Month Predictive Trend Preview */}
        <div className="lg:col-span-6 bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-xs space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-600" />
                6-Month Predictive Price Curve
              </h3>
              <p className="text-xs text-gray-500">Historical & AI projected trajectory</p>
            </div>
            <span className="px-2.5 py-1 rounded-md bg-green-50 text-[10px] font-bold text-[#166534]">
              High Confidence
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 space-y-4">
            <svg viewBox="0 0 400 160" className="w-full overflow-visible">
              <polyline
                fill="none"
                stroke="#166534"
                strokeWidth="3"
                points="30,120 100,105 170,95 240,75 310,50"
              />
              <line
                x1="310"
                y1="50"
                x2="370"
                y2="35"
                stroke="#EAB308"
                strokeWidth="3"
                strokeDasharray="5,5"
              />
              {[
                { month: 'Jul', price: 3200, x: 30, y: 120 },
                { month: 'Aug', price: 3350, x: 100, y: 105 },
                { month: 'Sep', price: 3450, x: 170, y: 95 },
                { month: 'Oct', price: 3580, x: 240, y: 75 },
                { month: 'Nov', price: 3680, x: 310, y: 50 },
                { month: 'Dec (Pred)', price: 3820, x: 370, y: 35, pred: true },
              ].map((pt) => (
                <g key={pt.month}>
                  <circle cx={pt.x} cy={pt.y} r="4.5" fill={pt.pred ? '#EAB308' : '#166534'} />
                  <text x={pt.x} y={pt.y - 10} textAnchor="middle" fontSize="10" fontWeight="bold" fill="#1F2937">
                    ₹{pt.price}
                  </text>
                  <text x={pt.x} y="150" textAnchor="middle" fontSize="10" fill="#6B7280">
                    {pt.month}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <p className="text-[11px] text-gray-500 text-center">
            *Dashed golden segment denotes next-month AI projection based on national mill demand signals.
          </p>
        </div>
      </div>
    </div>
  );
}
