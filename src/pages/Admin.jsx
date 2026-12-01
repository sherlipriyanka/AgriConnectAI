import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Sprout,
  Gavel,
  History,
  ShieldCheck,
  Search,
  CheckCircle2,
  XCircle,
  FileText,
  Trash2,
  TrendingUp,
  Lock,
  Mail,
  Eye,
  EyeOff,
  LogOut,
  AlertCircle,
} from 'lucide-react';
import {
  authApi,
  cropsApi,
  transactionsApi,
  getStoredUser,
  isAuthenticated,
  clearSession,
} from '../api/client';
import InvoiceModal from '../components/InvoiceModal';

export default function Admin() {
  const [adminUser, setAdminUser] = useState(() => (isAuthenticated() ? getStoredUser() : null));
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState('overview');
  const [search, setSearch] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  useEffect(() => {
    const syncAuth = () => setAdminUser(isAuthenticated() ? getStoredUser() : null);
    window.addEventListener('storage', syncAuth);
    window.addEventListener('agri-auth-change', syncAuth);
    return () => {
      window.removeEventListener('storage', syncAuth);
      window.removeEventListener('agri-auth-change', syncAuth);
    };
  }, []);

  const isAdminSession = Boolean(adminUser && adminUser.role === 'admin');

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!adminEmail.trim() || !adminPassword) {
      setAuthError('Please enter your administrator email and password.');
      return;
    }

    setAuthLoading(true);
    try {
      const res = await authApi.login({ email: adminEmail, password: adminPassword, role: 'admin' });
      if (!res.access_token || res.user?.role !== 'admin') {
        clearSession();
        window.dispatchEvent(new Event('agri-auth-change'));
        setAuthError('Access denied: this portal is strictly for administrator accounts.');
        return;
      }
      setAdminUser(res.user);
      window.dispatchEvent(new Event('agri-auth-change'));
    } catch (err) {
      setAuthError(err.message || 'Invalid administrator credentials.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminLogout = () => {
    clearSession();
    setAdminUser(null);
    window.dispatchEvent(new Event('agri-auth-change'));
  };

  // Data states
  const [users, setUsers] = useState([
    {
      id: 'u-1',
      full_name: 'Balwinder Singh',
      role: 'farmer',
      phone: '+91 98765 43210',
      district: 'Ludhiana',
      state: 'Punjab',
      language: 'pa',
      verified: true,
      joined: '2026-11-15',
    },
    {
      id: 'u-2',
      full_name: 'Ramesh Patel',
      role: 'farmer',
      phone: '+91 98765 43211',
      district: 'Nashik',
      state: 'Maharashtra',
      language: 'mr',
      verified: true,
      joined: '2026-11-18',
    },
    {
      id: 'u-3',
      full_name: 'ITC Chaupal Agri Desk',
      business_name: 'ITC Agri Business Division',
      role: 'buyer',
      phone: '+91 98765 43220',
      district: 'Kolkata / National',
      state: 'West Bengal',
      language: 'en',
      verified: true,
      joined: '2026-11-10',
    },
    {
      id: 'u-4',
      full_name: 'BigBasket Wholesale Sourcing',
      business_name: 'Innovative Retail Concepts Pvt Ltd',
      role: 'buyer',
      phone: '+91 98765 43221',
      district: 'Bengaluru',
      state: 'Karnataka',
      language: 'kn',
      verified: true,
      joined: '2026-11-12',
    },
    {
      id: 'u-5',
      full_name: 'Haldiram Snacks Procurement',
      business_name: 'Haldiram Foods International',
      role: 'buyer',
      phone: '+91 98765 43222',
      district: 'Nagpur',
      state: 'Maharashtra',
      language: 'hi',
      verified: true,
      joined: '2026-11-14',
    },
  ]);

  const [listings, setListings] = useState([
    {
      id: 'crop-101',
      crop_name: 'Pusa 1121 Organic Basmati Rice',
      category: 'Cereals',
      farmer_name: 'Balwinder Singh',
      district: 'Ludhiana',
      state: 'Punjab',
      expected_price_per_unit: 3650,
      quantity: 100,
      quality_grade: 'Certified Organic',
      status: 'open',
    },
    {
      id: 'crop-102',
      crop_name: 'Sharbati Golden Wheat',
      category: 'Cereals',
      farmer_name: 'Balwinder Singh',
      district: 'Ludhiana',
      state: 'Punjab',
      expected_price_per_unit: 2850,
      quantity: 250,
      quality_grade: 'Grade A Premium',
      status: 'open',
    },
    {
      id: 'crop-103',
      crop_name: 'Nashik Red Onion',
      category: 'Vegetables',
      farmer_name: 'Ramesh Patel',
      district: 'Nashik',
      state: 'Maharashtra',
      expected_price_per_unit: 2100,
      quantity: 150,
      quality_grade: 'Export Grade',
      status: 'open',
    },
    {
      id: 'crop-105',
      crop_name: 'Kolar Polyhouse Cherry Tomatoes',
      category: 'Vegetables',
      farmer_name: 'Suresh Gowda',
      district: 'Kolar',
      state: 'Karnataka',
      expected_price_per_unit: 2400,
      quantity: 60,
      quality_grade: 'Grade A',
      status: 'open',
    },
  ]);

  const [bids] = useState([
    {
      id: 'bid-501',
      crop_name: 'Pusa 1121 Organic Basmati Rice',
      buyer_name: 'ITC Chaupal Agri Desk',
      price_offered: 3700,
      quantity_requested: 60,
      delivery_location: 'ITC Khanna Warehouse, Punjab',
      status: 'accepted',
      created_at: '2026-11-28',
    },
    {
      id: 'bid-502',
      crop_name: 'Sharbati Golden Wheat',
      buyer_name: 'BigBasket Wholesale Sourcing',
      price_offered: 2900,
      quantity_requested: 150,
      delivery_location: 'BigBasket Hub, Gurugram',
      status: 'accepted',
      created_at: '2026-11-29',
    },
    {
      id: 'bid-503',
      crop_name: 'Nashik Red Onion',
      buyer_name: 'Haldiram Snacks Procurement',
      price_offered: 2150,
      quantity_requested: 150,
      delivery_location: 'Haldiram Cold Storage, Nagpur',
      status: 'pending',
      created_at: '2026-11-30',
    },
  ]);

  const [transactions, setTransactions] = useState([
    {
      id: 'tx-801',
      transaction_reference: 'TXN-2026-08942',
      crop_name: 'Pusa 1121 Organic Basmati Rice',
      farmerName: 'Balwinder Singh',
      buyerName: 'ITC Chaupal Agri Desk',
      quantity: 60,
      unit_price: 3700,
      total_amount: 222000,
      payment_status: 'Paid',
      delivery_status: 'In Transit',
      time: '2026-11-29',
    },
    {
      id: 'tx-802',
      transaction_reference: 'TXN-2026-08943',
      crop_name: 'Sharbati Golden Wheat',
      farmerName: 'Balwinder Singh',
      buyerName: 'BigBasket Wholesale Sourcing',
      quantity: 150,
      unit_price: 2900,
      total_amount: 435000,
      payment_status: 'Paid',
      delivery_status: 'Delivered',
      time: '2026-11-30',
    },
  ]);

  useEffect(() => {
    if (!isAdminSession) return;
    // Sync live data when authenticated as administrator
    cropsApi.getAll().then((data) => {
      const list = Array.isArray(data) ? data : data.crops || [];
      if (list.length > 0) setListings(list);
    }).catch(() => {});

    transactionsApi.getAll().then((data) => {
      const list = Array.isArray(data) ? data : data.transactions || [];
      if (list.length > 0) setTransactions(list);
    }).catch(() => {});
  }, [isAdminSession]);

  if (!isAdminSession) {
    return (
      <div className="min-h-[85vh] bg-[#F8FAF5] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
          <div className="bg-gradient-to-r from-[#14532d] to-[#166534] p-6 text-white text-center space-y-1.5">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center mx-auto">
              <ShieldCheck className="w-7 h-7 text-[#86efac]" />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight">AgriConnect AI Admin Portal</h1>
            <p className="text-xs text-emerald-100">Separate Administrator Oversight & Verification Console</p>
          </div>

          <div className="p-6 sm:p-8 space-y-5">
            {adminUser && adminUser.role !== 'admin' && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                <p className="font-bold">
                  Signed in as {adminUser.full_name || adminUser.name} ({adminUser.role}).
                </p>
                <p className="text-[11px]">
                  This Admin Portal is separate from Farmer and Buyer accounts. Sign in with an administrator account below, or return to your portal.
                </p>
                <Link
                  to={adminUser.role === 'buyer' ? '/buyer' : '/farmer'}
                  className="inline-block px-3 py-1.5 rounded-lg bg-[#166534] text-white font-bold text-[11px]"
                >
                  Return to {adminUser.role === 'buyer' ? 'Buyer' : 'Farmer'} Portal
                </Link>
              </div>
            )}

            {authError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Administrator Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    placeholder="admin@agriconnect.in"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#166534]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#166534]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white font-bold text-xs shadow-sm transition-colors disabled:opacity-60"
              >
                {authLoading ? 'Signing in...' : 'Sign In to Admin Portal'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const totalVolumeTraded = transactions.reduce((sum, t) => sum + Number(t.quantity || 0), 0);
  const totalFinancialClearing = transactions.reduce((sum, t) => sum + Number(t.total_amount || 0), 0);

  const toggleUserVerification = (userId) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, verified: !u.verified } : u))
    );
  };

  const removeUser = (userId) => {
    if (window.confirm('Are you sure you want to remove this user?')) {
      setUsers((prev) => prev.filter((u) => u.id !== userId));
    }
  };

  const removeListing = (listingId) => {
    if (window.confirm('Are you sure you want to remove this crop listing?')) {
      setListings((prev) => prev.filter((l) => l.id !== listingId));
    }
  };

  const navItems = [
    { id: 'overview', label: 'Platform KPI Overview', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'users', label: 'Users Directory', icon: <Users className="w-4 h-4" />, count: users.length },
    { id: 'listings', label: 'Crop Listings', icon: <Sprout className="w-4 h-4" />, count: listings.length },
    { id: 'bids', label: 'Bids Order Book', icon: <Gavel className="w-4 h-4" />, count: bids.length },
    { id: 'transactions', label: 'Trade Clearing & Invoices', icon: <History className="w-4 h-4" />, count: transactions.length },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAF5] py-8 px-4 sm:px-6 lg:px-8 space-y-6">
      {/* ─── Header ─────────────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-200">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-[#166534] text-xs font-bold mb-1">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>National Platform Oversight Console</span>
          </div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
            AgriConnect AI Administration Desk
          </h1>
          <p className="text-xs text-gray-500">
            Regulated exchange oversight: manage verified producers, buyers, order book bids, and escrow disbursements.
          </p>
        </div>

        {/* Global Search Bar & Admin Sign Out */}
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search users, crops, references..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#166534]"
            />
          </div>
          <button
            type="button"
            onClick={handleAdminLogout}
            className="px-3.5 py-2.5 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-red-600 text-xs font-bold flex items-center gap-1.5 shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out</span>
          </button>
        </div>
      </div>

      {/* ─── Navigation Tabs ─────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto flex flex-wrap gap-2">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              activeTab === item.id
                ? 'bg-[#166534] text-white shadow-sm'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.count !== undefined && (
              <span
                className={`px-1.5 py-0.2 rounded-md text-[10px] ${
                  activeTab === item.id ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {item.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ─── Tab Content ────────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto">
        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
                <span className="text-[10px] uppercase font-bold text-gray-400">Total Registered Users</span>
                <p className="text-2xl font-extrabold text-[#166534] mt-1">{users.length}</p>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  {users.filter((u) => u.role === 'farmer').length} Farmers · {users.filter((u) => u.role === 'buyer').length} Buyers
                </p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
                <span className="text-[10px] uppercase font-bold text-gray-400">Active Crop Listings</span>
                <p className="text-2xl font-extrabold text-gray-900 mt-1">{listings.length} Lots</p>
                <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">100% Quality Inspected</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
                <span className="text-[10px] uppercase font-bold text-gray-400">Traded Volume</span>
                <p className="text-2xl font-extrabold text-gray-900 mt-1">{totalVolumeTraded} Quintals</p>
                <p className="text-[11px] text-gray-500 mt-0.5">Direct farmgate settlement</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
                <span className="text-[10px] uppercase font-bold text-gray-400">Escrow Value Cleared</span>
                <p className="text-2xl font-extrabold text-[#166534] mt-1">
                  ₹{totalFinancialClearing.toLocaleString('en-IN')}
                </p>
                <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">Zero payment default rate</p>
              </div>
            </div>

            {/* Platform Compliance Checklist */}
            <div className="p-6 rounded-3xl bg-white border border-gray-200 shadow-xs space-y-4">
              <h3 className="font-extrabold text-sm text-gray-900 uppercase tracking-wider flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>Agricultural Trade Regulatory Standards Active</span>
              </h3>
              <div className="grid sm:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                  <p className="font-bold text-gray-900">APMC Model Act Reform</p>
                  <p className="text-gray-500 text-[11px] mt-1">Direct farmgate procurement permitted with exempt inter-state cess.</p>
                </div>
                <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                  <p className="font-bold text-gray-900">Prepaid Escrow Protection</p>
                  <p className="text-gray-500 text-[11px] mt-1">Buyer funds pre-locked prior to bid acceptance, guaranteed settlement.</p>
                </div>
                <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                  <p className="font-bold text-gray-900">22 Scheduled Languages</p>
                  <p className="text-gray-500 text-[11px] mt-1">Full multilingual NLP voice interface for pan-India accessibility.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: USERS DIRECTORY */}
        {activeTab === 'users' && (
          <div className="bg-white rounded-3xl overflow-hidden border border-gray-200 shadow-xs">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center">
              <h3 className="font-extrabold text-sm text-gray-900">Verified Platform Participants</h3>
              <span className="text-xs text-gray-500">{users.length} registered entities</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 font-bold uppercase tracking-wider text-[10px] border-b border-gray-100">
                  <tr>
                    <th className="p-4">Name & Entity</th>
                    <th className="p-4">Role</th>
                    <th className="p-4">Phone / Contact</th>
                    <th className="p-4">Location</th>
                    <th className="p-4">Language</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="p-4 font-bold text-gray-900">
                        {u.full_name}
                        {u.business_name && (
                          <span className="block text-[10px] text-gray-400 font-normal">{u.business_name}</span>
                        )}
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                            u.role === 'farmer'
                              ? 'bg-green-100 text-[#166534]'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {u.role === 'farmer' ? '🌾 Farmer' : '🛒 Buyer'}
                        </span>
                      </td>
                      <td className="p-4 font-mono text-gray-700">{u.phone}</td>
                      <td className="p-4 text-gray-600">{u.district}, {u.state}</td>
                      <td className="p-4 uppercase font-bold text-gray-500 text-[10px]">{u.language}</td>
                      <td className="p-4">
                        <button
                          type="button"
                          onClick={() => toggleUserVerification(u.id)}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1 ${
                            u.verified ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {u.verified ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <XCircle className="w-3 h-3" />}
                          {u.verified ? 'Verified' : 'Pending'}
                        </button>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          type="button"
                          onClick={() => removeUser(u.id)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 transition-colors"
                          title="Remove user"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: CROP LISTINGS */}
        {activeTab === 'listings' && (
          <div className="bg-white rounded-3xl overflow-hidden border border-gray-200 shadow-xs">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center">
              <h3 className="font-extrabold text-sm text-gray-900">Active Commodity Listings</h3>
              <span className="text-xs text-gray-500">{listings.length} lots</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 font-bold uppercase tracking-wider text-[10px] border-b border-gray-100">
                  <tr>
                    <th className="p-4">Crop Name</th>
                    <th className="p-4">Farmer</th>
                    <th className="p-4">Location</th>
                    <th className="p-4 text-right">Quantity</th>
                    <th className="p-4 text-right">Reserve Price</th>
                    <th className="p-4">Quality Grade</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {listings.map((l) => (
                    <tr key={l.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="p-4 font-bold text-gray-900">{l.crop_name}</td>
                      <td className="p-4 text-gray-700">{l.farmer_name || 'Balwinder Singh'}</td>
                      <td className="p-4 text-gray-600">{l.district}, {l.state}</td>
                      <td className="p-4 text-right font-semibold">{l.quantity} qtl</td>
                      <td className="p-4 text-right font-extrabold text-[#166534]">
                        ₹{Number(l.expected_price_per_unit || 0).toLocaleString('en-IN')}/qtl
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 rounded bg-green-50 text-[#166534] font-bold text-[10px]">
                          {l.quality_grade || 'Grade A'}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px] uppercase">
                          {l.status || 'Open'}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          type="button"
                          onClick={() => removeListing(l.id)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 transition-colors"
                          title="Remove listing"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: BIDS ORDER BOOK */}
        {activeTab === 'bids' && (
          <div className="bg-white rounded-3xl overflow-hidden border border-gray-200 shadow-xs">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center">
              <h3 className="font-extrabold text-sm text-gray-900">Live Order Book Bids</h3>
              <span className="text-xs text-gray-500">{bids.length} active counter-offers</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 font-bold uppercase tracking-wider text-[10px] border-b border-gray-100">
                  <tr>
                    <th className="p-4">Target Crop</th>
                    <th className="p-4">Bidding Commercial Buyer</th>
                    <th className="p-4 text-right">Offered Rate</th>
                    <th className="p-4 text-right">Req. Qty</th>
                    <th className="p-4">Delivery Fulfillment</th>
                    <th className="p-4">Bid Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {bids.map((b) => (
                    <tr key={b.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="p-4 font-bold text-gray-900">{b.crop_name}</td>
                      <td className="p-4 text-gray-800 font-medium">{b.buyer_name}</td>
                      <td className="p-4 text-right font-extrabold text-[#166534]">
                        ₹{b.price_offered.toLocaleString('en-IN')}/qtl
                      </td>
                      <td className="p-4 text-right font-semibold">{b.quantity_requested} qtl</td>
                      <td className="p-4 text-gray-600">{b.delivery_location}</td>
                      <td className="p-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            b.status === 'accepted'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: TRANSACTIONS & INVOICES */}
        {activeTab === 'transactions' && (
          <div className="bg-white rounded-3xl overflow-hidden border border-gray-200 shadow-xs">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center">
              <h3 className="font-extrabold text-sm text-gray-900">Trade Clearing & Invoicing Ledger</h3>
              <span className="text-xs text-gray-500">{transactions.length} executed trades</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 font-bold uppercase tracking-wider text-[10px] border-b border-gray-100">
                  <tr>
                    <th className="p-4">Reference</th>
                    <th className="p-4">Commodity</th>
                    <th className="p-4">Producer (Farmer)</th>
                    <th className="p-4">Procurer (Buyer)</th>
                    <th className="p-4 text-right">Volume</th>
                    <th className="p-4 text-right">Cleared Amount</th>
                    <th className="p-4">Escrow Status</th>
                    <th className="p-4 text-right">Audit Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="p-4 font-mono font-bold text-gray-800">{tx.transaction_reference}</td>
                      <td className="p-4 font-bold text-gray-900">{tx.crop_name}</td>
                      <td className="p-4 text-gray-700">{tx.farmer?.full_name || tx.farmerName || 'Farmer'}</td>
                      <td className="p-4 text-gray-700">{tx.buyer?.business_name || tx.buyer?.full_name || tx.buyerName || 'Buyer'}</td>
                      <td className="p-4 text-right font-medium">{tx.quantity} qtl</td>
                      <td className="p-4 text-right font-extrabold text-[#166534]">
                        ₹{Number(tx.total_amount).toLocaleString('en-IN')}
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          ✓ Settled via Escrow
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedInvoice(tx)}
                          className="px-2.5 py-1 rounded-lg border border-gray-200 text-gray-700 hover:border-[#166534] hover:text-[#166534] text-xs font-bold inline-flex items-center gap-1 transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Invoice</span>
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

      {/* Tax Invoice Modal in Admin */}
      {selectedInvoice && (
        <InvoiceModal
          transaction={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
        />
      )}
    </div>
  );
}
