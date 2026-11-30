import { useState } from 'react';
import {
  Search,
  ShoppingCart,
  Award,
  Sparkles,
  CheckCircle2,
  Tag,
  Package,
  X,
  FileText,
} from 'lucide-react';
import { getStoredUser } from '../api/client';

const STORE_PRODUCTS = [
  {
    id: 'prod-101',
    name: 'Mahindra 575 DI Smart 45HP Tractor Implement',
    category: 'Farming Equipment',
    brand: 'Mahindra Agri',
    mrp: 145000,
    price: 118000,
    subsidy_tag: 'PM-Kisan 35% Subsidy Eligible',
    rating: 4.8,
    reviews: 84,
    image: '🚜',
    desc: 'High-torque dual-clutch agricultural implement designed for deep tillage, laser leveling, and rotavator operations.',
    specs: {
      power: '45 HP Equivalent PTO',
      warranty: '3 Years Comprehensive Warranty',
      certification: 'ICAR & FMTTI Approved',
      subsidy: 'Direct DBT Bank Transfer Eligible',
    },
  },
  {
    id: 'prod-102',
    name: 'Jain Solar Drip Irrigation Automation Kit (1 Acre)',
    category: 'Smart Irrigation',
    brand: 'Jain Irrigation Systems',
    mrp: 48000,
    price: 36500,
    subsidy_tag: 'PMKSY Micro-Irrigation 45% Grant',
    rating: 4.9,
    reviews: 142,
    image: '💧',
    desc: 'Automated pressure-compensating dripline with integrated venturi fertigation injector and solar pump controller.',
    specs: {
      power: 'Solar & 220V Dual Compatible',
      warranty: '5 Years UV Resistant Pipe Warranty',
      certification: 'BIS 13488 Standard',
      subsidy: 'State Horticulture Dept Approved',
    },
  },
  {
    id: 'prod-103',
    name: 'IFFCO Nano Urea & Nano DAP Smart Liquid Pack (5L)',
    category: 'Fertilizers & Nutrients',
    brand: 'IFFCO Kisan',
    mrp: 3200,
    price: 2450,
    subsidy_tag: 'Cooperative Farmer Special Price',
    rating: 4.7,
    reviews: 310,
    image: '🌱',
    desc: 'Nanotechnology bio-assimilable liquid nitrogen and phosphorus providing 90% nutrient uptake efficiency with zero groundwater runoff.',
    specs: {
      power: 'Concentrated 4% N & 8% P2O5',
      warranty: '24 Months Shelf Stability',
      certification: 'FCO Certified Non-Hazardous',
      subsidy: 'IFFCO Direct Subsidized Rate',
    },
  },
  {
    id: 'prod-104',
    name: 'Bayer Arize 6444 Gold Hybrid Paddy Seeds (10 kg)',
    category: 'Seeds & Nursery',
    brand: 'Bayer CropScience',
    mrp: 3800,
    price: 2950,
    subsidy_tag: 'Certified High-Yield Hybrid',
    rating: 4.9,
    reviews: 215,
    image: '🌾',
    desc: 'Bacterial Leaf Blight resistant hybrid paddy seeds with 130-day maturity cycle and 25-28 quintals/acre yield potential.',
    specs: {
      power: 'Germination > 90% Tested',
      warranty: 'Tested & Vacuum Sealed',
      certification: 'National Seeds Corp Certified',
      subsidy: 'Seed Village Scheme Approved',
    },
  },
  {
    id: 'prod-105',
    name: 'Aspee 16L Lithium-Ion Battery Knapsack Sprayer',
    category: 'Sprayers & Tools',
    brand: 'Aspee Agri Tools',
    mrp: 5200,
    price: 3890,
    subsidy_tag: 'Company-Sponsored 25% Off',
    rating: 4.6,
    reviews: 96,
    image: '🔋',
    desc: 'Heavy-duty 12V 8Ah lithium battery sprayer capable of spraying up to 30 tanks per full charge with stainless steel telescopic lance.',
    specs: {
      power: '12V 8Ah High-Drain Battery',
      warranty: '1 Year Machine & Battery',
      certification: 'ISO 9001 Certified',
      subsidy: 'SMAM Scheme Discount Eligible',
    },
  },
  {
    id: 'prod-106',
    name: 'Tata Rallis Bio-Fungicide & Root Bio-Stimulant (5 kg)',
    category: 'Fertilizers & Nutrients',
    brand: 'Tata Rallis India',
    mrp: 2400,
    price: 1850,
    subsidy_tag: 'Exclusive Registered Farmer Deal',
    rating: 4.8,
    reviews: 118,
    image: '🧪',
    desc: 'Trichoderma viride organic bio-control formulation preventing wilt, root rot, and damping-off in cash crops and vegetables.',
    specs: {
      power: '2 x 10^8 CFU/g High Potency',
      warranty: '18 Months Expiry',
      certification: 'CIB&RC Registered Bio-Control',
      subsidy: 'Organic Farming Mission Approved',
    },
  },
];

