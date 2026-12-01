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
  Ban,
  UserPlus,
  RefreshCw,
} from 'lucide-react';
import {
  authApi,
  cropsApi,
  bidsApi,
  transactionsApi,
  getStoredUser,
  isAuthenticated,
  clearSession,
  getAdminControls,
  saveAdminControls,
  getUserControlKey,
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
  const [roleFilter, setRoleFilter] = useState('all'); // 'all' | 'farmer' | 'buyer'
  const [search, setSearch] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [selectedParticipant, setSelectedParticipant] = useState(null);
  const [actionMsg, setActionMsg] = useState('');
  const [syncing, setSyncing] = useState(false);

  // Add Farmer/Buyer Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newAccount, setNewAccount] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: 'Password@123',
    role: 'farmer',
    state: 'Karnataka',
    district: 'Shivamogga',
    business_name: '',
  });
  const [createLoading, setCreateLoading] = useState(false);

  // Admin persisted controls
  const [controls, setControls] = useState(() => getAdminControls());

  // Live synced states
  const [users, setUsers] = useState([]);
  const [listings, setListings] = useState([]);
  const [bids, setBids] = useState([]);
  const [transactions, setTransactions] = useState([]);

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

  const updateControls = (updater) => {
    setControls((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveAdminControls(next);
      return next;
    });
  };

  const loadAdminData = async () => {
    setSyncing(true);
    try {
      const [cropsRes, txRes] = await Promise.allSettled([
        cropsApi.getAll({ status: 'all', limit: 100 }),
        transactionsApi.getAll(),
      ]);

      const cropList =
        cropsRes.status === 'fulfilled'
          ? Array.isArray(cropsRes.value)
            ? cropsRes.value
            : cropsRes.value?.crops || []
          : [];
      const txList =
        txRes.status === 'fulfilled'
          ? Array.isArray(txRes.value)
            ? txRes.value
            : txRes.value?.transactions || []
          : [];

      // Fetch real bids across all crops
      const bidArrays = await Promise.all(
        cropList.map((c) =>
          bidsApi
            .getForCrop(c.id)
            .then((r) => (Array.isArray(r) ? r : r?.bids || []))
            .catch(() => [])
        )
      );
      const allBids = bidArrays.flat();

      // Deduplicate Farmers & Buyers from crops, bids, transactions, and admin-created accounts
      const userMap = new Map();
      const registerParticipant = (u, defaultRole) => {
        if (!u) return;
        const key = String(u.id || u.phone || u.email || u.full_name || '').toLowerCase();
        if (!key) return;
        const existing = userMap.get(key) || {};
        userMap.set(key, {
          id: u.id ?? existing.id ?? key,
          full_name: u.full_name || u.name || existing.full_name || 'User',
          business_name: u.business_name || existing.business_name || null,
          role: (u.role || defaultRole || existing.role || 'farmer').toLowerCase(),
          phone: u.phone || u.mobile || existing.phone || '—',
          email: u.email || existing.email || '—',
          district: u.district || existing.district || 'India',
          state: u.state || existing.state || '',
          language: u.preferred_language || u.language || existing.language || 'en',
          verified: u.is_verified ?? existing.verified ?? true,
        });
      };

      cropList.forEach((c) => {
        if (c.farmer) {
          registerParticipant({ ...c.farmer, role: 'farmer', is_verified: c.farmer.is_verified ?? true }, 'farmer');
        }
      });

      allBids.forEach((b) => {
        if (b.buyer) {
          registerParticipant({ ...b.buyer, role: 'buyer' }, 'buyer');
        }
      });

      txList.forEach((tx) => {
        if (tx.farmer) registerParticipant({ ...tx.farmer, role: 'farmer' }, 'farmer');
        if (tx.buyer) registerParticipant({ ...tx.buyer, role: 'buyer' }, 'buyer');
      });

      (getAdminControls().extraUsers || []).forEach((u) => registerParticipant(u, u.role));

      setListings(cropList);
      setBids(allBids);
      setTransactions(txList);
      setUsers(Array.from(userMap.values()));
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    if (!isAdminSession) return;
    loadAdminData();
  }, [isAdminSession]);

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

  if (!isAdminSession) {
    return (
      <div className="min-h-[85vh] bg-[#F8FAF5] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
          <div className="bg-gradient-to-r from-[#14532d] to-[#166534] p-6 text-white text-center space-y-1.5">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center mx-auto">
              <ShieldCheck className="w-7 h-7 text-[#86efac]" />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight">AgriConnect AI Admin Portal</h1>
            <p className="text-xs text-emerald-100">Separate Administrator Oversight & Control Console</p>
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

  // Helpers applying persisted admin controls
  const userKeys = (u) =>
    [u.id, u.phone, u.mobile, u.email, getUserControlKey(u)]
      .filter(Boolean)
      .map((k) => String(k).toLowerCase());

  const isUserVerified = (u) => {
    const k = getUserControlKey(u);
    if (controls.verified && Object.prototype.hasOwnProperty.call(controls.verified, k)) {
      return controls.verified[k];
    }
    return Boolean(u.verified);
  };

  const isUserBlocked = (u) => userKeys(u).some((k) => Boolean(controls.suspended?.[k]));
  const isUserRemoved = (u) => userKeys(u).some((k) => Boolean(controls.removedUsers?.[k]));

  const activeUsers = users.filter((u) => !isUserRemoved(u));
  const farmerCount = activeUsers.filter((u) => u.role === 'farmer').length;
  const buyerCount = activeUsers.filter((u) => u.role === 'buyer').length;

  const toggleUserVerification = (u) => {
    const k = getUserControlKey(u);
    const nextVal = !isUserVerified(u);
    updateControls((prev) => ({
      ...prev,
      verified: { ...(prev.verified || {}), [k]: nextVal },
    }));
    setActionMsg(
      `${nextVal ? '✅ Verified KYC for' : '⚠️ Revoked KYC verification for'} ${u.full_name} (${u.role}).`
    );
  };

  const toggleUserSuspension = (u) => {
    const keys = userKeys(u);
    const currentlyBlocked = isUserBlocked(u);
    updateControls((prev) => {
      const nextSusp = { ...(prev.suspended || {}) };
      keys.forEach((k) => {
        if (currentlyBlocked) delete nextSusp[k];
        else nextSusp[k] = true;
      });
      return { ...prev, suspended: nextSusp };
    });
    setActionMsg(
      currentlyBlocked
        ? `✅ Reactivated ${u.role} account: ${u.full_name}. They can now log in and trade.`
        : `🚫 Suspended ${u.role} account: ${u.full_name}. Login and trading are now blocked.`
    );
  };

  const removeUser = (u) => {
    if (!window.confirm(`Remove ${u.full_name} (${u.role}) from the platform directory?`)) return;
    const keys = userKeys(u);
    updateControls((prev) => {
      const nextRem = { ...(prev.removedUsers || {}) };
      keys.forEach((k) => {
        nextRem[k] = true;
      });
      return { ...prev, removedUsers: nextRem };
    });
    setActionMsg(`Removed ${u.full_name} from platform access.`);
  };

  const toggleListingVisibility = (listing) => {
    const idKey = String(listing.id);
    const currentlyHidden = Boolean(controls.removedListings?.[idKey]);
    updateControls((prev) => {
      const nextRem = { ...(prev.removedListings || {}) };
      if (currentlyHidden) delete nextRem[idKey];
      else nextRem[idKey] = true;
      return { ...prev, removedListings: nextRem };
    });
    setActionMsg(
      currentlyHidden
        ? `✅ Restored listing "${listing.crop_name}" to Marketplace.`
        : `🚫 Removed listing "${listing.crop_name}" from Marketplace.`
    );
  };

  const handleDeliveryUpdate = async (txnId, nextStatus) => {
    setActionMsg('');
    try {
      await transactionsApi.updateDelivery(txnId, nextStatus);
      setTransactions((prev) =>
        prev.map((t) => (t.id === txnId ? { ...t, delivery_status: nextStatus } : t))
      );
      setActionMsg(`✅ Updated delivery milestone for transaction #${txnId} to "${nextStatus}".`);
    } catch (err) {
      setActionMsg(`❌ Could not update delivery status: ${err.message}`);
    }
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    setCreateLoading(true);
    setActionMsg('');
    try {
      const res = await authApi.adminCreateUser({
        ...newAccount,
        phone: newAccount.phone.replace(/\D/g, ''),
      });
      const createdUser = res.user;
      if (createdUser) {
        updateControls((prev) => ({
          ...prev,
          extraUsers: [createdUser, ...(prev.extraUsers || [])],
        }));
      }
      setCreateOpen(false);
      setNewAccount({
        full_name: '',
        email: '',
        phone: '',
        password: 'Password@123',
        role: 'farmer',
        state: 'Karnataka',
        district: 'Shivamogga',
        business_name: '',
      });
      setActionMsg(`✅ Created new ${newAccount.role} account for ${newAccount.full_name}.`);
      loadAdminData();
    } catch (err) {
      setActionMsg(`❌ Could not create account: ${err.message}`);
    } finally {
      setCreateLoading(false);
    }
  };

  // Search filtering
  const q = search.trim().toLowerCase();
  const filteredUsers = activeUsers.filter((u) => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    if (!matchesRole) return false;
    if (!q) return true;
    return `${u.full_name} ${u.business_name || ''} ${u.phone} ${u.email} ${u.district} ${u.state} ${u.role}`
      .toLowerCase()
      .includes(q);
  });

  const filteredListings = listings.filter((l) => {
    if (!q) return true;
    return `${l.crop_name} ${l.farmer?.full_name || l.farmer_name || ''} ${l.district || ''} ${l.state || ''} ${l.status}`
      .toLowerCase()
      .includes(q);
  });

  const filteredBids = bids.filter((b) => {
    if (!q) return true;
    return `${b.crop?.crop_name || b.crop_name || ''} ${b.buyer?.business_name || b.buyer?.full_name || ''} ${b.status}`
      .toLowerCase()
      .includes(q);
  });

  const filteredTransactions = transactions.filter((tx) => {
    if (!q) return true;
    return `${tx.transaction_reference || ''} ${tx.crop_name || ''} ${tx.farmer?.full_name || ''} ${tx.buyer?.full_name || ''} ${tx.buyer?.business_name || ''}`
      .toLowerCase()
      .includes(q);
  });

  const totalVolumeTraded = transactions.reduce((sum, t) => sum + Number(t.quantity || 0), 0);
  const totalFinancialClearing = transactions.reduce((sum, t) => sum + Number(t.total_amount || 0), 0);

  const navItems = [
    { id: 'overview', label: 'Overview', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'users', label: 'Control Farmers & Buyers', icon: <Users className="w-4 h-4" />, count: activeUsers.length },
    { id: 'listings', label: 'Manage Crops', icon: <Sprout className="w-4 h-4" />, count: listings.length },
    { id: 'bids', label: 'Monitor Bids', icon: <Gavel className="w-4 h-4" />, count: bids.length },
    { id: 'transactions', label: 'Sales & Delivery Control', icon: <History className="w-4 h-4" />, count: transactions.length },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAF5] py-8 px-4 sm:px-6 lg:px-8 space-y-6">
      {/* ─── Header ─────────────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-200">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-[#166534] text-xs font-bold mb-1">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Administrator Control Portal</span>
          </div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
            AgriConnect AI Admin Desk
          </h1>
          <p className="text-xs text-gray-500">
            Verify, suspend, or add Farmers and Buyers, moderate crop listings, and control trade deliveries.
          </p>
        </div>

        {/* Global Search Bar & Actions */}
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search farmers, buyers, crops..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#166534]"
            />
          </div>
          <button
            type="button"
            onClick={loadAdminData}
            className="px-3 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-bold flex items-center gap-1.5 shrink-0"
            title="Refresh live data"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin text-[#166534]' : ''}`} />
            <span className="hidden md:inline">Sync</span>
          </button>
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

      {/* Action Notification */}
      {actionMsg && (
        <div
          className={`max-w-7xl mx-auto p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between ${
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
              <button
                type="button"
                onClick={() => {
                  setRoleFilter('farmer');
                  setActiveTab('users');
                }}
                className="text-left bg-white p-5 rounded-2xl border border-gray-200 hover:border-[#166534] shadow-xs transition-colors"
              >
                <span className="text-[10px] uppercase font-bold text-gray-400">Registered Farmers</span>
                <p className="text-2xl font-extrabold text-[#166534] mt-1">{farmerCount}</p>
                <p className="text-[11px] text-gray-500 mt-0.5">Click to control farmers →</p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRoleFilter('buyer');
                  setActiveTab('users');
                }}
                className="text-left bg-white p-5 rounded-2xl border border-gray-200 hover:border-amber-400 shadow-xs transition-colors"
              >
                <span className="text-[10px] uppercase font-bold text-gray-400">Registered Buyers</span>
                <p className="text-2xl font-extrabold text-amber-700 mt-1">{buyerCount}</p>
                <p className="text-[11px] text-gray-500 mt-0.5">Click to control buyers →</p>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('listings')}
                className="text-left bg-white p-5 rounded-2xl border border-gray-200 hover:border-[#166534] shadow-xs transition-colors"
              >
                <span className="text-[10px] uppercase font-bold text-gray-400">Crop Listings</span>
                <p className="text-2xl font-extrabold text-gray-900 mt-1">{listings.length} Lots</p>
                <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                  {listings.filter((l) => l.status !== 'sold').length} currently open
                </p>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('transactions')}
                className="text-left bg-white p-5 rounded-2xl border border-gray-200 hover:border-[#166534] shadow-xs transition-colors"
              >
                <span className="text-[10px] uppercase font-bold text-gray-400">Completed Sales</span>
                <p className="text-2xl font-extrabold text-[#166534] mt-1">
                  ₹{totalFinancialClearing.toLocaleString('en-IN')}
                </p>
                <p className="text-[11px] text-gray-500 mt-0.5">{totalVolumeTraded} qtl settled</p>
              </button>
            </div>

            {/* Quick Control Cards */}
            <div className="p-6 rounded-3xl bg-white border border-gray-200 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-extrabold text-sm text-gray-900">Quick Farmer & Buyer Controls</h3>
                  <p className="text-xs text-gray-500">
                    Manage participant verification, account access, crop visibility, and trade fulfillment.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="px-4 py-2.5 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold flex items-center gap-1.5 self-start"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>+ Add Farmer or Buyer</span>
                </button>
              </div>
              <div className="grid sm:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                  <p className="font-bold text-gray-900">Account Access Control</p>
                  <p className="text-gray-500 text-[11px] mt-1">
                    Verify KYC badges or suspend non-compliant Farmers and Buyers immediately.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                  <p className="font-bold text-gray-900">Listing Moderation</p>
                  <p className="text-gray-500 text-[11px] mt-1">
                    Hide or restore any crop listing across the Buyer Marketplace.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                  <p className="font-bold text-gray-900">Delivery & Invoice Oversight</p>
                  <p className="text-gray-500 text-[11px] mt-1">
                    Update transaction delivery status (Pending, In Transit, Delivered) and audit bills.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CONTROL FARMERS & BUYERS */}
        {activeTab === 'users' && (
          <div className="bg-white rounded-3xl overflow-hidden border border-gray-200 shadow-xs">
            <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all', label: `All (${activeUsers.length})` },
                  { id: 'farmer', label: `🌾 Farmers (${farmerCount})` },
                  { id: 'buyer', label: `🛒 Buyers (${buyerCount})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setRoleFilter(f.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                      roleFilter === f.id
                        ? 'bg-[#166534] text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="px-4 py-2 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto"
              >
                <UserPlus className="w-4 h-4" />
                <span>Add Farmer / Buyer</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 font-bold uppercase tracking-wider text-[10px] border-b border-gray-100">
                  <tr>
                    <th className="p-4">Name & Entity</th>
                    <th className="p-4">Role</th>
                    <th className="p-4">Phone / Contact</th>
                    <th className="p-4">Location</th>
                    <th className="p-4">KYC Verification</th>
                    <th className="p-4">Account Access</th>
                    <th className="p-4 text-right">Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-gray-500">
                        No matching farmers or buyers found.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const verified = isUserVerified(u);
                      const blocked = isUserBlocked(u);

                      return (
                        <tr key={`${u.role}-${u.id}-${u.phone}`} className={`transition-colors ${blocked ? 'bg-red-50/40' : 'hover:bg-gray-50/60'}`}>
                          <td className="p-4 font-bold text-gray-900">
                            {u.full_name}
                            {u.business_name && (
                              <span className="block text-[10px] text-gray-500 font-normal">{u.business_name}</span>
                            )}
                          </td>
                          <td className="p-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                u.role === 'farmer'
                                  ? 'bg-green-100 text-[#166534]'
                                  : 'bg-amber-100 text-amber-900'
                              }`}
                            >
                              {u.role === 'farmer' ? '🌾 Farmer' : '🛒 Buyer'}
                            </span>
                          </td>
                          <td className="p-4 font-mono text-gray-700">{u.phone}</td>
                          <td className="p-4 text-gray-600">
                            {u.district}{u.state ? `, ${u.state}` : ''}
                          </td>
                          <td className="p-4">
                            <button
                              type="button"
                              onClick={() => toggleUserVerification(u)}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 ${
                                verified ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-gray-100 text-gray-600'
                              }`}
                            >
                              {verified ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <XCircle className="w-3 h-3" />}
                              {verified ? 'Verified' : 'Unverified'}
                            </button>
                          </td>
                          <td className="p-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                blocked ? 'bg-red-100 text-red-700' : 'bg-green-50 text-[#166534]'
                              }`}
                            >
                              {blocked ? 'Suspended' : 'Active'}
                            </span>
                          </td>
                          <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setSelectedParticipant(u)}
                              className="px-2.5 py-1 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-700 text-[11px] font-bold"
                            >
                              Details
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleUserSuspension(u)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 ${
                                blocked
                                  ? 'bg-[#166534] text-white hover:bg-[#14532d]'
                                  : 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
                              }`}
                            >
                              <Ban className="w-3 h-3" />
                              <span>{blocked ? 'Activate' : 'Suspend'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => removeUser(u)}
                              className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 transition-colors align-middle"
                              title="Remove participant"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: CROP LISTINGS CONTROL */}
        {activeTab === 'listings' && (
          <div className="bg-white rounded-3xl overflow-hidden border border-gray-200 shadow-xs">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center">
              <h3 className="font-extrabold text-sm text-gray-900">Moderate Farmer Crop Listings</h3>
              <span className="text-xs text-gray-500">{filteredListings.length} lots</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 font-bold uppercase tracking-wider text-[10px] border-b border-gray-100">
                  <tr>
                    <th className="p-4">Crop Name</th>
                    <th className="p-4">Farmer</th>
                    <th className="p-4">Location</th>
                    <th className="p-4 text-right">Quantity</th>
                    <th className="p-4 text-right">Asking Price</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredListings.map((l) => {
                    const hidden = Boolean(controls.removedListings?.[String(l.id)]);
                    return (
                      <tr key={l.id} className={`transition-colors ${hidden ? 'bg-red-50/40 opacity-75' : 'hover:bg-gray-50/60'}`}>
                        <td className="p-4 font-bold text-gray-900">{l.crop_name}</td>
                        <td className="p-4 text-gray-700">{l.farmer?.full_name || l.farmer_name || 'Farmer'}</td>
                        <td className="p-4 text-gray-600">{l.district}, {l.state}</td>
                        <td className="p-4 text-right font-semibold">{l.quantity} {l.unit || 'qtl'}</td>
                        <td className="p-4 text-right font-extrabold text-[#166534]">
                          ₹{Number(l.expected_price_per_unit || 0).toLocaleString('en-IN')}/qtl
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded font-bold text-[10px] uppercase ${hidden ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-800'}`}>
                            {hidden ? 'Hidden by Admin' : l.status || 'available'}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <button
                            type="button"
                            onClick={() => toggleListingVisibility(l)}
                            className={`px-3 py-1 rounded-lg text-[11px] font-bold ${
                              hidden
                                ? 'bg-[#166534] text-white'
                                : 'border border-rose-200 text-rose-600 hover:bg-rose-50'
                            }`}
                          >
                            {hidden ? 'Restore' : 'Hide Lot'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: BIDS MONITOR */}
        {activeTab === 'bids' && (
          <div className="bg-white rounded-3xl overflow-hidden border border-gray-200 shadow-xs">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center">
              <h3 className="font-extrabold text-sm text-gray-900">Buyer Bids Across Platform</h3>
              <span className="text-xs text-gray-500">{filteredBids.length} bids</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 font-bold uppercase tracking-wider text-[10px] border-b border-gray-100">
                  <tr>
                    <th className="p-4">Crop</th>
                    <th className="p-4">Buyer</th>
                    <th className="p-4 text-right">Offered Price</th>
                    <th className="p-4 text-right">Quantity</th>
                    <th className="p-4">Notes</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredBids.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-gray-500">
                        No buyer bids recorded yet.
                      </td>
                    </tr>
                  ) : (
                    filteredBids.map((b) => (
                      <tr key={b.id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="p-4 font-bold text-gray-900">{b.crop?.crop_name || b.crop_name || 'Crop'}</td>
                        <td className="p-4 text-gray-800 font-medium">
                          {b.buyer?.business_name || b.buyer?.full_name || b.buyer_name || 'Buyer'}
                        </td>
                        <td className="p-4 text-right font-extrabold text-[#166534]">
                          ₹{Number(b.bid_price_per_unit ?? b.price_offered ?? 0).toLocaleString('en-IN')}/qtl
                        </td>
                        <td className="p-4 text-right font-semibold">{b.quantity ?? b.quantity_requested ?? 0} qtl</td>
                        <td className="p-4 text-gray-600">{b.delivery_requirements || b.delivery_location || '—'}</td>
                        <td className="p-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              b.status === 'accepted'
                                ? 'bg-emerald-100 text-emerald-800'
                                : b.status === 'rejected'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {b.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: SALES & DELIVERY CONTROL */}
        {activeTab === 'transactions' && (
          <div className="bg-white rounded-3xl overflow-hidden border border-gray-200 shadow-xs">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center">
              <h3 className="font-extrabold text-sm text-gray-900">Sales, Delivery Control & Invoices</h3>
              <span className="text-xs text-gray-500">{filteredTransactions.length} executed trades</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 font-bold uppercase tracking-wider text-[10px] border-b border-gray-100">
                  <tr>
                    <th className="p-4">Reference</th>
                    <th className="p-4">Commodity</th>
                    <th className="p-4">Farmer</th>
                    <th className="p-4">Buyer</th>
                    <th className="p-4 text-right">Amount</th>
                    <th className="p-4">Delivery Control</th>
                    <th className="p-4 text-right">Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-gray-500">
                        No completed sales yet.
                      </td>
                    </tr>
                  ) : (
                    filteredTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="p-4 font-mono font-bold text-gray-800">
                          {tx.transaction_reference || `TXN-${tx.id}`}
                        </td>
                        <td className="p-4 font-bold text-gray-900">
                          {tx.crop_name} ({tx.quantity} {tx.unit || 'qtl'})
                        </td>
                        <td className="p-4 text-gray-700">{tx.farmer?.full_name || tx.farmerName || 'Farmer'}</td>
                        <td className="p-4 text-gray-700">
                          {tx.buyer?.business_name || tx.buyer?.full_name || tx.buyerName || 'Buyer'}
                        </td>
                        <td className="p-4 text-right font-extrabold text-[#166534]">
                          ₹{Number(tx.total_amount || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="p-4">
                          <select
                            value={tx.delivery_status || 'pending'}
                            onChange={(e) => handleDeliveryUpdate(tx.id, e.target.value)}
                            className="px-2.5 py-1 rounded-lg border border-gray-200 bg-white text-xs font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#166534]"
                          >
                            <option value="pending">Pending Pickup</option>
                            <option value="in_transit">In Transit</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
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
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Add Farmer / Buyer Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h3 className="font-extrabold text-base text-gray-900">Add New Farmer or Buyer</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="text-gray-400 hover:text-gray-600 font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateAccount} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Account Role</label>
                <select
                  value={newAccount.role}
                  onChange={(e) => setNewAccount({ ...newAccount, role: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white font-bold"
                >
                  <option value="farmer">🌾 Farmer (Producer)</option>
                  <option value="buyer">🛒 Buyer (Commercial Purchaser)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newAccount.full_name}
                  onChange={(e) => setNewAccount({ ...newAccount, full_name: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200"
                />
              </div>

              {newAccount.role === 'buyer' && (
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Business Name</label>
                  <input
                    type="text"
                    value={newAccount.business_name}
                    onChange={(e) => setNewAccount({ ...newAccount, business_name: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={newAccount.email}
                    onChange={(e) => setNewAccount({ ...newAccount, email: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Phone (10 digits)</label>
                  <input
                    type="tel"
                    required
                    value={newAccount.phone}
                    onChange={(e) => setNewAccount({ ...newAccount, phone: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">State</label>
                  <input
                    type="text"
                    value={newAccount.state}
                    onChange={(e) => setNewAccount({ ...newAccount, state: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">District</label>
                  <input
                    type="text"
                    value={newAccount.district}
                    onChange={(e) => setNewAccount({ ...newAccount, district: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Password</label>
                <input
                  type="text"
                  required
                  minLength={6}
                  value={newAccount.password}
                  onChange={(e) => setNewAccount({ ...newAccount, password: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-xl border border-gray-200 font-bold">
                  Cancel
                </button>
                <button type="submit" disabled={createLoading} className="px-5 py-2 rounded-xl bg-[#166534] text-white font-bold">
                  {createLoading ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inspect Participant Modal */}
      {selectedParticipant && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex justify-between items-start border-b border-gray-100 pb-3">
              <div>
                <span className="px-2 py-0.5 rounded bg-green-100 text-[#166534] font-bold uppercase text-[10px]">
                  {selectedParticipant.role}
                </span>
                <h3 className="text-lg font-extrabold text-gray-900 mt-1">{selectedParticipant.full_name}</h3>
                <p className="text-gray-500">
                  {selectedParticipant.district}, {selectedParticipant.state} · {selectedParticipant.phone}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedParticipant(null)} className="text-gray-400 hover:text-gray-600 font-bold">
                ✕
              </button>
            </div>

            {selectedParticipant.role === 'farmer' ? (
              <div className="space-y-2">
                <p className="font-bold text-gray-800">
                  Crops Listed ({listings.filter((l) => String(l.farmer_id || l.farmer?.id) === String(selectedParticipant.id)).length})
                </p>
                <div className="max-h-40 overflow-y-auto space-y-1.5">
                  {listings
                    .filter((l) => String(l.farmer_id || l.farmer?.id) === String(selectedParticipant.id))
                    .map((l) => (
                      <div key={l.id} className="p-2.5 rounded-xl bg-gray-50 flex justify-between">
                        <span className="font-bold">{l.crop_name} ({l.quantity} qtl)</span>
                        <span className="text-[#166534] font-bold">₹{l.expected_price_per_unit}/qtl · {l.status}</span>
                      </div>
                    ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="font-bold text-gray-800">
                  Bids Placed ({bids.filter((b) => String(b.buyer_id || b.buyer?.id) === String(selectedParticipant.id)).length})
                </p>
                <div className="max-h-40 overflow-y-auto space-y-1.5">
                  {bids
                    .filter((b) => String(b.buyer_id || b.buyer?.id) === String(selectedParticipant.id))
                    .map((b) => (
                      <div key={b.id} className="p-2.5 rounded-xl bg-gray-50 flex justify-between">
                        <span className="font-bold">{b.crop?.crop_name || 'Crop'} ({b.quantity} qtl)</span>
                        <span className="text-[#166534] font-bold">₹{b.bid_price_per_unit}/qtl · {b.status}</span>
                      </div>
                    ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => {
                  toggleUserVerification(selectedParticipant);
                  setSelectedParticipant(null);
                }}
                className="px-3.5 py-2 rounded-xl border border-emerald-200 text-[#166534] font-bold"
              >
                {isUserVerified(selectedParticipant) ? 'Revoke KYC' : 'Verify KYC'}
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleUserSuspension(selectedParticipant);
                  setSelectedParticipant(null);
                }}
                className="px-3.5 py-2 rounded-xl bg-amber-500 text-white font-bold"
              >
                {isUserBlocked(selectedParticipant) ? 'Activate Account' : 'Suspend Account'}
              </button>
            </div>
          </div>
        </div>
      )}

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
