/**
 * AgriConnect AI - Unified API Client
 * Connects to Flask Backend (http://127.0.0.1:5000/api) with JWT authentication
 * and automatic fallback to Node server (http://localhost:4000/api).
 */

const isLocalViteDev =
  typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1', '0.0.0.0'].includes(window.location.hostname) &&
  window.location.port === '5173';

const ENV_API_BASE = import.meta.env?.VITE_API_BASE_URL?.replace(/\/$/, '');
const FLASK_API_BASE =
  ENV_API_BASE ||
  (isLocalViteDev
    ? 'http://127.0.0.1:5000/api'
    : typeof window !== 'undefined'
      ? `${window.location.origin}/api`
      : 'http://127.0.0.1:5000/api');

const NODE_API_BASE =
  import.meta.env?.VITE_NODE_API_BASE_URL?.replace(/\/$/, '') ||
  (isLocalViteDev ? 'http://localhost:4000/api' : FLASK_API_BASE);

export const API_BASE = FLASK_API_BASE;

// ─── Token & Session Management ──────────────────────────────────────────────
export function getStoredToken() {
  return localStorage.getItem('agri_jwt_token') || '';
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem('agri_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSession(user, token) {
  if (token) localStorage.setItem('agri_jwt_token', token);
  if (user) {
    localStorage.setItem('agri_user', JSON.stringify(user));
    // Also keep legacy 'user' key in sync
    localStorage.setItem('user', JSON.stringify(user));
  }
}

export function clearSession() {
  localStorage.removeItem('agri_jwt_token');
  localStorage.removeItem('agri_user');
  localStorage.removeItem('user');
}

export function isAuthenticated() {
  const user = getStoredUser();
  const token = getStoredToken();
  return Boolean(user && token && token !== 'demo-token');
}

const ADMIN_CONTROLS_KEY = 'agri_admin_controls';

export function getAdminControls() {
  try {
    const raw = localStorage.getItem(ADMIN_CONTROLS_KEY);
    return raw
      ? JSON.parse(raw)
      : { suspended: {}, verified: {}, removedUsers: {}, removedListings: {}, extraUsers: [] };
  } catch {
    return { suspended: {}, verified: {}, removedUsers: {}, removedListings: {}, extraUsers: [] };
  }
}

export function saveAdminControls(controls) {
  localStorage.setItem(ADMIN_CONTROLS_KEY, JSON.stringify(controls));
  window.dispatchEvent(new Event('agri-admin-controls-change'));
}

export function getUserControlKey(user) {
  if (!user) return '';
  return String(user.phone || user.mobile || user.email || user.id || '').toLowerCase();
}

export function isUserSuspended(user) {
  if (!user || user.role === 'admin') return false;
  const controls = getAdminControls();
  const keys = [user.id, user.phone, user.mobile, user.email]
    .filter(Boolean)
    .map((k) => String(k).toLowerCase());
  return keys.some((k) => Boolean(controls.suspended?.[k] || controls.removedUsers?.[k]));
}

export function isListingRemoved(cropId) {
  if (!cropId) return false;
  const controls = getAdminControls();
  return Boolean(controls.removedListings?.[String(cropId)]);
}

// ─── Base Fetch Wrapper ──────────────────────────────────────────────────────
async function request(endpoint, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const url = `${API_BASE}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  try {
    const res = await fetch(url, { ...options, headers });

    // Handle 401 Unauthorized
    if (res.status === 401) {
      // If token expired or missing, clear session and sync UI
      // (do not clear during login/register validation)
      if (endpoint !== '/auth/login' && endpoint !== '/auth/register') {
        clearSession();
        window.dispatchEvent(new Event('agri-auth-change'));
      }
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const error = new Error(data.message || data.error || `HTTP error ${res.status}`);
      error.status = res.status;
      throw error;
    }
    return data;
  } catch (err) {
    // If Flask fails to connect, try fallback to Node server if applicable
    if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
      try {
        const fallbackUrl = `${NODE_API_BASE}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
        const fbRes = await fetch(fallbackUrl, { ...options, headers });
        const fbData = await fbRes.json().catch(() => ({}));
        if (fbRes.ok) return fbData;
      } catch {
        // Ignore fallback error
      }
    }
    throw err;
  }
}