export default function Store() {
  const user = getStoredUser();

  const [activeCategory, setActiveCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState({});
  const [useRewardPoints, setUseRewardPoints] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [orderConfirmed, setOrderConfirmed] = useState(null);
  const [orders, setOrders] = useState(() => [
    {
      orderId: 'ORD-2026-9042',
      date: '2026-11-28',
      items: [{ name: 'IFFCO Nano Urea Pack (5L)', qty: 2, price: 2450 }],
      total: 4700,
      pointsRedeemed: 200,
      status: 'Delivered',
    },
  ]);

  const categories = [
    'All',
    'Farming Equipment',
    'Smart Irrigation',
    'Fertilizers & Nutrients',
    'Seeds & Nursery',
    'Sprayers & Tools',
  ];

  // Farmer's available reward points
  const userRewardPoints = user?.role === 'farmer' ? 240 : 0;

  const filteredProducts = STORE_PRODUCTS.filter((p) => {
    const q = search.toLowerCase();
    const matchesSearch = p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q);
    if (activeCategory === 'All') return matchesSearch;
    return matchesSearch && p.category === activeCategory;
  });

  const addToCart = (prodId) => {
    setCart((prev) => ({
      ...prev,
      [prodId]: (prev[prodId] || 0) + 1,
    }));
  };

  const removeFromCart = (prodId) => {
    setCart((prev) => {
      const current = prev[prodId] || 0;
      if (current <= 1) {
        const copy = { ...prev };
        delete copy[prodId];
        return copy;
      }
      return { ...prev, [prodId]: current - 1 };
    });
  };

  const cartItems = Object.entries(cart).map(([id, qty]) => {
    const product = STORE_PRODUCTS.find((p) => p.id === id);
    return { ...product, qty };
  });

  const cartSubtotal = cartItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const maxPointsApplicable = Math.min(userRewardPoints, Math.floor(cartSubtotal * 0.2));
  const pointsDiscount = useRewardPoints ? maxPointsApplicable : 0;
  const cartTotal = Math.max(0, cartSubtotal - pointsDiscount);

  const handleCheckout = () => {
    if (cartItems.length === 0) return;

    const orderNum = 9043 + orders.length;
    const newOrder = {
      orderId: `ORD-2026-${orderNum}`,
      date: '2026-12-01',
      items: cartItems.map((i) => ({ name: i.name, qty: i.qty, price: i.price })),
      total: cartTotal,
      pointsRedeemed: pointsDiscount,
      status: 'Processing Dispatch',
    };

    setOrders((prev) => [newOrder, ...prev]);
    setOrderConfirmed(newOrder);
    setCart({});
    setUseRewardPoints(false);
  };

  return (
    <div className="min-h-screen bg-[#F8FAF5] py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      {/* ─── Hero & Sponsor Banner ────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto space-y-4">
        <div className="bg-gradient-to-r from-[#14532d] via-[#166534] to-[#15803d] rounded-3xl p-6 sm:p-8 text-white shadow-md flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-amber-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Company-Sponsored Agricultural Inputs & Equipment Hub</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Essential Farming Equipment, Seeds & Nutrients
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100 max-w-2xl leading-relaxed">
              Exclusive registered farmer discounts with direct government subsidy facilitation.
              Redeem trade loyalty points earned from selling harvests on AgriConnect AI!
            </p>
          </div>

          {/* Farmer Rewards Badge */}
          <div className="bg-white/10 backdrop-blur-xs border border-white/20 p-4 rounded-2xl text-center shrink-0 min-w-[200px]">
            <span className="text-[10px] uppercase font-bold text-emerald-200">Your Trade Loyalty Points</span>
            <p className="text-2xl font-extrabold text-amber-300 mt-0.5">
              ⭐ {userRewardPoints} Points
            </p>
            <p className="text-[10px] text-emerald-100 mt-1">1 Point = ₹1 Instant Discount</p>
          </div>
        </div>

        {/* Corporate Sponsors Ticker Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-gray-100 text-xs shadow-2xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
            Official Equipment & Input Partners:
          </span>
          <div className="flex flex-wrap items-center gap-4 text-xs font-extrabold text-gray-700">
            <span className="px-2.5 py-1 rounded-md bg-gray-50 border border-gray-200">🚜 Mahindra Agri</span>
            <span className="px-2.5 py-1 rounded-md bg-gray-50 border border-gray-200">🌱 IFFCO Kisan</span>
            <span className="px-2.5 py-1 rounded-md bg-gray-50 border border-gray-200">💧 Jain Irrigation</span>
            <span className="px-2.5 py-1 rounded-md bg-gray-50 border border-gray-200">🌾 Bayer CropScience</span>
            <span className="px-2.5 py-1 rounded-md bg-gray-50 border border-gray-200">🧪 Tata Rallis</span>
          </div>
        </div>
      </div>

      {/* ─── Search, Filters & Catalog Layout ─────────────────────────────── */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Left Column: Catalog (3 cols) */}
        <div className="lg:col-span-3 space-y-6">
          {/* Controls Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search tractors, seeds, urea, sprayers..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#166534]"
              />
            </div>

            {/* Category tabs */}
            <div className="flex flex-wrap gap-1.5 w-full sm:w-auto">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    activeCategory === cat
                      ? 'bg-[#166534] text-white'
                      : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Products Grid */}
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-6">
            {filteredProducts.map((p) => {
              const inCartQty = cart[p.id] || 0;
              const discountPct = Math.round(((p.mrp - p.price) / p.mrp) * 100);

              return (
                <div
                  key={p.id}
                  className="bg-white rounded-2xl border border-gray-200/80 p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="w-14 h-14 rounded-2xl bg-green-50 text-2xl flex items-center justify-center border border-green-100">
                        {p.image}
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[10px] font-extrabold text-amber-800">
                        {p.subsidy_tag}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{p.brand}</span>
                      <h3 className="font-extrabold text-gray-900 text-sm mt-0.5 line-clamp-2">{p.name}</h3>
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2 leading-relaxed">{p.desc}</p>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-gray-600">
                      <span className="text-amber-500 font-bold">★ {p.rating}</span>
                      <span className="text-gray-400">({p.reviews} reviews)</span>
                    </div>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-gray-100">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-base font-extrabold text-[#166534]">
                            ₹{p.price.toLocaleString('en-IN')}
                          </span>
                          <span className="text-xs text-gray-400 line-through">
                            ₹{p.mrp.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <span className="text-[10px] font-bold text-emerald-700">
                          Save {discountPct}% (Farmer Subsidized)
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedProduct(p)}
                        className="py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 text-center transition-colors"
                      >
                        Specifications
                      </button>

                      {inCartQty > 0 ? (
                        <div className="flex items-center justify-between bg-green-50 border border-[#166534]/30 rounded-xl px-2">
                          <button
                            type="button"
                            onClick={() => removeFromCart(p.id)}
                            className="font-bold text-[#166534] text-sm px-1.5"
                          >
                            -
                          </button>
                          <span className="text-xs font-bold text-[#166534]">{inCartQty}</span>
                          <button
                            type="button"
                            onClick={() => addToCart(p.id)}
                            className="font-bold text-[#166534] text-sm px-1.5"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addToCart(p.id)}
                          className="py-2 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold text-center transition-colors shadow-2xs"
                        >
                          Add to Cart
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Shopping Cart & Order Tracking (1 col) */}
        <div className="space-y-6">
          {/* Cart Card */}
          <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-xs space-y-5 sticky top-24">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-[#166534]" />
                <h3 className="font-extrabold text-sm text-gray-900">Farmer Supply Cart</h3>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-[#166534] font-bold text-xs">
                {cartItems.reduce((sum, i) => sum + i.qty, 0)} items
              </span>
            </div>

            {cartItems.length === 0 ? (
              <div className="text-center py-8 space-y-2 text-gray-400">
                <Package className="w-8 h-8 mx-auto stroke-1" />
                <p className="text-xs">Your equipment cart is empty.</p>
                <p className="text-[11px] text-gray-400">Add subsidized machinery or seeds to proceed.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2 max-h-56 overflow-y-auto divide-y divide-gray-100 pr-1">
                  {cartItems.map((item) => (
                    <div key={item.id} className="pt-2 flex justify-between items-start text-xs">
                      <div className="pr-2">
                        <p className="font-bold text-gray-900 line-clamp-1">{item.name}</p>
                        <p className="text-gray-500 text-[11px]">
                          {item.qty} × ₹{item.price.toLocaleString('en-IN')}
                        </p>
                      </div>
                      <span className="font-bold text-[#166534]">
                        ₹{(item.price * item.qty).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Reward Points Redemption Toggle */}
                {userRewardPoints > 0 && (
                  <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 space-y-2">
                    <label className="flex items-center justify-between cursor-pointer text-xs font-bold text-amber-900">
                      <span className="flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-amber-600" />
                        Redeem Loyalty Points
                      </span>
                      <input
                        type="checkbox"
                        checked={useRewardPoints}
                        onChange={(e) => setUseRewardPoints(e.target.checked)}
                        className="rounded border-amber-300 text-[#166534] focus:ring-emerald-500 w-4 h-4"
                      />
                    </label>
                    <p className="text-[10px] text-amber-700">
                      Apply up to ₹{maxPointsApplicable} discount from your {userRewardPoints} points balance.
                    </p>
                  </div>
                )}

                {/* Financial Summary */}
                <div className="space-y-1.5 pt-2 border-t border-gray-100 text-xs">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal:</span>
                    <span className="font-semibold text-gray-900">₹{cartSubtotal.toLocaleString('en-IN')}</span>
                  </div>
                  {useRewardPoints && pointsDiscount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Points Discount:</span>
                      <span>-₹{pointsDiscount.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-gray-600">
                    <span>Delivery & Subsidy Paperwork:</span>
                    <span className="text-emerald-700 font-bold">FREE</span>
                  </div>
                  <div className="pt-2 border-t border-gray-200 flex justify-between font-extrabold text-base text-[#166534]">
                    <span>Payable Total:</span>
                    <span>₹{cartTotal.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCheckout}
                  className="w-full py-3 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold shadow-md transition-all"
                >
                  Confirm & Place Order
                </button>
              </div>
            )}
          </div>

          {/* Recent Order History Card */}
          <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-xs space-y-4">
            <h4 className="font-extrabold text-xs text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#166534]" />
              Order History & Tracking
            </h4>

            <div className="space-y-3">
              {orders.map((ord) => (
                <div key={ord.orderId} className="p-3 rounded-xl bg-gray-50 border border-gray-100 text-xs space-y-1">
                  <div className="flex justify-between items-center font-bold">
                    <span className="font-mono text-gray-700">{ord.orderId}</span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] bg-emerald-100 text-[#166534]">
                      {ord.status}
                    </span>
                  </div>
                  <p className="text-gray-500 text-[11px]">{ord.date}</p>
                  <p className="font-extrabold text-gray-900">₹{ord.total.toLocaleString('en-IN')}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ─── Product Specs & Comparison Modal ─────────────────────────────── */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-6 shadow-2xl border border-gray-200">
            <div className="flex justify-between items-start border-b border-gray-100 pb-4">
              <div className="flex items-center gap-3">
                <span className="text-3xl">{selectedProduct.image}</span>
                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase">{selectedProduct.brand}</span>
                  <h3 className="font-extrabold text-gray-900 text-base">{selectedProduct.name}</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-gray-600 leading-relaxed">{selectedProduct.desc}</p>

              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-800 font-semibold flex items-center gap-2">
                <Tag className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{selectedProduct.subsidy_tag}</span>
              </div>

              <div className="space-y-2 pt-2">
                <h4 className="font-bold text-gray-900 text-xs uppercase tracking-wider">Technical Specifications</h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                    <span className="text-gray-400 text-[10px] font-bold uppercase">Rating / Capacity</span>
                    <p className="font-bold text-gray-900 mt-0.5">{selectedProduct.specs.power}</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                    <span className="text-gray-400 text-[10px] font-bold uppercase">Warranty</span>
                    <p className="font-bold text-gray-900 mt-0.5">{selectedProduct.specs.warranty}</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                    <span className="text-gray-400 text-[10px] font-bold uppercase">Quality Standard</span>
                    <p className="font-bold text-gray-900 mt-0.5">{selectedProduct.specs.certification}</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                    <span className="text-gray-400 text-[10px] font-bold uppercase">Subsidy Scheme</span>
                    <p className="font-bold text-gray-900 mt-0.5">{selectedProduct.specs.subsidy}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => {
                  addToCart(selectedProduct.id);
                  setSelectedProduct(null);
                }}
                className="w-full py-2.5 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold transition-colors"
              >
                Add to Cart (₹{selectedProduct.price.toLocaleString('en-IN')})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Order Confirmation Modal ─────────────────────────────────────── */}
      {orderConfirmed && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 text-center space-y-4 shadow-2xl border border-gray-200">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-[#166534] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-gray-900 text-lg">Order Confirmed!</h3>
              <p className="text-xs text-gray-500 mt-1">
                Reference: <span className="font-mono font-bold text-gray-800">{orderConfirmed.orderId}</span>
              </p>
            </div>
            <p className="text-xs text-gray-600">
              Your equipment order has been registered with the manufacturer dealer network. Dispatch tracking will update in your order history.
            </p>
            <button
              type="button"
              onClick={() => setOrderConfirmed(null)}
              className="w-full py-2.5 rounded-xl bg-[#166534] text-white text-xs font-bold"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