// ─── Auth API ────────────────────────────────────────────────────────────────
export const authApi = {
  login: async ({ email, password, role }) => {
    const data = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, role }),
    });
    if (data.access_token && data.user) {
      setSession(data.user, data.access_token);
    }
    return data;
  },

  register: async (userData) => {
    const data = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    if (data.access_token && data.user) {
      setSession(data.user, data.access_token);
    }
    return data;
  },

  adminCreateUser: async (userData) => {
    return request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  },

  me: () => request('/auth/me'),
  logout: () => {
    clearSession();
  },
};

// ─── Crop Marketplace API ────────────────────────────────────────────────────
export const cropsApi = {
  getAll: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        query.append(key, val);
      }
    });
    const qs = query.toString();
    return request(`/crops/${qs ? `?${qs}` : ''}`);
  },

  getById: (cropId) => request(`/crops/${cropId}`),

  getMyListings: () => request('/crops/my-listings'),

  create: (cropData) =>
    request('/crops/', {
      method: 'POST',
      body: JSON.stringify(cropData),
    }),

  update: (cropId, cropData) =>
    request(`/crops/${cropId}`, {
      method: 'PUT',
      body: JSON.stringify(cropData),
    }),

  delete: (cropId) =>
    request(`/crops/${cropId}`, {
      method: 'DELETE',
    }),
};

// ─── Competitive Bidding API ─────────────────────────────────────────────────
export const bidsApi = {
  place: (bidData) =>
    request('/bids/', {
      method: 'POST',
      body: JSON.stringify(bidData),
    }),

  getMyBids: () => request('/bids/my-bids'),

  getForCrop: (cropId) => request(`/bids/crop/${cropId}`),

  getIncoming: () => request('/bids/incoming'),

  accept: (bidId) =>
    request(`/bids/${bidId}/accept`, {
      method: 'POST',
    }),

  reject: (bidId, reason = '') =>
    request(`/bids/${bidId}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
};

// ─── Transactions & Delivery API ─────────────────────────────────────────────
export const transactionsApi = {
  getAll: (status) =>
    request(`/transactions/${status ? `?status=${status}` : ''}`),

  getById: (txnId) => request(`/transactions/${txnId}`),

  updateDelivery: (txnId, deliveryStatus) =>
    request(`/transactions/${txnId}/delivery`, {
      method: 'PATCH',
      body: JSON.stringify({ delivery_status: deliveryStatus }),
    }),
};

// ─── Buyer Wallet API ────────────────────────────────────────────────────────
export const walletApi = {
  get: () => request('/wallet/'),

  deposit: (amount, method = 'UPI', reference = '') =>
    request('/wallet/deposit', {
      method: 'POST',
      body: JSON.stringify({
        amount: Number(amount),
        payment_method: method,
        upi_reference: reference || `UPI-${Date.now().toString().slice(-6)}`,
      }),
    }),

  getTransactions: () => request('/wallet/transactions'),
};

// ─── Farmer Rewards API ──────────────────────────────────────────────────────
export const rewardsApi = {
  get: () => request('/rewards/'),

  redeem: (voucherType, points) =>
    request('/rewards/redeem', {
      method: 'POST',
      body: JSON.stringify({
        voucher_type: voucherType,
        points_to_redeem: Number(points),
      }),
    }),
};

// ─── AI Agricultural Advisory API ────────────────────────────────────────────
export const aiApi = {
  chat: (message, sessionId = null, language = 'en') =>
    request('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ message, session_id: sessionId, language }),
    }),

  getPricingAdvice: (params) =>
    request('/ai/pricing-advice', {
      method: 'POST',
      body: JSON.stringify(params),
    }),

  diagnoseHealth: (params) =>
    request('/ai/crop-health', {
      method: 'POST',
      body: JSON.stringify(params),
    }),
};

// ─── APMC Mandi Intelligence API ─────────────────────────────────────────────
export const marketApi = {
  getMandiPrices: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) query.append(k, v);
    });
    const qs = query.toString();
    return request(`/market/mandi-prices${qs ? `?${qs}` : ''}`);
  },

  compare: (data) =>
    request('/market/compare', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getTrends: (commodity) => request(`/market/trends/${commodity}`),
};
